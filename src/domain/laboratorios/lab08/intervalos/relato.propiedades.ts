/**
 * Lo que da por hecho cada frase de la narración, comprobado contra la memoria de antes y la de después del
 * paso. Un algoritmo puede estar bien y contarse mal.
 */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { rango } from '../comun/numeros.ts';
import type { Hecho } from './hechos.ts';
import {
  ESTRATEGIAS,
  casillasDe,
  construir,
  contenido,
  cubre,
  despuesDe,
  elementosDe,
  normalizar,
  notaDe,
  sumar,
} from './modelo.ts';
import type { EstadoDeIntervalos, Operacion, Tramo } from './modelo.ts';
import { aplicarPaso, motivoParaNoHacer, planear } from './planes.ts';

interface Momento {
  readonly antes: EstadoDeIntervalos;
  readonly despues: EstadoDeIntervalos;
  readonly operacion: Operacion;
  /** Lo que valen los elementos cuando empieza la operación. */
  readonly valores: readonly number[];
}

const enOcho = (numero: number): string => numero.toString(2).padStart(8, '0');

/** Las parejas de lo que dice un paso y lo que hay. */
function loQueAfirma(
  hecho: Hecho,
  { antes, despues, operacion, valores }: Momento,
): readonly (readonly [dice: unknown, hay: unknown])[] {
  const { forma } = antes;
  const suman = ({ desde, hasta }: Tramo): number => sumar(valores.slice(desde - 1, hasta));
  const losPrimeros = (cuantos: number): number => suman({ desde: 1, hasta: cuantos });
  const cuenta = (casilla: number, elemento: number): boolean => {
    const suyos = cubre(forma, casilla);
    return suyos !== null && suyos.desde <= elemento && elemento <= suyos.hasta;
  };
  const dondeCuenta = (elemento: number): readonly number[] =>
    rango(1, casillasDe(forma)).filter((casilla) => cuenta(casilla, elemento));
  const entraEntera = (casilla: number): boolean => {
    const suyos = cubre(forma, casilla);
    return suyos !== null && operacion.desde <= suyos.desde && suyos.hasta <= operacion.hasta;
  };
  const entraAlgo = (casilla: number): boolean =>
    rango(operacion.desde, operacion.hasta + 1).some((elemento) => cuenta(casilla, elemento));
  const gana = (casilla: number): number => contenido(despues, casilla) - contenido(antes, casilla);
  switch (hecho.tipo) {
    case 'suma-seguidas':
      return [
        [hecho.suman, suman({ desde: hecho.desde + 1, hasta: hecho.hasta + 1 })],
        [hecho.lleva, suman({ desde: operacion.desde, hasta: hecho.hasta + 1 })],
        [Math.floor(hecho.desde / 8), Math.floor(hecho.hasta / 8)],
      ];
    case 'cambia-seguidas':
      return [[hecho.ganan, [gana(hecho.desde), gana(hecho.hasta)]]];
    case 'lee-prefijo':
      return [[hecho.valor, losPrimeros(hecho.casilla)]];
    case 'resta-prefijo':
      return [
        [hecho.valor, losPrimeros(hecho.casilla)],
        [hecho.lleva, suman(operacion)],
      ];
    case 'toma': {
      const { tomada, signo, lleva, siguiente, luegoResta } = hecho;
      const quedaPorRestar = signo === 1 ? losPrimeros(operacion.desde - 1) : 0;
      return [
        [tomada.valor, suman(tomada.cubre)],
        [enOcho(siguiente), enOcho(tomada.casilla).replace(/1(?=0*$)/u, '0')],
        [luegoResta, signo === 1 && siguiente === 0 ? operacion.desde - 1 : 0],
        // Con lo que lleva y lo que dice que falta sale lo que se pide.
        [lleva + signo * losPrimeros(siguiente) - quedaPorRestar, suman(operacion)],
      ];
    }
    case 'cambia': {
      const donde = dondeCuenta(operacion.desde);
      const orden = donde.indexOf(hecho.casilla);
      return [
        [hecho.valor, contenido(despues, hecho.casilla)],
        [hecho.cuanto, gana(hecho.casilla)],
        [hecho.siguiente, donde[hecho.en === 'fenwick' ? orden + 1 : orden - 1] ?? 0],
      ];
    }
    case 'cambia-uno':
      return [
        [[...hecho.casillas].sort((una, otra) => una - otra), dondeCuenta(hecho.elemento)],
        ...hecho.casillas.map((casilla) => [hecho.cuanto, gana(casilla)] as const),
      ];
    case 'piso': {
      const { izquierda, derecha, tomaIzquierda, tomaDerecha, lleva, siguen } = hecho;
      const tomadas = [tomaIzquierda, tomaDerecha].flatMap((tomada) => tomada ?? []);
      const quedan = siguen === null ? [] : rango(siguen[0], siguen[1] + 1);
      return [
        [lleva + sumar(quedan.map((casilla) => contenido(antes, casilla))), suman(operacion)],
        ...tomadas.map(({ casilla, valor }) => [valor, contenido(antes, casilla)] as const),
        // Se suman porque la de encima se sale del tramo. La de arriba del todo no tiene ninguna encima.
        ...tomadas.map(({ casilla }) => [casilla > 1 && entraEntera(casilla >> 1), false] as const),
        ...(tomadas.length === 0 ? [[izquierda % 2, 0] as const, [derecha % 2, 1] as const] : []),
      ];
    }
    case 'baja':
    case 'reparte': {
      const { casilla, sigue } = hecho;
      const [nota, ganan] = hecho.tipo === 'baja' ? [0, 0] : [hecho.nota, hecho.ganan];
      const debajo = [2 * casilla, 2 * casilla + 1];
      return [
        [entraEntera(casilla), false],
        [sigue, debajo.filter(entraAlgo)],
        [nota, notaDe(antes, casilla)],
        [0, notaDe(despues, casilla)],
        ...debajo.map((una) => [ganan, gana(una)] as const),
        ...debajo
          .filter((una) => una < elementosDe(forma))
          .map((una) => [nota, notaDe(despues, una) - notaDe(antes, una)] as const),
      ];
    }
    case 'toma-entera':
      return [
        [entraEntera(hecho.tomada.casilla), true],
        [hecho.tomada.valor, suman(hecho.tomada.cubre)],
      ];
    case 'apunta': {
      const { casilla, cuanto, nota } = hecho;
      return [
        [entraEntera(casilla), true],
        [hecho.gana, gana(casilla)],
        [nota ?? 0, notaDe(despues, casilla)],
        [nota === null ? 0 : cuanto, notaDe(despues, casilla) - notaDe(antes, casilla)],
      ];
    }
    case 'rehace':
      return [
        [hecho.valor, contenido(despues, hecho.casilla)],
        [hecho.valor, contenido(antes, 2 * hecho.casilla) + contenido(antes, 2 * hecho.casilla + 1)],
      ];
  }
}

