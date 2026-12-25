/** Lo que se queda quieto y lo que cambia en las tres mesas, contra lo que imprimen los programas del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ANTES,
  AHORA,
  estadoDelPaso,
  inserta,
  montaje,
  nodosDe,
  REPOSO,
} from '#contenido/laminas/lam-tres-inmutabilidades/montaje.ts';
import type { Estado, Nodo } from '#contenido/laminas/lam-tres-inmutabilidades/montaje.ts';

const salida = (ejemplo: string): string =>
  readFileSync(`ejemplos/inmutabilidad/${ejemplo}/resultados.json`, 'utf8').replaceAll('\\n', '\n');
const enElPaso = (paso: number): Estado => estadoDelPaso('que-se-mueve', paso - 1);
const solidosDe = (estado: Estado) => montaje(estado).solidos;
/** Los números que se leen, en orden, en los sólidos cuyo nombre empieza así. */
const leidos = (empieza: string, estado: Estado): readonly string[] =>
  solidosDe(estado).flatMap(({ id, impresos = [] }) =>
    id.startsWith(empieza) ? impresos.map(({ texto }) => texto) : [],
  );
/** Dónde está cada uno de los que empiezan así. La luz no cuenta. */
const donde = (empieza: string, estado: Estado) =>
  solidosDe(estado).flatMap((solido) =>
    solido.id.startsWith(empieza)
      ? [{ id: solido.id, en: solido.en, hasta: solido.forma === 'hilo' ? solido.hasta : null }]
      : [],
  );
const encendidas = (estado: Estado): ReadonlySet<string | undefined> =>
  new Set(solidosDe(estado).flatMap(({ pieza, luz = 0 }) => (luz > 0.6 ? [pieza] : [])));

describe('el árbol', () => {
  it('comparte lo mismo que el del programa', () => {
    const viejo = [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15].reduce<Nodo | null>(inserta, null);
    const nuevo = inserta(viejo, 16);
    const iguales = nodosDe(nuevo).filter((nodo) => nodosDe(viejo).includes(nodo));
    const cuentas = [nodosDe(viejo), nodosDe(nuevo), iguales].map(({ length }) => String(length));
    expect(salida('arbol')).toContain(
      `el viejo tiene ${cuentas[0] ?? ''} nodos y el nuevo ${cuentas[1] ?? ''}, y comparten ${cuentas[2] ?? ''}`,
    );
  });

  it('en la lámina hace tres nodos y comparte cuatro', () => {
    const viejos = nodosDe(ANTES);
    const nuevos = nodosDe(AHORA).filter((nodo) => !viejos.includes(nodo));
    expect(nuevos.map(({ clave }) => clave)).toEqual([4, 6, 7]);
    expect(viejos.filter((nodo) => nodosDe(AHORA).includes(nodo))).toHaveLength(4);
    expect(leidos('nuevo/', REPOSO)).toEqual(['4', '6', '7']);
    expect(leidos('viejo/', REPOSO)).toHaveLength(viejos.length);
  });
});

describe('en el papel', () => {
  it('las dos listas han acabado como dicen sus programas', () => {
    expect(salida('solo-el-nombre')).toContain(`la lista final: [${leidos('lista/', REPOSO).join(', ')}]`);
    const dentro = leidos('dentro/', REPOSO).join(', ');
    expect(salida('tupla')).toContain(`([${dentro}], ${leidos('objeto/', REPOSO).join('')})`);
  });
});

describe('paso a paso', () => {
  it('la primera lista crece, y la flecha del nombre no se mueve', () => {
    expect(leidos('lista/', enElPaso(1))).toEqual(['1', '2', '3']);
    expect(leidos('lista/', enElPaso(2))).toEqual(['1', '2', '3', '4']);
    expect(donde('flecha-del-nombre', enElPaso(2))).toEqual(donde('flecha-del-nombre', enElPaso(1)));
    expect(donde('flecha-del-nombre', enElPaso(2))).not.toHaveLength(0);
  });

  it('la lista de dentro crece, y la tupla no', () => {
    expect(leidos('dentro/', enElPaso(3))).toEqual(['1', '2', '3']);
    expect(leidos('dentro/', enElPaso(4))).toEqual(['1', '2', '3', '4']);
    expect(donde('objeto', enElPaso(4))).toEqual(donde('objeto', enElPaso(3)));
  });

  it('la versión nueva aparece sin que se mueva nada de la vieja', () => {
    expect(leidos('nuevo/', enElPaso(4))).toEqual([]);
    expect(leidos('nuevo/', enElPaso(5))).toEqual(['4', '6', '7']);
    expect(donde('viejo/', enElPaso(5))).toEqual(donde('viejo/', enElPaso(4)));
  });

  it('en cada paso se enciende la pieza de la que se habla', () => {
    const piezas = ['nombre', 'lista', 'objeto', 'dentro', 'version-nueva', 'comun'];
    expect(piezas.map((_, i) => [...encendidas(enElPaso(i + 1))])).toEqual(piezas.map((pieza) => [pieza]));
  });
});
