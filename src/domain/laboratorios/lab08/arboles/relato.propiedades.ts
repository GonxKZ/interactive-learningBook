/**
 * Lo que da por hecho cada frase de la narración, comprobado contra el árbol de antes y el de después del
 * paso. Un algoritmo puede estar bien y contarse mal.
 */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import type { Hecho, Resultado } from './hechos.ts';
import {
  NADA,
  NEGRO,
  clavesDe,
  clavesPorNodo,
  minimoPorNodo,
  nodoB,
  nodoRojinegro,
  normalizar,
} from './modelo.ts';
import type { EstadoDelArbol, NodoB, Operacion } from './modelo.ts';
import { aplicarPaso, montar, planear } from './planes.ts';
import { cumpleLasReglasDelColor, estaBienLleno } from './reglas.ts';

/** Los nodos negros que hay desde un nodo hasta cada sitio donde ya no hay nadie, de izquierda a derecha. */
function negrosPorCamino(estado: EstadoDelArbol, desde: number): readonly number[] {
  if (desde === NADA) return [0];
  const { color, izquierda, derecha } = nodoRojinegro(estado.memoria, desde);
  const suyo = color === NEGRO ? 1 : 0;
  return [izquierda, derecha].flatMap((hijo) => negrosPorCamino(estado, hijo).map((negros) => negros + suyo));
}

const nodo = (estado: EstadoDelArbol, direccion: number): NodoB =>
  nodoB(estado.forma, estado.memoria, direccion);

/** Pisos de un B-tree, que tiene todas las hojas en el mismo. */
function pisos(estado: EstadoDelArbol): number {
  let cuantos = 0;
  for (let en = estado.cabecera.raiz; en !== NADA; cuantos += 1) en = nodo(estado, en).hijos[0] ?? NADA;
  return cuantos;
}

/** Las parejas de lo que dice un paso y lo que hay. */
function loQueAfirma(
  hecho: Hecho,
  { antes, despues }: { readonly antes: EstadoDelArbol; readonly despues: EstadoDelArbol },
): readonly (readonly [dice: unknown, hay: unknown])[] {
  const { forma, cabecera } = antes;
  const dentro = forma.estrategia === 'b' && hecho.tipo !== 'mira-nodo' ? [] : clavesDe(antes);
  switch (hecho.tipo) {
    case 'padre-negro':
    case 'raiz-negra':
    case 'tapa-la-falta':
      return [[true, cumpleLasReglasDelColor(despues)]];
    case 'repinta':
      return [[negrosPorCamino(antes, cabecera.raiz), negrosPorCamino(despues, cabecera.raiz)]];
    case 'gira':
      return [
        [hecho.para === 'acaba', cumpleLasReglasDelColor(despues)],
        [hecho.colorBaja, nodoRojinegro(despues.memoria, hecho.baja.nodo).color],
        [hecho.colorSube, nodoRojinegro(despues.memoria, hecho.sube.nodo).color],
      ];
    case 'descuelga':
      return [[!hecho.faltaUno, despues.cabecera.raiz !== NADA && cumpleLasReglasDelColor(despues)]];
    case 'sube-la-falta': {
      const { izquierda, derecha } = nodoRojinegro(despues.memoria, hecho.padre.nodo);
      return [[new Set(negrosPorCamino(despues, izquierda)), new Set(negrosPorCamino(despues, derecha))]];
    }
    case 'busca-sucesor':
      return [[hecho.sucesor.clave, dentro.find((clave) => clave > hecho.sale.clave)]];
    case 'confirma':
      return [[hecho.candidato?.clave, dentro.find((clave) => clave >= hecho.clave)]];
    case 'mira-medio':
      return [[hecho.suya, dentro[hecho.orden]]];
    case 'mira-nodo':
      return hecho.hoja || hecho.esta ? [[hecho.esta, dentro.includes(hecho.clave)]] : [];
    case 'parte':
      return [
        [clavesPorNodo(forma), nodo(antes, hecho.nodo).claves.length],
        [hecho.pasan, nodo(despues, hecho.nuevo).claves],
        [true, nodo(despues, hecho.padre).claves.includes(hecho.sube)],
      ];
    case 'raiz-nueva':
      return [[pisos(antes) + 1, pisos(despues)]];
    case 'raiz-vacia':
      return [[pisos(antes) - 1, pisos(despues)]];
    case 'mete':
      return hecho.primera
        ? [[NADA, cabecera.raiz]]
        : [[hecho.corren, nodo(antes, hecho.nodo).claves.filter((clave) => clave > hecho.clave).length]];
    case 'saca': {
      const quedan = nodo(despues, hecho.nodo).claves.length;
      return [
        [hecho.quedan, quedan],
        [hecho.corto, quedan < (hecho.nodo === cabecera.raiz ? 1 : minimoPorNodo(forma))],
      ];
    }
    case 'cambia-por':
      return [[hecho.otra, clavesDe(antes).findLast((clave) => clave < hecho.clave)]];
    case 'presta':
      return [
        [true, nodo(antes, hecho.de).claves.length > minimoPorNodo(forma)],
        [true, nodo(antes, hecho.padre).claves.includes(hecho.baja)],
        [true, nodo(despues, hecho.padre).claves.includes(hecho.sube)],
      ];
    case 'funde': {
      const { hijos } = nodo(antes, hecho.padre);
      const claves = (uno: number | undefined): number =>
        uno === undefined ? 0 : nodo(antes, uno).claves.length;
      const minimo = minimoPorNodo(forma);
      const corto = hijos.indexOf(claves(hecho.nodo) < minimo ? hecho.nodo : hecho.con);
      const conDeSobra = [hijos[corto - 1], hijos[corto + 1]].filter((uno) => claves(uno) > minimo);
      return [[[], conDeSobra]];
    }
    case 'corre':
      return [[hecho.cuantas, dentro.length - hecho.orden - (hecho.hacia === 'adelante' ? 1 : 0)]];
    case 'crece':
      return [[hecho.n, dentro.length]];
    case 'baja':
    case 'cuelga':
    case 'primer-nodo':
    case 'recorre':
    case 'fin-del-recorrido':
      return [];
  }
}

