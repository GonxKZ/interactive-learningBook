import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cache-asociativa-por-conjuntos/lamina.ts';
import {
  CONJUNTOS,
  GUIONES,
  montaje,
  PASOS,
  sitioDelByte,
  VIAS,
} from '#contenido/laminas/lam-cache-asociativa-por-conjuntos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-cache-asociativa-por-conjuntos/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { encimadas, letrasQueSeSalen, piezasDibujadas } from './solidos.ts';

const estados: readonly { readonly donde: string; readonly estado: Estado }[] = Object.entries(PASOS).flatMap(
  ([recorrido, pasos]) =>
    pasos.map((estado, paso) => ({ donde: `${recorrido}, paso ${String(paso + 1)}`, estado })),
);

const cuantos = ({ copias }: Solido): number => (copias?.cuantas ?? [1]).reduce((a, b) => a * b, 1);

describe('el montaje de la caché asociativa', () => {
  it.each(estados)('$donde: dibuja todas las piezas y ninguna otra', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect([...piezasDibujadas(solidos)].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it.each(estados)('$donde: no mete un sólido dentro de otro ni deja letras fuera', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect(encimadas(solidos)).toEqual([]);
    expect(letrasQueSeSalen(solidos)).toEqual([]);
  });

  it('hay un estado por cada paso que cuenta la lámina', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, pasos]) => [id, pasos.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });

  it.each(estados)('$donde: están los 64 conjuntos de ocho vías, con el abierto', ({ estado }) => {
    const { solidos } = montaje(estado);
    const cerradas = (cual: string): number =>
      solidos.filter(({ id }) => id.startsWith(`cerradas/${cual}/`)).reduce((n, s) => n + cuantos(s), 0);
    const abiertas = (pieza: string): number => solidos.filter((s) => s.pieza === pieza).length;
    expect(cerradas('datos') + abiertas('via')).toBe(CONJUNTOS * VIAS);
    expect(cerradas('etiquetas') + abiertas('entrada')).toBe(CONJUNTOS * VIAS);
  });

  it.each(estados)('$donde: cada línea tiene 64 bytes, y son cuatro los que se piden', ({ estado }) => {
    const { solidos } = montaje(estado);
    const lineas = solidos.filter(({ pieza }) => pieza === 'linea');
    expect(new Set(lineas.map(cuantos))).toEqual(new Set([64]));
    expect(solidos.filter(({ pieza }) => pieza === 'byte')).toHaveLength(4);
  });

  it('la dirección pedida cae en el conjunto que se abre', () => {
    for (const { conjunto, pedida, primerByte } of Object.values(GUIONES)) {
      expect(Number.parseInt(pedida.indice, 2)).toBe(conjunto);
      expect(Number.parseInt(pedida.desplazamiento, 2)).toBe(primerByte);
    }
    const { etiqueta, indice, desplazamiento } = GUIONES.acierto.pedida;
    expect(
      (Number.parseInt(etiqueta) << 12) |
        (Number.parseInt(indice, 2) << 6) |
        Number.parseInt(desplazamiento, 2),
    ).toBe(0x7ffd3fc4);
  });

  it('la etiqueta pedida solo está guardada cuando es un acierto', () => {
    for (const { acierta, etiquetas, pedida, via } of Object.values(GUIONES)) {
      expect(etiquetas).toHaveLength(VIAS);
      expect(etiquetas.indexOf(pedida.etiqueta)).toBe(acierta ? via : -1);
    }
  });

  it('la línea que se tira está limpia, como dice la lámina', () => {
    expect(GUIONES.fallo.sucias).not.toContain(GUIONES.fallo.via);
    expect(GUIONES.novena.sucias).not.toContain(GUIONES.novena.via);
  });

  it('en la línea los bytes van de izquierda a derecha, y en el registro, al revés', () => {
    const equis = (estado: Estado): readonly number[] =>
      [0, 1, 2, 3].map((cual) => sitioDelByte(estado, cual).en[0]);
    const [primero] = PASOS['un-acierto'];
    const ultimo: Estado = { ...primero, sitio: 'en-el-registro' };
    expect(equis(primero)).toEqual([...equis(primero)].sort((a, b) => a - b));
    expect(equis(ultimo)).toEqual([...equis(ultimo)].sort((a, b) => b - a));
  });
});
