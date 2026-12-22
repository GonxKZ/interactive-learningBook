/**
 * Las operaciones sobre regiones frente a la forma más tonta de hacer lo mismo: una lista con una casilla
 * por página, en la que cada llamada escribe en las suyas.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { PAGINA, buscarHueco, cambiarPermisos, proyectar, quitar } from './memoria.ts';
import type { Region } from './memoria.ts';

const PAGINAS = 24;
type Pagina = string | null;

const tramo = fc
  .tuple(fc.nat(PAGINAS - 1), fc.integer({ min: 1, max: 8 }))
  .map(([desde, cuantas]) => ({ desde, hasta: Math.min(desde + cuantas, PAGINAS) }));
const permisos = fc.constantFrom('r--', 'r-x', 'rw-');
const operacion = fc.oneof(
  fc.record({
    tipo: fc.constant('proyectar' as const),
    tramo,
    permisos,
    deArchivo: fc.boolean(),
    primera: fc.nat(40),
  }),
  fc.record({ tipo: fc.constant('quitar' as const), tramo }),
  fc.record({ tipo: fc.constant('permisos' as const), tramo, permisos }),
);
type Operacion = typeof operacion extends fc.Arbitrary<infer T> ? T : never;

function hacer(regiones: readonly Region[], pedida: Operacion, numero: number): readonly Region[] {
  const desde = pedida.tramo.desde * PAGINA;
  const hasta = pedida.tramo.hasta * PAGINA;
  if (pedida.tipo === 'quitar') return quitar(regiones, desde, hasta);
  if (pedida.tipo === 'permisos') return cambiarPermisos(regiones, desde, hasta, pedida.permisos);
  return proyectar(regiones, {
    id: `region-${numero}`,
    desde,
    hasta,
    permisos: pedida.permisos,
    archivo: pedida.deArchivo ? 'programa' : null,
    desplazamiento: pedida.deArchivo ? pedida.primera * PAGINA : 0,
  });
}

function hacerPorPaginas(paginas: readonly Pagina[], pedida: Operacion): readonly Pagina[] {
  return paginas.map((pagina, lugar) => {
    if (lugar < pedida.tramo.desde || lugar >= pedida.tramo.hasta) return pagina;
    if (pedida.tipo === 'quitar') return null;
    if (pedida.tipo === 'permisos') return pagina === null ? null : pedida.permisos + pagina.slice(3);
    const deDonde = pedida.deArchivo ? String(pedida.primera + lugar - pedida.tramo.desde) : 'ceros';
    return `${pedida.permisos} ${deDonde}`;
  });
}

const enPaginas = (regiones: readonly Region[]): readonly Pagina[] =>
  Array.from({ length: PAGINAS }, (_, lugar) => {
    const suya = regiones.find(({ desde, hasta }) => desde <= lugar * PAGINA && lugar * PAGINA < hasta);
    if (suya === undefined) return null;
    const enArchivo = (suya.desplazamiento + lugar * PAGINA - suya.desde) / PAGINA;
    return `${suya.permisos} ${suya.archivo === null ? 'ceros' : String(enArchivo)}`;
  });

const historia = fc.array(operacion, { maxLength: 14 });
const tras = (operaciones: readonly Operacion[]): readonly Region[] =>
  operaciones.reduce<readonly Region[]>((regiones, pedida, n) => hacer(regiones, pedida, n), []);

describe('las regiones', () => {
  test.prop([historia])('dicen de cada página lo mismo que una lista de páginas', (operaciones) => {
    const esperadas = operaciones.reduce<readonly Pagina[]>(
      hacerPorPaginas,
      Array.from({ length: PAGINAS }, () => null),
    );
    expect(enPaginas(tras(operaciones))).toEqual(esperadas);
  });

  test.prop([historia])('quedan ordenadas, sin pisarse y sin quedarse vacías', (operaciones) => {
    const regiones = tras(operaciones);
    regiones.forEach(({ desde, hasta }, lugar) => {
      expect(hasta).toBeGreaterThan(desde);
      expect(desde).toBeGreaterThanOrEqual(regiones[lugar - 1]?.hasta ?? 0);
    });
  });
});

describe('el hueco que se elige', () => {
  test.prop([historia, fc.integer({ min: 1, max: 12 }), fc.constantFrom(1, 2, 8)])(
    'está libre, alineado y no hay otro más alto que sirva',
    (operaciones, cuantas, multiplo) => {
      const regiones = tras(operaciones);
      const libre = (primera: number): boolean =>
        primera % multiplo === 0 &&
        primera + cuantas <= PAGINAS &&
        enPaginas(regiones)
          .slice(primera, primera + cuantas)
          .every((pagina) => pagina === null);
      const mejor = Array.from({ length: PAGINAS }, (_, lugar) => lugar).findLast(libre);
      const hueco = buscarHueco(regiones, PAGINAS * PAGINA, cuantas * PAGINA, multiplo * PAGINA);
      expect(hueco).toBe(mejor === undefined ? null : mejor * PAGINA);
    },
  );
});
