/**
 * Mira cómo quedan los mapas de memoria de verdad y los guarda en `evidencias/mapas.json`.
 *
 *   node pruebas/mapa-del-proceso/observar.ts
 *
 * Compila el mismo `mapa.c` que enseña el capítulo de tres formas, lee con `readelf` lo que pide cada
 * archivo y lo ejecuta varias veces, con las direcciones fijas y sin fijar. La prueba de al lado exige
 * que el motor llegue a los mismos mapas a partir de los mismos archivos.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EJEMPLO = new URL('../../ejemplos/del-archivo-al-proceso/mapa/mapa.c', import.meta.url);
const DESTINO = new URL('evidencias/mapas.json', import.meta.url);
const ENLAZADOR = '/lib64/ld-linux-x86-64.so.2';
const BIBLIOTECA = '/usr/lib/x86_64-linux-gnu/libc.so.6';
const VECES = 12;

const FORMAS = {
  dinamico: [],
  'sin-relro': ['-Wl,-z,norelro'],
  estatico: ['-static'],
} as const;

const carpeta = mkdtempSync(join(tmpdir(), 'mapa-'));
/** Sin las variables de quien lo lanza: con `LD_LIBRARY_PATH` el enlazador dinámico hace más llamadas. */
const ejecutar = (orden: string, ...argumentos: readonly string[]): string =>
  execFileSync(orden, argumentos, {
    cwd: carpeta,
    encoding: 'utf8',
    env: { PATH: '/usr/bin:/bin', LANG: 'C.UTF-8' },
  });

const deHexadecimal = (texto: string | undefined): number => Number.parseInt(texto ?? '', 16);

/** De `LOAD 0x002d90 0x…3d90 0x…3d90 0x000280 0x000288 RW 0x1000`, lo que le importa a quien carga. */
function cabecerasDe(archivo: string) {
  const lineas = ejecutar('readelf', '-lW', archivo)
    .split('\n')
    .map((linea) => linea.trim());
  const leer = (tipo: string) =>
    lineas
      .filter((linea) => linea.startsWith(`${tipo} `))
      .map((linea) => {
        const [, desplazamiento, direccion, , enArchivo, enMemoria] = linea.split(/\s+/u);
        const permisos = / ((?:R|W|E| )+) 0x[0-9a-f]+$/u.exec(linea)?.[1] ?? '';
        return {
          desplazamiento: deHexadecimal(desplazamiento),
          direccion: deHexadecimal(direccion),
          enArchivo: deHexadecimal(enArchivo),
          enMemoria: deHexadecimal(enMemoria),
          permisos: permisos.replaceAll(' ', ''),
        };
      });
  const [relro] = leer('GNU_RELRO');
  return {
    cargas: leer('LOAD'),
    relro: relro === undefined ? null : { direccion: relro.direccion, tamano: relro.enMemoria },
  };
}

/** `desde-hasta permisos desplazamiento quién`, sin disco, inodo ni carpetas. */
function mapaDe(archivo: string, fijo: boolean): readonly string[] {
  const salida = fijo ? ejecutar('setarch', '-R', `./${archivo}`) : ejecutar(`./${archivo}`);
  return salida
    .split('\n')
    .filter((linea) => /^[0-9a-f]+-/u.test(linea))
    .map((linea) => {
      const [direcciones, permisos, desplazamiento, , , ruta = ''] = linea.split(/\s+/u);
      const quien = ruta.startsWith('[') ? ruta : (ruta.split('/').at(-1) ?? '');
      const nombre = quien === archivo ? 'programa' : quien;
      return [direcciones, permisos, desplazamiento, nombre].join(' ').trim();
    });
}

const primera = (orden: string, ...argumentos: readonly string[]): string =>
  ejecutar(orden, ...argumentos).split('\n')[0] ?? '';

copyFileSync(EJEMPLO, join(carpeta, 'mapa.c'));
const formas = Object.entries(FORMAS).map(([forma, opciones]) => {
  ejecutar('gcc', '-std=c23', '-O0', ...opciones, 'mapa.c', '-o', forma);
  return {
    forma,
    ...cabecerasDe(forma),
    fijo: mapaDe(forma, true),
    alAzar: Array.from({ length: VECES }, () => mapaDe(forma, false)),
  };
});
const observado = {
  herramientas: {
    linux: primera('uname', '-r'),
    gcc: primera('gcc', '--version'),
    glibc: primera('ldd', '--version'),
    enlazador: primera('ld', '--version'),
  },
  biblioteca: cabecerasDe(BIBLIOTECA),
  enlazador: cabecerasDe(ENLAZADOR),
  formas,
};
writeFileSync(DESTINO, `${JSON.stringify(observado, null, 2)}\n`);
rmSync(carpeta, { recursive: true });
