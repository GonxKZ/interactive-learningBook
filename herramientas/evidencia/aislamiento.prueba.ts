/**
 * El aislamiento de verdad. Sin bubblewrap ni systemd de usuario, como en la integración continua,
 * estas pruebas no se pueden hacer y se saltan: lo que guardan los ejemplos lo comprueba allí la
 * huella, no una ejecución.
 */
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ejecutarAislado, prepararEntorno } from './aislamiento.ts';
import type { Entorno, Peticion } from './aislamiento.ts';

const hay = (programa: string, ...argumentos: string[]): boolean =>
  spawnSync(programa, argumentos, { stdio: 'ignore' }).status === 0;
const disponible =
  hay('bwrap', '--version') &&
  hay('systemd-run', '--user', '--scope', '--quiet', 'true') &&
  hay('prlimit', '--version');

describe.skipIf(!disponible)('el aislamiento', () => {
  let entorno: Entorno;
  let carpeta = '';
  const ejecutar = (orden: string, cambio: Partial<Peticion> = {}) =>
    ejecutarAislado(entorno, { carpeta, orden, segundos: 20, memoriaMiB: 256, gpu: false, ...cambio });

  beforeAll(async () => {
    entorno = await prepararEntorno();
    carpeta = await mkdtemp(join(tmpdir(), 'estratos-aislamiento-'));
    await writeFile(join(carpeta, 'hola.txt'), 'hola\n');
  });

  afterAll(async () => {
    await rm(carpeta, { recursive: true, force: true });
    await rm(entorno.etc, { recursive: true, force: true });
  });

  it('ve su carpeta y nada personal', async () => {
    const { codigo, salida } = await ejecutar('cat hola.txt; pwd; whoami; hostname; echo $HOME; ls /home');
    expect(codigo).toBe(0);
    expect(salida).toBe('hola\n/tmp/ejemplo\nusuario\nestratos\n/home/usuario\nusuario\n');
  });

  it('cuenta la señal que mata al programa, no el código que pondría bash', async () => {
    const suicida = 'python3 -c "import os, signal; os.kill(os.getpid(), signal.SIGSEGV)"';
    expect(await ejecutar(suicida)).toMatchObject({ codigo: null, senal: 'SIGSEGV', cortado: null });
    // Si no es la última orden, bash sobrevive, lo cuenta y sigue.
    const conAviso = await ejecutar(`${suicida}; echo sigo`);
    expect(conAviso).toMatchObject({ codigo: 0, senal: null, salida: 'sigo\n' });
    expect(conAviso.errores).toContain('Segmentation fault');
    expect(await ejecutar('exit 3')).toMatchObject({ codigo: 3, senal: null });
  });

  it('corta lo que tarda demasiado', async () => {
    expect(await ejecutar('sleep 30', { segundos: 1 })).toMatchObject({
      senal: 'SIGKILL',
      cortado: 'tiempo',
    });
  });

  it('corta lo que se come la memoria', async () => {
    const desenlace = await ejecutar('python3 -c "x = bytearray(512 * 1024 * 1024); print(len(x))"', {
      memoriaMiB: 64,
    });
    expect(desenlace.cortado).toBe('memoria');
  });

  it('no tiene red y no puede escribir fuera de su carpeta', async () => {
    const { salida } = await ejecutar(
      'python3 -c "import socket; socket.create_connection((\'1.1.1.1\', 53), 2)" 2>/dev/null || echo sin red; touch /usr/x 2>/dev/null || echo sin permiso',
    );
    expect(salida).toBe('sin red\nsin permiso\n');
  });

  it('se queda con el primer MiB de lo que escribe', async () => {
    const desenlace = await ejecutar('yes | head -c 3000000');
    expect(desenlace.cortado).toBe('salida');
    expect(desenlace.salida.length).toBe(1024 * 1024);
  });
});
