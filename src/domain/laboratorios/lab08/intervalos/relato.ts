/** Cómo se cuentan las operaciones de los intervalos y cada uno de sus pasos. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rango } from '../comun/numeros.ts';
import type { Relato } from '../comun/taller.ts';
import { conMayuscula, enumerar, loPedido } from '../comun/texto.ts';
import type { Hecho, Paso, Resultado, Tomada } from './hechos.ts';
import { CUANTO_COMO_MUCHO, cuantosHay, unoMasBajo } from './modelo.ts';
import type { Operacion, Tramo } from './modelo.ts';
import type { Motivo } from './planes.ts';

export const piezaDeCasilla = (casilla: number): IdPieza => `casillas/${casilla}`;
export const piezaDeNota = (casilla: number): IdPieza => `casillas/${casilla}/nota`;

type De<Tipo extends Hecho['tipo']> = Hecho & { readonly tipo: Tipo };

const la = (casilla: number): string => `la ${numeroEscrito(casilla)}`;
export const enBinario = (numero: number): string => numero.toString(2);

/** «13 y 14», «del 3 al 12». */
const delTramo = (tramo: Tramo): string =>
  cuantosHay(tramo) === 2
    ? `${loPedido(tramo.desde)} y ${loPedido(tramo.hasta)}`
    : `del ${loPedido(tramo.desde)} al ${loPedido(tramo.hasta)}`;

/** «el elemento 5», «los elementos 13 y 14», «los elementos del 3 al 12». */
export const losElementos = (tramo: Tramo): string =>
  cuantosHay(tramo) === 1 ? `el elemento ${loPedido(tramo.desde)}` : `los elementos ${delTramo(tramo)}`;

/** «Suma 5» o «Resta 5», según el signo de lo que se añade. */
const suma = (cuanto: number): string =>
  `${cuanto < 0 ? 'Resta' : 'Suma'} ${numeroEscrito(Math.abs(cuanto))}`;
const quedaEn = (lleva: number): string => `Lleva ${numeroEscrito(lleva)}.`;

function nombrar({ tipo, desde, hasta, cuanto }: Operacion): string {
  const tramo = { desde, hasta };
  if (tipo === 'preguntar') return `${desde === hasta ? 'leer' : 'sumar'} ${losElementos(tramo)}`;
  const que = `${cuanto < 0 ? 'restar' : 'añadir'} ${loPedido(Math.abs(cuanto))}`;
  if (desde === hasta) return `${que} al elemento ${loPedido(desde)}`;
  return `${que} a cada uno de ${losElementos(tramo)}`;
}

/** «la casilla 6», «las casillas 6 y 7», «las casillas de la 8 a la 15». */
function lasCasillas(desde: number, hasta: number): string {
  if (desde === hasta) return `la casilla ${desde}`;
  return hasta - desde === 1
    ? `las casillas ${desde} y ${hasta}`
    : `las casillas de la ${desde} a la ${hasta}`;
}

function rotular({ hecho }: Paso): string {
  switch (hecho.tipo) {
    case 'suma-seguidas':
      return `Suma ${lasCasillas(hecho.desde, hecho.hasta)}`;
    case 'cambia-seguidas':
      return `Cambia ${lasCasillas(hecho.desde, hecho.hasta)}`;
    case 'lee-prefijo':
      return `Lee la casilla ${hecho.casilla}`;
    case 'resta-prefijo':
      return `Resta la casilla ${hecho.casilla}`;
    case 'toma':
      return `${hecho.signo === 1 ? 'Suma' : 'Resta'} la casilla ${hecho.tomada.casilla}`;
    case 'cambia':
      return `Cambia la casilla ${hecho.casilla}`;
    case 'cambia-uno':
      return `Cambia las casillas del elemento ${hecho.elemento}`;
    case 'piso':
      return hecho.izquierda === hecho.derecha
        ? `Mira la casilla ${hecho.izquierda}`
        : `Mira los extremos, ${la(hecho.izquierda)} y ${la(hecho.derecha)}`;
    case 'baja':
    case 'reparte':
      return `Mira la nota de la casilla ${hecho.casilla}`;
    case 'toma-entera':
      return `Suma la casilla ${hecho.tomada.casilla}`;
    case 'apunta':
      return `Cambia la casilla ${hecho.casilla}`;
    case 'rehace':
      return `Vuelve a sumar en la casilla ${hecho.casilla}`;
  }
}

