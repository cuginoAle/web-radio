import { Worker } from 'node:worker_threads';

// Its own thread, as on the phone, where each connection runs on its own IO thread: on this one it would block the test.
const HOLDER = `
const { DatabaseSync } = require('node:sqlite');
const { workerData: { file, flag, ms } } = require('node:worker_threads');
const conn = new DatabaseSync(file);
conn.exec('BEGIN IMMEDIATE');
Atomics.store(flag, 0, 1);
Atomics.notify(flag, 0);
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
conn.exec('COMMIT');
conn.close();
`;

/** Another connection takes the write lock and keeps it for `ms`; resolves once it has let go. */
export function holdWriteLock(file: string, ms: number): Promise<void> {
  const flag = new Int32Array(new SharedArrayBuffer(4));
  const worker = new Worker(HOLDER, { eval: true, workerData: { file, flag, ms } });
  const released = new Promise<void>((resolve, reject) => {
    worker.on('error', reject);
    worker.on('exit', () => resolve());
  });
  if (Atomics.wait(flag, 0, 0, 5000) === 'timed-out') throw new Error('the other connection never took the lock');
  return released;
}
