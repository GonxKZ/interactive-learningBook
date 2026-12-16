import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  relacionados,
  conexionesRotas,
  claseDe,
  CLASES_DE_ELEMENTO,
  MOTIVOS,
  indexarConexiones,
} from './conexiones.ts';
import type { Conexion, Elemento } from './conexiones.ts';

const elementos = fc
  .tuple(fc.constantFrom(...CLASES_DE_ELEMENTO), fc.constantFrom('a', 'b', 'c'))
  .map(([clase, nombre]): Elemento => `${clase}:${nombre}`);
const conexiones = fc.array(
  fc.record({ desde: elementos, hacia: elementos, motivo: fc.constantFrom(...MOTIVOS) }),
);

describe('conexiones', () => {
  const cache: Conexion = { desde: 'capitulo:v1-c12', hacia: 'termino:linea', motivo: 'explica' };
  const layout: Conexion = { desde: 'capitulo:v6-c09', hacia: 'termino:linea', motivo: 'menciona' };
  const obra: Conexion = { desde: 'capitulo:v6-c09', hacia: 'recurso:drepper', motivo: 'cita' };
  const obraTambien: Conexion = { desde: 'capitulo:v1-c12', hacia: 'recurso:drepper', motivo: 'cita' };
  const lamina: Conexion = { desde: 'lamina:lam-cpu', hacia: 'termino:linea', motivo: 'muestra' };
  const contiguo: Conexion = { desde: 'capitulo:v1-c12', hacia: 'capitulo:v1-c13', motivo: 'dialoga' };
  const vecino: Conexion = { desde: 'capitulo:v2-c01', hacia: 'capitulo:v1-c13', motivo: 'dialoga' };

  it('un término sabe desde dónde lo nombran', () => {
    const indice = indexarConexiones([], [cache, layout, cache]);
    expect(indice.llegan('termino:linea')).toEqual([cache, layout]);
    expect(indice.salen('capitulo:v1-c12')).toEqual([cache]);
    expect(indice.salen('mito:1')).toEqual([]);
    expect(indice.llegan('mito:1')).toEqual([]);
  });

  it('relacionados ordena por lo que comparten, y solo cuentan términos y obras', () => {
    const indice = indexarConexiones([], [cache, layout, obra, obraTambien, lamina, contiguo, vecino]);
    expect(relacionados(indice, 'capitulo:v1-c12')).toEqual([
      { elemento: 'capitulo:v6-c09', comparten: 2 },
      { elemento: 'lamina:lam-cpu', comparten: 1 },
    ]);
  });

  it('a igual número de coincidencias, orden alfabético: el resultado no depende del azar', () => {
    const z: Conexion = { desde: 'mito:z', hacia: 'termino:linea', motivo: 'menciona' };
    const a: Conexion = { desde: 'mito:a', hacia: 'termino:linea', motivo: 'menciona' };
    expect(
      relacionados(indexarConexiones([], [cache, z, a]), 'capitulo:v1-c12').map((otro) => otro.elemento),
    ).toEqual(['mito:a', 'mito:z']);
  });

  it('una conexión con algo que no existe está rota', () => {
    const indice = indexarConexiones(['capitulo:v1-c12', 'termino:linea'], [cache, layout]);
    expect(conexionesRotas(indice, [cache, layout])).toEqual([layout]);
    expect(conexionesRotas(indexarConexiones(['capitulo:v1-c12'], [cache]), [cache])).toEqual([cache]);
  });

  test.prop([conexiones])('cada conexión se encuentra desde sus dos extremos', (lista) => {
    const indice = indexarConexiones([], lista);
    for (const conexion of lista) {
      expect(indice.salen(conexion.desde)).toContainEqual(conexion);
      expect(indice.llegan(conexion.hacia)).toContainEqual(conexion);
    }
  });

  it('un elemento de clase desconocida es un error, no un valor por defecto', () => {
    expect(() => {
      Reflect.apply(claseDe, undefined, ['planeta:marte']);
    }).toThrow(/planeta:marte/u);
  });

  test.prop([elementos])('la clase de un elemento es su prefijo', (elemento) => {
    expect(elemento.startsWith(`${claseDe(elemento)}:`)).toBe(true);
  });
});