const casillasDelTramo = (desde: number, hasta: number): readonly IdPieza[] =>
  rango(desde, hasta + 1).map(piezaDeCasilla);

function contarSeguidas(hecho: De<'suma-seguidas' | 'cambia-seguidas'>): Narracion {
  const { desde, hasta } = hecho;
  const piezas = casillasDelTramo(desde, hasta);
  if (hecho.tipo === 'suma-seguidas') {
    const { suman, lleva, registros } = hecho;
    return {
      texto:
        desde === hasta
          ? `Lee la casilla ${desde}, que guarda ${numeroEscrito(suman)}. ${quedaEn(lleva)}`
          : `Lee ${lasCasillas(desde, hasta)}, que están seguidas en una línea. Suman ${numeroEscrito(suman)}. ${quedaEn(lleva)}`,
      piezas: [...piezas, ...registros],
    };
  }
  const [primera, ultima] = hecho.ganan;
  if (desde === hasta) return { texto: `${suma(primera)} a la casilla ${desde}.`, piezas };
  return {
    texto:
      primera === ultima
        ? `${suma(primera)} a cada una de ${lasCasillas(desde, hasta)}.`
        : hasta - desde === 1
          ? `${suma(primera)} a la casilla ${desde} y ${numeroEscrito(Math.abs(ultima))} a ${la(hasta)}: en cada una cuentan todos los cambios que quedan delante.`
          : `${suma(primera)} a la casilla ${desde}, ${numeroEscrito(Math.abs(ultima))} a ${la(hasta)}, y a las de en medio lo que les toca: en cada una cuentan todos los cambios que quedan delante.`,
    piezas,
  };
}

function contarPrefijo(hecho: De<'lee-prefijo' | 'resta-prefijo'>): Narracion {
  const { casilla, valor, registros } = hecho;
  const piezas = [piezaDeCasilla(casilla), ...registros];
  if (hecho.tipo === 'lee-prefijo')
    return {
      texto:
        casilla === 1
          ? `La casilla 1 guarda lo que vale el primero: ${numeroEscrito(valor)}.`
          : `La casilla ${casilla} ya tiene hecha la suma de los ${numeroEscrito(casilla)} primeros: ${numeroEscrito(valor)}.`,
      piezas,
    };
  const [sobra, resta] =
    casilla === 1
      ? [`Sobra el primero, que vale ${numeroEscrito(valor)}.`, 'Lo resta']
      : [`Sobran ${losQueVanDelante(casilla)}, que suman ${numeroEscrito(valor)}.`, 'Los resta'];
  return {
    texto:
      casilla === 0
        ? 'No sobra ninguno por delante. La casilla 0 guarda un cero para que la resta valga también en este caso.'
        : `${sobra} ${resta} y se queda en ${numeroEscrito(hecho.lleva)}.`,
    piezas,
  };
}

const losQueVanDelante = (cuantos: number): string =>
  cuantos === 1 ? 'el primero' : `los ${numeroEscrito(cuantos)} primeros`;

/** «guarda el elemento 5, que vale 3», «guarda la suma de los elementos del 1 al 8, que es 36». */
const guarda = (tramo: Tramo, valor: number): string =>
  cuantosHay(tramo) === 1
    ? `guarda ${losElementos(tramo)}, que vale ${numeroEscrito(valor)}`
    : `guarda la suma de ${losElementos(tramo)}, que es ${numeroEscrito(valor)}`;

function contarToma(hecho: De<'toma'>): Narracion {
  const { tomada, signo, lleva, siguiente, luegoResta, yaSumada, registros } = hecho;
  const { casilla, valor, cubre } = tomada;
  const hace = yaSumada
    ? `La casilla ${casilla} entró antes en la suma. Ahora se resta lo que guarda, ${numeroEscrito(valor)}.`
    : `La casilla ${casilla} ${guarda(cubre, valor)}. ${signo === 1 ? 'Lo suma.' : 'Lo resta.'}`;
  const quita = `${casilla} es ${enBinario(casilla)} en binario. Sin su uno más bajo queda ${siguiente === 0 ? 'cero' : numeroEscrito(siguiente)}`;
  const sigue =
    siguiente > 0
      ? `${quita}, y hasta ahí llegan los que faltan${signo === 1 ? '' : ' por restar'}.`
      : luegoResta > 0
        ? `${quita}, y ya están todos. Ahora sobra${luegoResta === 1 ? '' : 'n'} ${losQueVanDelante(luegoResta)}.`
        : `${quita}, y se acaba.`;
  return {
    texto: `${hace} ${quedaEn(lleva)} ${sigue}`,
    piezas: [piezaDeCasilla(casilla), ...registros],
  };
}

