import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { test } from '@playwright/test';

test('medir los letreros sueltos', async () => {
  test.setTimeout(22 * 60_000);
  const partes = [0, 1, 2, 3];
  await Promise.all(
    partes.map(
      (k) =>
        new Promise<void>((listo) => {
          execFile('node', ['herramientas/_sueltos.ts', `/tmp/sueltos-${k}.jsonl`, `${k}/4`], { maxBuffer: 1e8 }, (error, _, mal) => {
            console.log('FIN', k, String(error ?? 'bien').slice(0, 500), mal.slice(0, 500));
            listo();
          });
        }),
    ),
  );
  const todo = gzipSync(partes.map((k) => readFileSync(`/tmp/sueltos-${k}.jsonl`, 'utf8')).join('')).toString('base64');
  for (let i = 0; i < todo.length; i += 4000) console.log(`DATOS ${String(i / 4000).padStart(4, '0')} ${todo.slice(i, i + 4000)}`);
});
