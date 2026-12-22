import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { generarEjemplo } from './generar.ts';

let raiz = '';

beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'estratos-generar-'));
});
afterEach(async () => {
  await rm(raiz, { recursive: true, force: true });
});

it('si falta un programa que el ejemplo pide, lo dice antes de ejecutar nada', async () => {
  const carpeta = join(raiz, 'ejemplos/prueba/placa');
  await mkdir(carpeta, { recursive: true });
  await writeFile(join(carpeta, 'seguir.py'), 'print(1)\n');
  await writeFile(
    join(carpeta, 'manifiesto.json'),
    JSON.stringify({
      id: 'prueba/placa',
      titulo: 'Placa',
      archivos: ['seguir.py'],
      pasos: [{ id: 'a', titulo: 'A', orden: 'cortexm seguir.py a.elf', espera: { clase: 'exito' } }],
      determinista: true,
    }),
  );
  // Un entorno en el que nada puede ejecutarse: si lo intentara, fallaría de otra manera.
  const entorno = {
    etc: join(raiz, 'no-existe'),
    montajes: [],
    ruta: '',
    uid: 1000,
    casas: [],
    faltan: new Map([['cortexm', 'usa «cortexm» y no está instalado']]),
  };
  expect(await generarEjemplo(entorno, raiz, 'prueba/placa')).toEqual({
    clase: 'fallo',
    errores: ['usa «cortexm» y no está instalado'],
  });
});