function contarCambio(hecho: De<'cambia'>): Narracion {
  const { en, casilla, cubre, valor, cuanto, siguiente, registros } = hecho;
  const queda = `${losElementos(cubre)} ${cuantosHay(cubre) === 1 ? 'vale' : 'suman'} ahora ${numeroEscrito(valor)}`;
  const hace = `${suma(cuanto)} a la casilla ${casilla}: ${queda}.`;
  const sigue =
    en === 'segmentos'
      ? siguiente === 0
        ? 'Encima no hay ninguna más.'
        : `La mitad de ${casilla}, sin decimales, es ${siguiente}: la casilla de encima.`
      : siguiente === 0
        ? 'La siguiente quedaría fuera del array.'
        : `${casilla} más su uno más bajo, que vale ${unoMasBajo(casilla)}, es ${siguiente}: la siguiente en la que cuenta este elemento.`;
  return {
    texto: `${hace} ${sigue}`,
    piezas: [piezaDeCasilla(casilla), ...registros.filter((uno) => uno === 'indice')],
  };
}

/** Por qué se suma la casilla de un extremo. */
const porElExtremo = (tomada: Tomada | null): readonly string[] =>
  tomada === null
    ? []
    : [
        `Suma ${la(tomada.casilla)}, que guarda ${numeroEscrito(tomada.valor)}, porque la de encima, ${la(tomada.casilla >> 1)}, se sale del tramo.`,
      ];

/** «la 5 y la 6», «de la 9 a la 14». */
const desdeHasta = (una: number, otra: number): string =>
  otra - una === 1 ? `${la(una)} y ${la(otra)}` : `de ${la(una)} a ${la(otra)}`;

function contarPiso(hecho: De<'piso'>): Narracion {
  const { izquierda, derecha, tomaIzquierda, tomaDerecha, lleva, siguen, registros } = hecho;
  const tomadas = [tomaIzquierda, tomaDerecha].flatMap((tomada) =>
    tomada === null ? [] : [piezaDeCasilla(tomada.casilla)],
  );
  const piezas = [...tomadas, ...registros];
  const sube =
    siguen === null
      ? izquierda === derecha
        ? 'Con esa ya está todo.'
        : 'Entre los dos extremos ya no queda nada.'
      : siguen[0] === siguen[1]
        ? `Encima queda ${la(siguen[0])}.`
        : `Encima quedan ${desdeHasta(siguen[0], siguen[1])}.`;
  if (izquierda === 1)
    return {
      texto: `La casilla 1 guarda la suma de todos, ${numeroEscrito(tomaIzquierda?.valor ?? 0)}. ${quedaEn(lleva)}`,
      piezas,
    };
  if (tomadas.length === 0)
    return {
      texto: `${conMayuscula(desdeHasta(izquierda, derecha))} van por parejas completas, y las de encima ya las tienen sumadas. ${sube}`,
      piezas,
    };
  const porQue = [...porElExtremo(tomaIzquierda), ...porElExtremo(tomaDerecha)];
  return { texto: [...porQue, quedaEn(lleva), sube].join(' '), piezas };
}

const porCuales = (sigue: readonly number[]): string =>
  sigue.length === 1 ? `por ${la(sigue[0] ?? 0)}` : `por ${enumerar(sigue.map(la))}`;

function contarApertura(hecho: De<'baja' | 'reparte'>): Narracion {
  const { casilla, cubre, sigue } = hecho;
  const noEntera = `La casilla ${casilla} cubre ${losElementos(cubre)}, y la operación no es para todos.`;
  if (hecho.tipo === 'baja')
    return {
      texto: `${noEntera} No tiene ninguna nota pendiente. Baja ${porCuales(sigue)}.`,
      piezas: [piezaDeNota(casilla)],
    };
  const { nota, ganan, sueltas } = hecho;
  const [una, otra] = [2 * casilla, 2 * casilla + 1];
  const reparte = sueltas
    ? 'Se la pasa a los dos y la borra.'
    : `${suma(ganan)} a ${la(una)} y a ${la(otra)}, les deja la nota a ellas y borra la suya.`;
  return {
    texto: `${noEntera} Antes de bajar hay que repartir su nota: ${suma(nota).toLowerCase()} a cada elemento. ${reparte} Baja ${porCuales(sigue)}.`,
    piezas: [
      piezaDeNota(casilla),
      ...[una, otra].flatMap((debajo) => [piezaDeCasilla(debajo), ...(sueltas ? [] : [piezaDeNota(debajo)])]),
    ],
  };
}

