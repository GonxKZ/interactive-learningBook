/**
 * Lo que da por hecho cada frase de la narración, comprobado contra la memoria de antes y la de después del
 * paso. Un algoritmo puede estar bien y contarse mal.
 */
import { test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { formas, operaciones } from './_pruebas/alAzar.ts';
import { rango } from '../comun/numeros.ts';
import type { CambioDelPuntero, Casillas, Hecho } from './hechos.ts';
import {
  DATO,
  DEL_NODO,
  DE_LA_LISTA,
  OBJETO,
  capacidadSiguiente,
  cuantosHay,
  elementosDe,
  loQueHaya,
  mirar,
  nodosDe,
  vectorPorDentro,
} from './modelo.ts';
import type { EstadoDeSecuencia, Operacion } from './modelo.ts';
import { aplicarPaso, montar, motivoParaNoHacer, planear } from './planes.ts';

interface Usada {
  readonly desde: number;
  readonly hasta: number;
}

interface Momento {
  /** Al empezar la operación. */
  readonly alEmpezar: EstadoDeSecuencia;
  readonly antes: EstadoDeSecuencia;
  readonly despues: EstadoDeSecuencia;
  readonly operacion: Operacion;
  /** La memoria de todos los bloques que ha tenido el vector hasta este paso. */
  readonly usados: readonly Usada[];
}
type Afirmaciones = readonly (readonly [dice: unknown, hay: unknown])[];

const suma = (numeros: readonly number[]): number => numeros.reduce((total, uno) => total + uno, 0);
const enLasCasillas = (
  { memoria }: EstadoDeSecuencia,
  { bloque, desde, hasta }: Casillas,
): readonly number[] => rango(desde, hasta + 1).map((casilla) => mirar(memoria, bloque + casilla * DATO));

/** El puntero cambia de suerte justo cuando lo dice el paso, y no antes ni después. */
function delPuntero(cambio: CambioDelPuntero | null, { antes, despues }: Momento): Afirmaciones {
  const [habia, hay] = [antes.cabecera.puntero, despues.cabecera.puntero];
  if (cambio === null) return [[habia, hay]];
  const perdida = loQueHaya(despues.memoria, cambio.antes.direccion);
  return [
    [cambio.antes, habia],
    [{ ...cambio.antes, suerte: cambio.ahora }, hay],
    // Si solo se ha corrido, en su dirección sigue habiendo algo que se puede leer.
    [cambio.ahora === 'corrido' && perdida === null, false],
  ];
}

function delBloquePedido(
  { antes, usados }: Momento,
  nuevo: number,
  capacidad: number,
  reutiliza: boolean,
): Afirmaciones {
  const dentro = vectorPorDentro(antes);
  const hasta = nuevo + capacidad * DATO;
  return [
    [capacidad, capacidadSiguiente(antes.forma.crecimiento, dentro.capacidad)],
    [dentro.n, dentro.capacidad],
    [reutiliza, usados.some((uno) => uno.desde < hasta && nuevo < uno.hasta)],
  ];
}

function deLaMudanza(
  hecho: Hecho & { readonly tipo: 'pide-bloque' | 'estrena' | 'muda' | 'cambia-de-bloque' | 'se-muda' },
  momento: Momento,
): Afirmaciones {
  const { alEmpezar, antes, despues } = momento;
  switch (hecho.tipo) {
    case 'pide-bloque':
      return [
        [hecho.n, vectorPorDentro(antes).n],
        ...delBloquePedido(momento, hecho.bloque, hecho.capacidad, hecho.reutiliza),
        ...delPuntero(null, momento),
      ];
    case 'estrena':
      return [[hecho.valor, mirar(despues.memoria, hecho.bloque + hecho.casilla * DATO)]];
    case 'muda':
      return [
        [enLasCasillas(antes, hecho.de), enLasCasillas(despues, hecho.a)],
        [[0, 1].includes(hecho.a.desde - hecho.de.desde), true],
        [hecho.de.bloque, vectorPorDentro(antes).inicio],
      ];
    case 'cambia-de-bloque':
      return [
        [hecho.viejo, vectorPorDentro(antes).inicio],
        [hecho.nuevo, vectorPorDentro(despues).inicio],
        [vectorPorDentro(despues).n, vectorPorDentro(alEmpezar).n + 1],
        ...delPuntero(hecho.puntero, momento),
      ];
    case 'se-muda':
      return [
        [hecho.copias, vectorPorDentro(antes).n],
        [hecho.viejo, vectorPorDentro(antes).inicio],
        [hecho.nuevo, vectorPorDentro(despues).inicio],
        [[...(hecho.copias === 0 ? [] : elementosDe(antes)), hecho.valor], elementosDe(despues)],
        ...delBloquePedido(momento, hecho.nuevo, hecho.capacidad, hecho.reutiliza),
        ...delPuntero(hecho.puntero, momento),
      ];
  }
}

function delVector(
  hecho: Hecho & {
    readonly tipo: 'pone' | 'pone-seguidos' | 'alarga' | 'corre' | 'mete' | 'acorta' | 'suma-casillas';
  },
  momento: Momento,
): Afirmaciones {
  const { alEmpezar, antes, despues } = momento;
  const [dentro, luego] = [vectorPorDentro(antes), vectorPorDentro(despues)];
  switch (hecho.tipo) {
    case 'pone':
      return [
        [[...elementosDe(antes), hecho.valor], elementosDe(despues)],
        [hecho.casilla, dentro.n],
        [hecho.quedan, luego.capacidad - luego.n],
        [hecho.bloque, luego.inicio],
      ];
    case 'pone-seguidos':
      return [
        [hecho.casillas.desde, dentro.n],
        [hecho.casillas.hasta, luego.n - 1],
        [hecho.quedan, luego.capacidad - luego.n],
      ];
    case 'alarga':
      return [
        [hecho.valor, elementosDe(alEmpezar).at(-1)],
        [hecho.valor, mirar(despues.memoria, hecho.bloque + hecho.casilla * DATO)],
        [hecho.casilla, dentro.n],
        [dentro.n < dentro.capacidad, true],
      ];
    case 'corre': {
      const { casillas, hacia } = hecho;
      const salto = hacia === 'atras' ? 1 : -1;
      const destino = { ...casillas, desde: casillas.desde + salto, hasta: casillas.hasta + salto };
      return [
        [enLasCasillas(alEmpezar, casillas), enLasCasillas(despues, destino)],
        ...delPuntero(hecho.puntero, momento),
      ];
    }
    case 'mete':
      return [
        [elementosDe(alEmpezar).toSpliced(hecho.casilla, 0, hecho.valor), elementosDe(despues)],
        ...delPuntero(hecho.puntero, momento),
      ];
    case 'acorta':
      return [
        [hecho.n, luego.n],
        [hecho.n, vectorPorDentro(alEmpezar).n - 1],
        [hecho.capacidad, luego.capacidad],
        ...delPuntero(hecho.puntero, momento),
      ];
    case 'suma-casillas': {
      const { hasta } = hecho.casillas;
      return [
        [hecho.suman, suma(enLasCasillas(antes, hecho.casillas))],
        [hecho.lleva, suma(elementosDe(antes).slice(0, hasta + 1))],
        [hecho.cambiaLaSuma, antes.cabecera.lleva !== despues.cabecera.lleva],
      ];
    }
  }
}

function deLaLista(
  hecho: Hecho & {
    readonly tipo: 'crea-nodo' | 'engancha' | 'crea-seguidos' | 'anda' | 'suma-nodos' | 'desengancha';
  },
  momento: Momento,
): Afirmaciones {
  const { alEmpezar, antes, despues, operacion } = momento;
  const nodos = nodosDe(antes);
  switch (hecho.tipo) {
    case 'crea-nodo':
      return [
        [hecho.valor, mirar(despues.memoria, hecho.nodo + DEL_NODO.valor)],
        [nodosDe(despues).includes(hecho.nodo), false],
      ];
    case 'engancha': {
      const luego = nodosDe(despues);
      const donde = luego.indexOf(hecho.nodo);
      return [
        [hecho.anterior, luego[donde - 1] ?? OBJETO],
        [hecho.siguiente, luego[donde + 1] ?? OBJETO],
        [hecho.cuantos, luego.length],
        // «Los demás no se enteran».
        [luego.toSpliced(donde, 1), nodos],
      ];
    }
    case 'crea-seguidos':
      return [
        [[...nodos, ...hecho.nodos], nodosDe(despues)],
        [hecho.cuantos, cuantosHay(despues)],
      ];
    case 'anda': {
      const destino = 'posicion' in operacion ? operacion.posicion : -1;
      return [
        [hecho.nodos, nodos.slice(hecho.posicion + 1 - hecho.nodos.length, hecho.posicion + 1)],
        [hecho.falta, destino - hecho.posicion - 1],
        [despues.cabecera.va, nodos[hecho.posicion + 1] ?? OBJETO],
      ];
    }
    case 'suma-nodos': {
      const { posicion, suman, lleva } = hecho;
      const hasta = posicion + hecho.nodos.length;
      return [
        [hecho.nodos, nodos.slice(posicion, hasta)],
        [suman, suma(elementosDe(antes).slice(posicion, hasta))],
        [lleva, suma(elementosDe(antes).slice(0, hasta))],
        [hecho.acaba, hasta === nodos.length],
        [hecho.seMueve, antes.cabecera.va !== despues.cabecera.va],
        [hecho.cambiaLaSuma, antes.cabecera.lleva !== despues.cabecera.lleva],
      ];
    }
    case 'desengancha': {
      const donde = nodos.indexOf(hecho.nodo);
      return [
        [hecho.valor, elementosDe(alEmpezar)[donde]],
        [hecho.anterior, nodos[donde - 1] ?? OBJETO],
        [hecho.siguiente, nodos[donde + 1] ?? OBJETO],
        [nodos.toSpliced(donde, 1), nodosDe(despues)],
        [hecho.cuantos, mirar(despues.memoria, DE_LA_LISTA.cuantos)],
        ...delPuntero(hecho.puntero, momento),
      ];
    }
  }
}

function delPunteroGuardado(
  hecho: Hecho & { readonly tipo: 'apunta' | 'rehace-puntero' | 'sigue' },
  { alEmpezar, antes, despues, operacion }: Momento,
): Afirmaciones {
  switch (hecho.tipo) {
    case 'apunta':
      return [
        [hecho.valor, elementosDe(antes)[hecho.posicion]],
        [hecho.valor, mirar(antes.memoria, hecho.direccion)],
        [hecho.yaEstaba, JSON.stringify(antes.cabecera.puntero) === JSON.stringify(despues.cabecera.puntero)],
      ];
    case 'rehace-puntero':
      return [
        [hecho.valor, elementosDe(despues)[hecho.posicion]],
        [hecho.valor, mirar(despues.memoria, hecho.direccion)],
        [hecho.valor, elementosDe(alEmpezar)[hecho.posicion - 1]],
        ['valor' in operacion ? operacion.valor : null, elementosDe(despues)[hecho.posicion - 1]],
      ];
    case 'sigue':
      return [
        [hecho.puntero, antes.cabecera.puntero],
        [hecho.lee, mirar(antes.memoria, hecho.puntero.direccion)],
        [hecho.posicion === null ? hecho.lee : elementosDe(antes)[hecho.posicion], hecho.lee],
        [hecho.posicion === null && hecho.puntero.suerte === 'vale', false],
        [hecho.puntero.suerte === 'vale' && hecho.lee !== hecho.puntero.valor, false],
      ];
  }
}

function loQueAfirma(hecho: Hecho, momento: Momento): Afirmaciones {
  switch (hecho.tipo) {
    case 'pide-bloque':
    case 'estrena':
    case 'muda':
    case 'cambia-de-bloque':
    case 'se-muda':
      return deLaMudanza(hecho, momento);
    case 'pone':
    case 'pone-seguidos':
    case 'alarga':
    case 'corre':
    case 'mete':
    case 'acorta':
    case 'suma-casillas':
      return delVector(hecho, momento);
    case 'crea-nodo':
    case 'engancha':
    case 'crea-seguidos':
    case 'anda':
    case 'suma-nodos':
    case 'desengancha':
      return deLaLista(hecho, momento);
    case 'apunta':
    case 'rehace-puntero':
    case 'sigue':
      return delPunteroGuardado(hecho, momento);
    case 'suma-nada':
      return [
        [cuantosHay(momento.antes), 0],
        [hecho.cambiaLaSuma, momento.antes.cabecera.lleva !== momento.despues.cabecera.lleva],
      ];
  }
}

test.prop([formas, operaciones])('lo que da por hecho cada frase es verdad', (forma, todas) => {
  let estado = montar(forma);
  // Los bloques de antes de empezar no se conocen uno a uno: se sabe hasta dónde llegaron.
  const usados: Usada[] = [{ desde: 0, hasta: estado.cabecera.techo }];
  for (const operacion of todas) {
    if (motivoParaNoHacer(estado, operacion) !== null) continue;
    const alEmpezar = estado;
    for (const paso of planear(estado, operacion).pasos) {
      const { hecho } = paso;
      const despues = aplicarPaso(estado, paso);
      const momento = { alEmpezar, antes: estado, despues, operacion, usados: [...usados] };
      for (const [dice, hay] of loQueAfirma(hecho, momento))
        expect(dice, `${JSON.stringify(operacion)}, ${JSON.stringify(hecho)}`).toEqual(hay);
      for (const { direccion, capacidad } of despues.cabecera.bloques)
        usados.push({ desde: direccion, hasta: direccion + capacidad * DATO });
      estado = despues;
    }
  }
});
