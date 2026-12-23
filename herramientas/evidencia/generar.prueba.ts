import { spawnSync } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { argumentos, prepararEntorno } from './aislamiento.ts';
import { generarEjemplo } from './generar.ts';

const primerPaso = z.object({ pasos: z.tuple([z.object({ salida: z.string() })]) });

let raiz = '';

beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'estratos-generar-'));
});
afterEach(async () => {
  await rm(raiz, { recursive: true, force: true });
});

/** Un entorno en el que nada puede ejecutarse: si se intentara, fallaría de otra manera. */
const sinNada = () => ({
  etc: join(raiz, 'no-existe'),
  montajes: [],
  ruta: '',
  uid: 1000,
  casas: [],
  faltan: new Map<string, string>(),
});

/** Escribe un ejemplo de un paso, con un archivo. */
async function escribirEjemplo(
  nombre: string,
  archivo: string,
  texto: string,
  orden: string,
): Promise<string> {
  const carpeta = join(raiz, 'ejemplos/prueba', nombre);
  await mkdir(carpeta, { recursive: true });
  await writeFile(join(carpeta, archivo), texto);
  await writeFile(
    join(carpeta, 'manifiesto.json'),
    JSON.stringify({
      id: `prueba/${nombre}`,
      titulo: 'Prueba',
      archivos: [archivo],
      pasos: [{ id: 'a', titulo: 'A', orden, espera: { clase: 'exito' } }],
      determinista: true,
    }),
  );
  return carpeta;
}

it('si falta un programa que el ejemplo pide, lo dice antes de ejecutar nada', async () => {
  await escribirEjemplo('placa', 'seguir.py', 'print(1)\n', 'cortexm seguir.py a.elf');
  const entorno = { ...sinNada(), faltan: new Map([['cortexm', 'usa «cortexm» y no está instalado']]) };
  expect(await generarEjemplo(entorno, raiz, 'prueba/placa')).toEqual({
    clase: 'fallo',
    errores: ['usa «cortexm» y no está instalado'],
  });
});

describe('los ejemplos que crean máquinas virtuales', () => {
  const CON_CABECERA = '#include <linux/kvm.h>\nint main(void) {}\n';

  it('en un equipo sin /dev/kvm se saltan, con su motivo y sin tocar lo guardado', async () => {
    const carpeta = await escribirEjemplo('maquina', 'maquina.c', CON_CABECERA, 'gcc maquina.c');
    await writeFile(join(carpeta, 'resultados.json'), '{}\n');
    const dispositivoDeKvm = join(raiz, 'no-hay-kvm');
    expect(await generarEjemplo(sinNada(), raiz, 'prueba/maquina', { dispositivoDeKvm })).toEqual({
      clase: 'saltado',
      motivo: `crea una máquina virtual y aquí no se puede abrir ${dispositivoDeKvm}. Ejecútalo en un equipo que lo tenga`,
    });
    expect(await readFile(join(carpeta, 'resultados.json'), 'utf8')).toBe('{}\n');
  });

  it('solo cambia un montaje: el de /dev/kvm', () => {
    const peticion = { carpeta: raiz, orden: 'true', segundos: 1, memoriaMiB: 64, gpu: false };
    const sin = argumentos(sinNada(), peticion, 'u');
    const con = argumentos(sinNada(), { ...peticion, kvm: true }, 'u');
    expect(sin).not.toContain('/dev/kvm');
    const donde = con.indexOf('--dev-bind');
    expect(con.slice(donde, donde + 3)).toEqual(['--dev-bind', '/dev/kvm', '/dev/kvm']);
    expect(con.toSpliced(donde, 3)).toEqual(sin);
  });

  const hay = (programa: string, ...resto: string[]): boolean =>
    spawnSync(programa, resto, { stdio: 'ignore' }).status === 0;
  const seAbre = (ruta: string): boolean => {
    try {
      accessSync(ruta, constants.R_OK | constants.W_OK);
      return true;
    } catch {
      return false;
    }
  };
  const disponible =
    hay('bwrap', '--version') &&
    hay('systemd-run', '--user', '--scope', '--quiet', 'true') &&
    seAbre('/dev/kvm');

  it.skipIf(!disponible)('ve /dev/kvm quien incluye la cabecera, y nadie más', async () => {
    const orden = 'ls /dev | sort > /tmp/lista; cat /tmp/lista';
    const con = await escribirEjemplo('con', 'con.c', CON_CABECERA, orden);
    const sin = await escribirEjemplo(
      'sin',
      'sin.c',
      '// #include <linux/kvm.h>\nint main(void) {}\n',
      orden,
    );
    const entorno = await prepararEntorno();
    const vistos = async (carpeta: string, id: string): Promise<readonly string[]> => {
      expect(await generarEjemplo(entorno, raiz, id)).toEqual({ clase: 'guardado', cambios: true });
      const guardado: unknown = JSON.parse(await readFile(join(carpeta, 'resultados.json'), 'utf8'));
      const { salida } = primerPaso.parse(guardado).pasos[0];
      return salida.trim().split('\n');
    };
    try {
      const deSin = await vistos(sin, 'prueba/sin');
      const deCon = await vistos(con, 'prueba/con');
      expect(deSin).not.toContain('kvm');
      expect(deCon.filter((nombre) => !deSin.includes(nombre))).toEqual(['kvm']);
    } finally {
      await rm(entorno.etc, { recursive: true, force: true });
    }
  });
});