function contarApunte({ casilla, cubre, cuanto, gana, nota }: De<'apunta'>): Narracion {
  if (nota === null)
    return {
      texto: `${suma(cuanto)} a la casilla ${casilla}, que es el elemento ${cubre.desde}.`,
      piezas: [piezaDeCasilla(casilla)],
    };
  const cuantos = cuantosHay(cubre);
  const deja =
    nota === 0
      ? 'Con la nota que ya tenía se queda en nada: no hay que decirles nada a las de abajo.'
      : nota === cuanto
        ? 'Las de abajo no lo saben: les deja una nota y no baja.'
        : 'Lo junta con la nota que ya tenía y no baja.';
  return {
    texto: `La casilla ${casilla} cubre ${losElementos(cubre)}, y la operación es para todos. ${suma(gana)} de una vez, ${numeroEscrito(cuantos)} veces ${numeroEscrito(Math.abs(cuanto))}. ${deja}`,
    piezas: [piezaDeCasilla(casilla), piezaDeNota(casilla)],
  };
}

function contar({ hecho }: Paso): Narracion {
  switch (hecho.tipo) {
    case 'suma-seguidas':
    case 'cambia-seguidas':
      return contarSeguidas(hecho);
    case 'lee-prefijo':
    case 'resta-prefijo':
      return contarPrefijo(hecho);
    case 'toma':
      return contarToma(hecho);
    case 'cambia':
      return contarCambio(hecho);
    case 'cambia-uno': {
      const { elemento, casillas, cuanto } = hecho;
      return {
        texto: `${suma(cuanto)} ${casillas.length === 1 ? 'a la casilla en la que' : `a las ${numeroEscrito(casillas.length)} casillas en las que`} cuenta el elemento ${elemento}: ${enumerar(casillas.map(la))}.`,
        piezas: casillas.map(piezaDeCasilla),
      };
    }
    case 'piso':
      return contarPiso(hecho);
    case 'baja':
    case 'reparte':
      return contarApertura(hecho);
    case 'toma-entera': {
      const { tomada, lleva, registros } = hecho;
      return {
        texto: `La casilla ${tomada.casilla} ${guarda(tomada.cubre, tomada.valor)}. Entra entera. ${quedaEn(lleva)}`,
        piezas: [piezaDeCasilla(tomada.casilla), ...registros],
      };
    }
    case 'apunta':
      return contarApunte(hecho);
    case 'rehace': {
      const { casilla, valor } = hecho;
      return {
        texto: `De vuelta en la casilla ${casilla}, suma otra vez las dos de debajo: ${numeroEscrito(valor)}.`,
        piezas: [piezaDeCasilla(casilla)],
      };
    }
  }
}

function resolver({ desde, hasta, cuanto }: Operacion, resultado: Resultado): string {
  const uno = desde === hasta;
  const cuales = conMayuscula(losElementos({ desde, hasta }));
  if (resultado.tipo === 'suma')
    return `${cuales} ${uno ? 'vale' : 'suman'} ${numeroEscrito(resultado.valor)}.`;
  return `${cuales} ${uno ? 'vale' : 'valen'} ahora ${numeroEscrito(Math.abs(cuanto))} ${cuanto < 0 ? 'menos' : 'más'}${uno ? '' : ' cada uno'}.`;
}

export function explicarMotivo(motivo: Motivo, elementos: number): string {
  switch (motivo) {
    case 'no-existe':
      return `Los elementos van del 1 al ${numeroEscrito(elementos)}.`;
    case 'al-reves':
      return 'El primero tiene que ir delante del último.';
    case 'nada-que-anadir':
      return 'Añadir 0 no cambia nada.';
    case 'cuanto-raro':
      return `Se puede añadir o restar un número entero, hasta ${numeroEscrito(CUANTO_COMO_MUCHO)}.`;
  }
}

export const relato: Relato<Operacion, Paso, Resultado> = { nombrar, rotular, contar, resolver };