const operacion: fc.Arbitrary<Operacion> = fc.record({
  tipo: fc.constantFrom('preguntar' as const, 'anadir' as const),
  desde: fc.integer({ min: 1, max: 16 }),
  hasta: fc.integer({ min: 1, max: 16 }),
  cuanto: fc.constantFrom(-2, -1, 1, 2),
});

test.prop([
  fc.constantFrom(...ESTRATEGIAS),
  fc.array(fc.integer({ min: -9, max: 9 }), { minLength: 16, maxLength: 16 }),
  fc.array(operacion, { minLength: 1, maxLength: 20 }),
])('lo que da por hecho cada frase es verdad', (estrategia, inicial, operaciones) => {
  const forma = normalizar({ estrategia, inicial });
  let estado = construir(forma);
  let valores = forma.inicial;
  for (const una of operaciones) {
    if (motivoParaNoHacer(estado, una) !== null) continue;
    const sumadas: number[] = [];
    for (const paso of planear(estado, una).pasos) {
      const { hecho } = paso;
      const despues = aplicarPaso(estado, paso);
      const lugar = `${estrategia}, ${hecho.tipo}, ${una.tipo} del ${una.desde} al ${una.hasta}`;
      for (const [dice, hay] of loQueAfirma(hecho, { antes: estado, despues, operacion: una, valores }))
        expect(dice, lugar).toEqual(hay);
      if (hecho.tipo === 'toma') {
        expect(hecho.yaSumada, lugar).toBe(sumadas.includes(hecho.tomada.casilla));
        sumadas.push(hecho.tomada.casilla);
      }
      estado = despues;
    }
    valores = despuesDe(valores, una);
  }
});
