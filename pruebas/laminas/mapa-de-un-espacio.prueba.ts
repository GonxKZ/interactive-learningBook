/**
 * Las direcciones de `lam-mapa-de-un-espacio` son las de una ejecución de verdad. Aquí están el programa y lo
 * que escribió, con la ruta del ejecutable acortada a `./plano`, y ninguna pieza puede decir otra cosa.
 *
 *     gcc -pthread -o plano plano.c && ./plano
 */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import lamina from '#contenido/laminas/lam-mapa-de-un-espacio/lamina.ts';

const salida = readFileSync(new URL('./mapa-de-un-espacio/salida.txt', import.meta.url), 'utf8');

const zonas = [...salida.matchAll(/^([0-9a-f]+)-([0-9a-f]+) (\S{4}).*?(\S*)$/gmu)].map(
  ([, desde = '', hasta = '', permisos = '', nombre = '']) => ({
    desde: BigInt(`0x${desde}`),
    hasta: BigInt(`0x${hasta}`),
    permisos,
    nombre,
  }),
);

/** La dirección que el programa imprimió detrás de ese nombre. */
function impresa(nombre: string): bigint {
  const linea = salida.split('\n').find((una) => una.startsWith(`${nombre} 0x`));
  const direccion = /0x[0-9a-f]+/u.exec(linea ?? '')?.[0];
  if (direccion === undefined) throw new Error(`El programa no imprimió «${nombre}»`);
  return BigInt(direccion);
}

/** De dónde a dónde va una pieza, con el final fuera, como lo escribe Linux. */
function trozo(id: string): { readonly desde: bigint; readonly hasta: bigint } {
  const ocupa = lamina.piezas.find((pieza) => pieza.id === id)?.ocupa;
  if (ocupa === undefined) throw new Error(`«${id}» no dice qué ocupa`);
  return { desde: BigInt(ocupa.desde), hasta: BigInt(ocupa.hasta) + 1n };
}

const permisosDe = (id: string): readonly string[] => {
  const { desde, hasta } = trozo(id);
  return zonas.filter((zona) => zona.desde >= desde && zona.hasta <= hasta).map(({ permisos }) => permisos);
};

/** Las que no empiezan o no acaban donde una zona: el mapa de Linux no llega a ese detalle. */
const MAS_FINAS = new Set([
  'programa/variables',
  'programa/variables-a-cero',
  'monton/bloque',
  'zona-de-mmap/pila-del-hilo/guarda',
  'pila/arranque',
]);

const delProceso = lamina.piezas.filter(({ id, ocupa }) => {
  if (ocupa === undefined || MAS_FINAS.has(id)) return false;
  return BigInt(ocupa.desde) > 0n && BigInt(ocupa.desde) < 0x7ffffffff000n;
});

describe('lam-mapa-de-un-espacio', () => {
  test.each(delProceso.map(({ id }) => id))('«%s» empieza y acaba donde una zona del mapa', (id) => {
    const { desde, hasta } = trozo(id);
    expect(zonas.map((zona) => zona.desde)).toContain(desde);
    expect(zonas.map((zona) => zona.hasta)).toContain(hasta);
  });

  test.each([
    ['programa/codigo', 'main'],
    ['programa/constantes', 'frase'],
    ['programa/variables', 'con_valor'],
    ['programa/variables-a-cero', 'sin_valor'],
    ['zona-de-mmap/reserva-grande', 'malloc(1 MiB)'],
    ['zona-de-mmap/libc/codigo', 'printf'],
    ['zona-de-mmap/variables-del-hilo', 'propia'],
    ['zona-de-mmap/pila-del-hilo', 'propia (hilo)'],
    ['pila', 'local'],
    ['pila/arranque', 'argv'],
    ['pila/arranque', 'argv[0]'],
    ['pila/arranque', 'envp[0]'],
  ])('en «%s» está %s', (id, nombre) => {
    const { desde, hasta } = trozo(id);
    const direccion = impresa(nombre);
    expect(direccion >= desde && direccion < hasta).toBe(true);
  });

  test.each([
    ['monton/bloque', 'malloc(32)'],
    ['zona-de-mmap/vdso', 'vdso'],
    ['zona-de-mmap/enlazador', 'ld.so'],
  ])('«%s» empieza en %s', (id, nombre) => {
    expect(trozo(id).desde).toBe(impresa(nombre));
  });

  test('los tamaños que se imprimieron', () => {
    const tamano = (id: string): bigint => trozo(id).hasta - trozo(id).desde;
    expect(tamano('monton/bloque')).toBe(32n);
    expect(salida).toContain('base 0x7de4d36ff000, 8388608 bytes, guarda 4096');
    expect(trozo('zona-de-mmap/pila-del-hilo/guarda').hasta).toBe(0x7de4d36ff000n);
    expect(tamano('zona-de-mmap/pila-del-hilo/guarda')).toBe(4096n);
    expect(tamano('zona-de-mmap/pila-del-hilo')).toBe(8388608n + 4096n);
    expect(trozo('monton').hasta).toBe(impresa('brk'));
  });

  test('los permisos que cuenta el texto', () => {
    expect(permisosDe('programa/codigo')).toEqual(['r-xp']);
    expect(permisosDe('programa/constantes')).toEqual(['r--p']);
    expect(permisosDe('programa/direcciones-de-fuera')).toEqual(['r--p']);
    expect(permisosDe('monton')).toEqual(['rw-p']);
    expect(permisosDe('zona-de-mmap/arena')).toEqual(['rw-p', '---p']);
    expect(permisosDe('pila')).toEqual(['rw-p']);
    // La guarda no se ve en el mapa: la pila del hilo sale entera como si se pudiera usar.
    expect(permisosDe('zona-de-mmap/pila-del-hilo')).toEqual(['rw-p']);
  });
});
