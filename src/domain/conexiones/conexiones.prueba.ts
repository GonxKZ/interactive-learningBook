import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  claseDe,
  CLASES_DE_ELEMENTO,
  conexionesRotas,
  indexarConexiones,
  MOTIVOS,
  relacionados,
  unidosPor,
  vecinosDe,
} from './conexiones.ts';
import type { Conexion, Elemento } from './conexiones.ts';

const elementos = fc
  .tuple(fc.constantFrom(...CLASES_DE_ELEMENTO), fc.constantFrom('a', 'b', 'c'))
  .map(([clase, nombre]): Elemento => `${clase}:${nombre}`);
const conexiones = fc.array(
  fc.record({ desde: elementos, hacia: elementos, motivo: fc.constantFrom(...MOTIVOS) }),
);

const CACHE = 'capitulo:jerarquia-de-memoria';
const LAYOUT = 'capitulo:disposicion-de-datos';

describe('conexiones', () => {
  const cache: Conexion = { desde: CACHE, hacia: 'termino:linea', motivo: 'explica' };
  const layout: Conexion = { desde: LAYOUT, hacia: 'termino:linea', motivo: 'menciona' };
  const obra: Conexion = { desde: LAYOUT, hacia: 'recurso:drepper', motivo: 'cita' };
  const obraTambien: Conexion = { desde: CACHE, hacia: 'recurso:drepper', motivo: 'cita' };
  const lamina: Conexion = { desde: 'lamina:lam-cpu', hacia: 'termino:linea', motivo: 'muestra' };
  const contiguo: Conexion = { desde: CACHE, hacia: 'capitulo:tlb', motivo: 'dialoga' };
  const vecino: Conexion = { desde: 'capitulo:procesos', hacia: 'capitulo:tlb', motivo: 'dialoga' };

  it('un término sabe desde dónde lo nombran', () => {
    const indice = indexarConexiones([], [cache, layout, cache]);
    expect(indice.llegan('termino:linea')).toEqual([cache, layout]);
    expect(indice.salen(CACHE)).toEqual([cache]);
    expect(indice.salen('mito:1')).toEqual([]);
    expect(indice.llegan('mito:1')).toEqual([]);
  });

  it('relacionados ordena por lo que comparten, y solo cuentan términos y obras', () => {
    const indice = indexarConexiones([], [cache, layout, obra, obraTambien, lamina, contiguo, vecino]);
    expect(relacionados(indice, CACHE)).toEqual([
      { elemento: LAYOUT, comparten: 2 },
      { elemento: 'lamina:lam-cpu', comparten: 1 },
    ]);
  });

  it('a igual número de coincidencias, orden alfabético, se declaren como se declaren', () => {
    const z: Conexion = { desde: 'mito:z', hacia: 'termino:linea', motivo: 'menciona' };
    const a: Conexion = { desde: 'mito:a', hacia: 'termino:linea', motivo: 'menciona' };
    for (const orden of [
      [cache, z, a],
      [a, z, cache],
    ]) {
      expect(relacionados(indexarConexiones([], orden), CACHE).map((otro) => otro.elemento)).toEqual([
        'mito:a',
        'mito:z',
      ]);
    }
  });

  it('explicar y además mencionar el mismo término no lo acerca el doble', () => {
    const deNuevo: Conexion = { ...layout, motivo: 'explica' };
    const yAqui: Conexion = { ...cache, motivo: 'menciona' };
    const indice = indexarConexiones([], [cache, yAqui, layout, deNuevo]);
    expect(relacionados(indice, CACHE)).toEqual([{ elemento: LAYOUT, comparten: 1 }]);
    expect(indice.llegan('termino:linea')).toEqual([cache, yAqui, layout, deNuevo]);
  });

  it('dos elementos se unen aunque uno declare la conexión y el otro la reciba', () => {
    const narra: Conexion = { desde: 'termino:linea', hacia: 'hito:ms-1968', motivo: 'menciona' };
    const indice = indexarConexiones([], [cache, narra]);
    expect([...vecinosDe(indice, 'termino:linea')]).toEqual(['hito:ms-1968', CACHE]);
    expect(unidosPor(indice, ['termino:linea', 'termino:linea'], CACHE)).toEqual([
      { elemento: 'hito:ms-1968', comparten: 1 },
    ]);
  });

  it('una conexión con algo que no existe está rota, por cualquiera de sus extremos', () => {
    const indice = indexarConexiones([CACHE, 'termino:linea'], [cache, layout]);
    expect(conexionesRotas(indice, [cache, layout])).toEqual([layout]);
    expect(conexionesRotas(indexarConexiones([CACHE], [cache]), [cache])).toEqual([cache]);
  });

  test.prop([conexiones])('cada conexión se encuentra desde sus dos extremos', (lista) => {
    const indice = indexarConexiones([], lista);
    for (const conexion of lista) {
      expect(indice.salen(conexion.desde)).toContainEqual(conexion);
      expect(indice.llegan(conexion.hacia)).toContainEqual(conexion);
    }
  });

  test.prop([conexiones, elementos, elementos])(
    'si A llega a un término al que también llega B, cada uno aparece entre los relacionados del otro',
    (lista, a, b) => {
      fc.pre(a !== b);
      const termino: Elemento = 'termino:comun';
      const indice = indexarConexiones(
        [],
        [
          ...lista,
          { desde: a, hacia: termino, motivo: 'menciona' },
          { desde: b, hacia: termino, motivo: 'explica' },
        ],
      );
      expect(relacionados(indice, a).map((afin) => afin.elemento)).toContain(b);
      expect(relacionados(indice, b).map((afin) => afin.elemento)).toContain(a);
    },
  );

  it('un elemento de clase desconocida es un error', () => {
    expect(() => {
      Reflect.apply(claseDe, undefined, ['planeta:marte']);
    }).toThrow(/planeta:marte/u);
  });

  test.prop([elementos])('la clase de un elemento es su prefijo', (elemento) => {
    expect(elemento.startsWith(`${claseDe(elemento)}:`)).toBe(true);
  });
});
