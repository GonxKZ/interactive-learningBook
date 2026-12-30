/** Los bloques de las tres bandejas suman lo que dijo el programa, y la cuenta que se ve sale bien, o mal cuando debe. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-tres-arboles-de-l/lamina.ts';
import {
  calcula,
  CUENTA,
  dice,
  esSigno,
  estadoDelPaso,
  ladosDe,
  REPOSO,
} from '#contenido/laminas/lam-tres-arboles-de-l/casos.ts';
import type { Cuenta, Estado, Manera } from '#contenido/laminas/lam-tres-arboles-de-l/casos.ts';
import { bytesDe, montaje, PALABRAS } from '#contenido/laminas/lam-tres-arboles-de-l/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const MANERAS = ['objetos', 'variante', 'array'] as const;
const pieza = (cual: string) => lamina.piezas.find(({ id }) => id === cual);
/** Los estados de un recorrido, uno por paso. */
const pasosDe = (cual: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === cual)?.pasos ?? []).map((_, paso) => estadoDelPaso(cual, paso));
const pasoDe = (cual: string, paso: number): Estado => {
  const estado = pasosDe(cual)[paso];
  if (estado === undefined) throw new Error(`«${cual}» no tiene paso ${String(paso)}`);
  return estado;
};
const buscar = (cual: string, estado: Estado): Solido => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
const pone = (cual: string, estado: Estado): string =>
  (buscar(cual, estado).impresos ?? []).map(({ texto }) => texto).join(' ');
/** La cuenta escrita como se escribe, con sus paréntesis. */
const escrita = (cuenta: Cuenta): string => {
  const de = (sitio: number): string => {
    const nodo = cuenta[sitio];
    if (nodo === undefined) return '?';
    if (!esSigno(nodo)) return dice(nodo);
    const [a, b] = ladosDe(cuenta, nodo).map((lado) => de(cuenta.indexOf(lado)));
    return `(${a ?? '?'} ${nodo.signo} ${b ?? '?'})`;
  };
  return de(cuenta.length - 1);
};

/** Lo que imprimió `ocupa.cpp`: los bytes y las peticiones de cada manera. */
const salida = (() => {
  const { pasos } = z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(
      JSON.parse(
        readFileSync(
          resolve(
            import.meta.dirname,
            '../../ejemplos/patrones-de-recorrido-y-creacion/expresiones/resultados.json',
          ),
          'utf8',
        ),
      ),
    );
  return pasos.find(({ id }) => id === 'ocupa')?.salida ?? '';
})();
const RENGLON: Readonly<Record<Manera, RegExp>> = {
  objetos: /con objetos +(\d+) +(\d+)/u,
  variante: /con variant +(\d+) +(\d+)/u,
  array: /en un array +(\d+) +(\d+)/u,
};

describe('en el papel', () => {
  it.each(MANERAS)('los bloques de «%s» suman lo que dijo el programa, su ficha y su bandeja', (manera) => {
    const [, bytes = '', peticiones = ''] = RENGLON[manera].exec(salida) ?? [];
    expect(String(bytesDe(manera, CUENTA))).toBe(bytes);
    const cifras = pieza(manera)?.cifras ?? [];
    expect(cifras.map(({ valor }) => valor)).toEqual([peticiones, bytes]);
    expect(pone(`bandeja-${manera}`, REPOSO)).toBe(`${bytes} bytes`);
  });

  it('todos los bloques son de 8 bytes, y lo que no usa un número son 23', () => {
    for (const manera of MANERAS)
      for (const nodo of CUENTA)
        for (const palabra of PALABRAS[manera](nodo))
          expect(palabra.reduce((suma, { bytes }) => suma + bytes, 0)).toBe(8);
    const sinUsar = PALABRAS.variante({ quien: 'uno', vale: 1 })
      .flat()
      .filter((trozo) => trozo.pieza === 'variante/hueco');
    expect(sinUsar.reduce((suma, { bytes }) => suma + bytes, 0)).toBe(23);
    expect(pieza('variante/hueco')?.cabida).toEqual([{ cuantos: 23, de: 'bytes' }]);
  });

  it('cada signo va detrás de sus dos lados, y sale −3', () => {
    CUENTA.forEach((nodo, sitio) => {
      if (esSigno(nodo)) expect(nodo.izquierda).toBeLessThan(sitio - 1);
    });
    expect(escrita(CUENTA)).toBe('((1 + 2) * (3 − 4))');
    expect(calcula(CUENTA)).toEqual([1, 2, 3, 3, 4, -1, -3]);
  });
});

describe('preguntando de objeto en objeto', () => {
  it('cada letrero dice lo que vale su nodo, o la cuenta que se ha quedado a medias', () => {
    const sabido = new Map(CUENTA.map(({ quien }, i) => [quien, calcula(CUENTA)[i] ?? Number.NaN]));
    const numero = (texto: string): number => Number(texto.replace('−', '-'));
    for (const { saben } of pasosDe('de-llamada-en-llamada'))
      for (const nodo of CUENTA) {
        const letrero = saben.objetos?.[nodo.quien];
        if (letrero === undefined) continue;
        if (!esSigno(nodo)) {
          expect(numero(letrero)).toBe(nodo.vale);
          continue;
        }
        const [a = '', signo = '', b = '', , fin] = letrero.split(' ');
        expect(signo).toBe(nodo.signo);
        const vistos = [a, b].map((lado) => (lado === '?' ? null : numero(lado)));
        const suyos = ladosDe(CUENTA, nodo).map(({ quien }) => sabido.get(quien));
        vistos.forEach((visto, i) => {
          if (visto !== null) expect(visto).toBe(suyos[i]);
        });
        if (fin !== undefined) expect(numero(fin)).toBe(sabido.get(nodo.quien));
      }
  });
});