const AL_ACABAR: Readonly<
  Record<Resultado['tipo'], readonly [antes: boolean | null, despues: boolean | null]>
> = {
  esta: [true, true],
  'no-esta': [false, false],
  puesta: [false, true],
  'ya-estaba': [true, true],
  quitada: [true, false],
  'no-estaba': [false, false],
  recorrido: [null, null],
};

const CLAVES = 60;
const operacion: fc.Arbitrary<Operacion> = fc.record({
  tipo: fc.constantFrom('poner' as const, 'quitar' as const, 'quitar' as const, 'buscar' as const),
  clave: fc.oneof(fc.nat(CLAVES), fc.nat(8)),
});

test.prop(
  [
    fc.constantFrom('rojinegro' as const, 'b' as const, 'b' as const, 'ordenado' as const),
    fc.constantFrom(4, 8),
    // Árboles grandes y otros que se quedan sin nada.
    fc.oneof(
      fc.uniqueArray(fc.nat(CLAVES), { maxLength: 45, size: 'max' }),
      fc.uniqueArray(fc.nat(8), { maxLength: 6 }),
    ),
    fc.array(operacion, { maxLength: 40, size: 'max' }),
  ],
  { numRuns: 200 },
)('lo que da por hecho cada frase se cumple en el árbol', (estrategia, hijos, inicial, lista) => {
  let estado = montar(normalizar({ estrategia, hijos, recambios: 0, semilla: 1, principio: 16 }), inicial);
  for (const una of lista) {
    const { pasos, resultado } = planear(estado, una);
    const alEmpezar = estado;
    for (const paso of pasos) {
      const despues = aplicarPaso(estado, paso);
      for (const [dice, hay] of loQueAfirma(paso.hecho, { antes: estado, despues }))
        expect(hay, `${paso.hecho.tipo} al ${una.tipo} la ${una.clave}`).toEqual(dice);
      estado = despues;
    }
    const [antes, despues] = AL_ACABAR[resultado.tipo];
    if (antes !== null) expect(clavesDe(alEmpezar).includes(una.clave)).toBe(antes);
    if (despues !== null) expect(clavesDe(estado).includes(una.clave)).toBe(despues);
    expect(estaBienLleno(estado)).toBe(true);
  }
});
