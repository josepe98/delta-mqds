// Local data store for the MQD Tracker.
//
// A small Vite plugin that lets the app read and write one JSON file on this
// machine through `GET /api/data` and `PUT /api/data`. It runs inside both the
// dev server and the preview server. The file lives outside the repository so
// personal data can never be committed.

import type { IncomingMessage, ServerResponse } from 'node:http';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Plugin } from 'vite';

const MAX_BODY_BYTES = 10 * 1024 * 1024;
const BACKUPS_TO_KEEP = 14;
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

export function dataDir(): string {
  if (process.env.MQD_DATA_DIR) return path.resolve(process.env.MQD_DATA_DIR);
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'mqd-tracker');
  }
  return path.join(os.homedir(), '.mqd-tracker');
}

function dataFile(): string {
  return path.join(dataDir(), 'data.json');
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function hostnameOf(hostHeader: string): string {
  // "localhost:4183" -> "localhost", "[::1]:4183" -> "[::1]"
  return hostHeader.replace(/:\d+$/, '').toLowerCase();
}

// Only this machine's own pages may use the API. Checking Host blocks DNS
// rebinding; checking Origin blocks requests made by other websites.
function rejectionReason(req: IncomingMessage): string | null {
  const host = req.headers.host ?? '';
  if (!LOCAL_HOSTNAMES.has(hostnameOf(host))) return 'Host is not local';
  const origin = req.headers.origin;
  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      return 'Origin is not valid';
    }
    if (originHost !== host) return 'Origin does not match this server';
  }
  return null;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Data is too large to save'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Structural check only: enough to refuse writing something that is clearly
// not the app's data. The app itself fills in defaults when it loads.
function validationError(data: unknown): string | null {
  if (!isRecord(data)) return 'Data must be an object';
  if (typeof data.version !== 'number') return 'Data has no version';
  if (!Array.isArray(data.travelers) || data.travelers.length === 0) {
    return 'Data has no travelers';
  }
  for (const t of data.travelers) {
    if (!isRecord(t)) return 'A traveler is not an object';
    if (typeof t.id !== 'string' || typeof t.name !== 'string') return 'A traveler has no id or name';
    if (!Array.isArray(t.entries)) return `Traveler "${t.name}" has no entries list`;
    if (!isRecord(t.settings)) return `Traveler "${t.name}" has no settings`;
  }
  return null;
}

async function readData(): Promise<unknown | null> {
  let text: string;
  try {
    text = await fs.readFile(dataFile(), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`The data file is not valid JSON: ${dataFile()}`);
  }
}

// Before the first save of each day, keep a dated copy of the file as it was.
async function backupOncePerDay(): Promise<void> {
  const file = dataFile();
  try {
    await fs.access(file);
  } catch {
    return; // nothing to back up yet
  }
  const backupDir = path.join(dataDir(), 'backups');
  await fs.mkdir(backupDir, { recursive: true, mode: 0o700 });
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
  const target = path.join(backupDir, `data-${today}.json`);
  try {
    await fs.access(target);
    return; // already backed up today
  } catch {
    // fall through and create it
  }
  await fs.copyFile(file, target);
  await fs.chmod(target, 0o600);
  const backups = (await fs.readdir(backupDir))
    .filter((name) => /^data-\d{4}-\d{2}-\d{2}\.json$/.test(name))
    .sort();
  for (const old of backups.slice(0, Math.max(0, backups.length - BACKUPS_TO_KEEP))) {
    await fs.unlink(path.join(backupDir, old));
  }
}

// Saves are queued so two requests can never write the file at once.
let writeQueue: Promise<void> = Promise.resolve();

function writeData(data: unknown): Promise<void> {
  const run = writeQueue.then(async () => {
    const dir = dataDir();
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    await backupOncePerDay();
    const tmp = path.join(dir, `data.json.tmp-${process.pid}`);
    await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
    await fs.rename(tmp, dataFile()); // atomic replace
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const rejected = rejectionReason(req);
  if (rejected) {
    sendJson(res, 403, { error: rejected });
    return;
  }

  if (req.method === 'GET') {
    sendJson(res, 200, { data: await readData(), file: dataFile() });
    return;
  }

  if (req.method === 'PUT') {
    const contentType = req.headers['content-type'] ?? '';
    if (!contentType.startsWith('application/json') || req.headers['x-mqd-tracker'] !== '1') {
      sendJson(res, 400, { error: 'Request is not from the MQD Tracker app' });
      return;
    }
    let data: unknown;
    try {
      data = JSON.parse(await readBody(req));
    } catch (e) {
      sendJson(res, 400, { error: e instanceof Error ? e.message : 'Body is not valid JSON' });
      return;
    }
    const invalid = validationError(data);
    if (invalid) {
      sendJson(res, 400, { error: invalid });
      return;
    }
    await writeData(data);
    sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}

type Next = (err?: unknown) => void;

function middleware(req: IncomingMessage, res: ServerResponse, next: Next): void {
  const pathname = (req.url ?? '').split('?')[0];
  if (pathname !== '/api/data') {
    next();
    return;
  }
  handle(req, res).catch((e: unknown) => {
    const message = e instanceof Error ? e.message : 'Unknown error';
    console.error(`[mqd-data] ${req.method} /api/data failed: ${message}`);
    if (!res.headersSent) sendJson(res, 500, { error: message });
    else res.end();
  });
}

export function mqdDataStore(): Plugin {
  return {
    name: 'mqd-data-store',
    configureServer(server) {
      server.middlewares.use(middleware);
      console.log(`[mqd-data] Data file: ${dataFile()}`);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
      console.log(`[mqd-data] Data file: ${dataFile()}`);
    },
  };
}