it('con todo sumas esperan los tres signos, y en el array cada uno lee lo de dos sitios antes', () => {
  const { cuentas, saben } = pasoDe('todo-sumas', 0);
  expect([escrita(cuentas.objetos), escrita(cuentas.array)]).toEqual(
    Array.from({ length: 2 }, () => '(((1 + 2) + 3) + 4)'),
  );
  expect(calcula(cuentas.array)).toEqual([1, 2, 3, 3, 6, 4, 10]);
  const signos = cuentas.objetos.filter(esSigno);
  expect(signos.map(({ quien }) => saben.objetos?.[quien])).toEqual(['? + ?', '? + ?', '? + ?']);
  for (const signo of signos) expect(cuentas.array.indexOf(signo) - signo.izquierda).toBe(2);
});

it('en el array van apareciendo los resultados, y al final están los siete', () => {
  const pasos = pasosDe('de-izquierda-a-derecha');
  expect(pasos.map(({ apuntados }) => apuntados)).toEqual([2, 3, 6, 7]);
  const escritos = (estado: Estado): readonly string[] =>
    CUENTA.map((_, sitio) => pone(`resultado-${String(sitio)}`, estado));
  expect(escritos(pasoDe('de-izquierda-a-derecha', 2))).toEqual(['1', '2', '3', '3', '4', '−1', '']);
});

describe('al cambiar la cuenta', () => {
  it('con la suma hecha sigue saliendo −3 en las tres', () => {
    const { cuentas } = pasoDe('la-suma-ya-hecha', 2);
    for (const manera of MANERAS)
      expect([escrita(cuentas[manera]), calcula(cuentas[manera]).at(-1)]).toEqual(['(3 * (3 − 4))', -3]);
  });

  it('con objetos es otro nodo, y con `std::variant` es el mismo en el mismo sitio', () => {
    const [primero, segundo] = pasosDe('la-suma-ya-hecha');
    const hay = (id: string, estado = REPOSO): boolean => montaje(estado).solidos.some((s) => s.id === id);
    expect([hay('objetos-hecha-tarjeta', primero), hay('objetos-mas-tarjeta', primero)]).toEqual([
      true,
      false,
    ]);
    expect(buscar('variante-mas-tarjeta', segundo ?? REPOSO).en).toEqual(
      buscar('variante-mas-tarjeta', REPOSO).en,
    );
    expect(pone('variante-mas-tarjeta', segundo ?? REPOSO)).toBe('3');
  });

  it('en el array los signos dicen los sitios corregidos', () => {
    const hecha = pasoDe('la-suma-ya-hecha', 2);
    const signos = ['array-menos-izquierda', 'array-por-izquierda'];
    expect(signos.map((id) => pone(id, REPOSO))).toEqual(['←3', '←2']);
    expect(signos.map((id) => pone(id, hecha))).toEqual(['←1', '←0']);
  });

  it('un 5 donde había un 4 solo cambia los tres últimos resultados', () => {
    const antes = calcula(CUENTA);
    const ahora = calcula(pasoDe('otro-numero', 1).cuentas.array);
    expect(ahora).toEqual([1, 2, 3, 3, 5, -2, -6]);
    expect(ahora.findIndex((uno, i) => uno !== antes[i])).toBe(4);
  });
});

describe('leído al día siguiente', () => {
  const [conObjetos, tambienElArray] = pasosDe('leido-otro-dia');

  it('los hilos de los objetos acaban donde estaba cada uno ayer', () => {
    const hilo = buscar('objetos-hilo-mas-izquierda', conObjetos ?? REPOSO);
    const antes = buscar('objetos-hilo-mas-izquierda', REPOSO);
    const suelo = buscar('huella-objetos-uno', conObjetos ?? REPOSO);
    const ayer = buscar('objetos-uno-tarjeta', REPOSO);
    if (hilo.forma !== 'hilo' || antes.forma !== 'hilo') throw new Error('no son hilos');
    expect([hilo.hasta[0], hilo.hasta[2]]).toEqual([ayer.en[0], ayer.en[2]]);
    expect([suelo.en[0], suelo.en[2]]).toEqual([ayer.en[0], ayer.en[2]]);
    expect(hilo.en[0]).not.toBe(antes.en[0]);
    // Y ahora ahí no hay ningún nodo.
    const nodos = montaje(conObjetos ?? REPOSO).solidos.filter(({ id }) => /^objetos-\w+-tarjeta$/u.test(id));
    for (const { en } of nodos)
      if (en[2] === suelo.en[2]) expect(Math.abs(en[0] - hilo.hasta[0])).toBeGreaterThan(1.4);
  });

  it('los del array se mudan con él', () => {
    const [hilo, antes] = [tambienElArray ?? REPOSO, REPOSO].map((estado) =>
      buscar('array-hilo-mas', estado),
    );
    const nodo = buscar('array-uno-tarjeta', tambienElArray ?? REPOSO).en[2];
    const deAntes = buscar('array-uno-tarjeta', REPOSO).en[2];
    if (hilo?.forma !== 'hilo' || antes?.forma !== 'hilo') throw new Error('no son hilos');
    expect(hilo.hasta[2] - antes.hasta[2]).toBeCloseTo(nodo - deAntes);
  });
});

it('con el signo más un sitio antes se hace 1 + 1, y sale −2', () => {
  const { cuentas } = pasoDe('el-signo-antes-de-tiempo', 1);
  expect(calcula(cuentas.array)).toEqual([1, 2, 2, 3, 4, -1, -2]);
});
