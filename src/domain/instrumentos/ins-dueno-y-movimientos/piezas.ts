/** Todo lo que se puede señalar: las líneas del programa, las variables que hay ahora y los valores. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';
import { raizDe } from './carriles.ts';
import type { Variable, Visto } from './ejecutar.ts';
import { pasoActual } from './estado.ts';
import type { Estado } from './estado.ts';
import { decirElHecho } from './textos.ts';
import { localizar } from './valores.ts';
import type { Localizado } from './valores.ts';

const SUELTA = { padre: null, partes: [], relaciones: [] } as const;

export const idDeLinea = (linea: number): IdPieza => `linea/${linea}`;
export const idDeValor = ({ id }: Visto): readonly IdPieza[] => (id === null ? [] : [`valor-${id}`]);
export const valoresDe = ({ ejecucion, dados }: Estado): readonly Localizado[] =>
  localizar(ejecucion.pasos.slice(0, dados));
/** Las variables que existen ahora, en todas las funciones que hay en marcha. */
export const variablesDe = (estado: Estado): readonly Variable[] =>
  (estado.ejecucion.pasos[Math.min(estado.dados, estado.ejecucion.pasos.length) - 1]?.llamadas ?? []).flatMap(
    ({ variables }) => variables,
  );
/** La variable que se llama así en la función por la que se va. */
export function laVariable(estado: Estado, nombre: string | null): IdPieza | null {
  if (nombre === null) return null;
  const aqui = pasoActual(estado)?.llamadas.at(-1);
  return aqui?.variables.findLast((una) => una.nombre === raizDe(nombre))?.id ?? null;
}

const lineasEscritas = ({ codigo }: Estado): readonly number[] =>
  codigo.split('\n').flatMap((linea, cual) => (linea.trim() === '' ? [] : [cual + 1]));
/** Los destruidos, por su orden. Los que estaban dentro de otro van con él. */
export const destruidosDe = (valores: readonly Localizado[]): readonly Localizado[] =>
  valores
    .flatMap((uno) =>
      uno.situacion.clase === 'destruido' && dentroDe(valores, uno.id) === null
        ? [{ uno, orden: uno.situacion.orden }]
        : [],
    )
    .toSorted((este, otro) => este.orden - otro.orden)
    .map(({ uno }) => uno);
/** Los que han salido de una función y todavía no son de nadie. */
export const enCaminoDe = (valores: readonly Localizado[]): readonly Localizado[] =>
  valores.filter(({ situacion }) => situacion.clase === 'en-camino');
/** El valor que lo tiene dentro. A un destruido lo sigue teniendo el que se destruyó con él. */
function dentroDe(valores: readonly Localizado[], id: number): number | null {
  const suyo = valores.find((uno) => uno.id === id);
  if (suyo === undefined) return null;
  if (suyo.situacion.clase === 'dentro') return suyo.situacion.de;
  if (suyo.situacion.clase !== 'destruido') return null;
  const { orden } = suyo.situacion;
  return (
    valores.find(
      ({ visto, situacion }) =>
        situacion.clase === 'destruido' &&
        situacion.orden === orden &&
        visto.dentro.some((otro) => otro.id === id),
    )?.id ?? null
  );
}

export const idsDe = (estado: Estado): readonly IdPieza[] => [
  'programa',
  ...variablesDe(estado).map(({ id }) => id),
  ...enCaminoDe(valoresDe(estado)).map(({ id }) => `valor-${id}`),
  'destruidos',
];

export const idsDeTodo = (estado: Estado): readonly IdPieza[] => [
  ...new Set([
    ...idsDe(estado),
    ...lineasEscritas(estado).map(idDeLinea),
    ...valoresDe(estado).map(({ id }) => `valor-${id}`),
  ]),
];

/** Lo que se dice de una línea que no ha cambiado nada, o a la que no se ha llegado. */
function decirSinCambio(
  { funciones, noSeLee, ejecucion, dados }: Estado,
  linea: number,
  texto: string,
): string {
  if (noSeLee !== null) return 'El programa no se entiende, y así no se ejecuta ninguna línea.';
  if (funciones.every((una) => linea < una.linea || linea > una.cuerpo.cierra))
    return 'Dice cómo es una estructura. Aquí no se ejecuta nada.';
  const acabado = dados >= ejecucion.pasos.length;
  const pisada = ejecucion.pisadas.find((una) => una.linea === linea);
  if (pisada === undefined && acabado) return 'No se ha pasado por aquí.';
  if (pisada === undefined || (pisada.antes >= dados && !acabado)) return 'Todavía no se ha llegado aquí.';
  if (texto === 'break;') return 'Por aquí se sale del bucle.';
  if (texto === 'continue;') return 'Por aquí se vuelve al principio del bucle.';
  return 'Al pasar por aquí no cambia nada.';
}

function examinarLinea(estado: Estado, linea: number): PiezaViva {
  const texto = estado.codigo.split('\n')[linea - 1]?.trim() ?? '';
  const { pasos } = estado.ejecucion;
  // La última vez que se ha pasado por ella, que pueden ser varios pasos: en una llave, uno por cada destruido.
  const dados = pasos.slice(0, estado.dados);
  const ultimo = dados.findLastIndex((uno) => uno.linea === linea);
  const primero = dados.findLastIndex((uno, cual) => cual < ultimo && uno.linea !== linea) + 1;
  const pasado = dados.slice(primero, ultimo + 1);
  const fallo = estado.fallos.find((uno) => uno.linea === linea);
  const actual = pasoActual(estado)?.linea === linea;
  // Lo que no compila solo se cuenta cuando se ha llegado al final: antes está por descubrir.
  const seSabe = fallo !== undefined && estado.dados > pasos.length;
  return {
    ...SUELTA,
    id: idDeLinea(linea),
    padre: 'programa',
    nombre: `Línea ${linea}`,
    valor: `${citarCodigo(texto)}${seSabe ? ', y no compila' : actual ? ', la que se acaba de ejecutar' : ''}`,
    explicacion: seSabe
      ? fallo.porque
      : pasado.length === 0
        ? decirSinCambio(estado, linea, texto)
        : pasado
            .flatMap(({ hechos }) => hechos)
            .map(decirElHecho)
            .join(' '),
  };
}

function examinarVariable({ id, nombre, vez, linea, tiene, estrenada }: Variable): PiezaViva {
  const conDueno = tiene !== null && tiene.id !== null;
  const cual = nombre === '' ? 'valor sin nombre' : `variable \`${nombre}\``;
  const articulo = nombre === '' ? (vez === 1 ? 'Un' : `El ${vez}.º`) : vez === 1 ? 'La' : `La ${vez}.ª`;
  return {
    ...SUELTA,
    id,
    nombre: `${articulo} ${cual}`,
    valor: tiene === null ? (estrenada ? 'vacía' : 'sin ningún valor todavía') : citarCodigo(tiene.dice),
    explicacion:
      tiene === null
        ? estrenada
          ? 'Su valor ha pasado a otro sitio. Cuando se cierre su bloque no habrá nada que destruir aquí, y mientras esté vacía no se puede leer.'
          : `Se declara en la línea ${linea} y no tiene nada dentro. Para poder leerla hay que darle antes un valor.`
        : conDueno
          ? 'Es la dueña. Si nadie se lleva el valor ni le da otro, se destruirá cuando se cierre el bloque en el que se ha declarado.'
          : tiene.dice.startsWith('&')
            ? 'Solo sabe dónde está el valor. No es suyo, y no lo destruye.'
            : 'Un valor así se copia al asignarlo o al entregarlo, y no hay que hacer nada cuando deja de existir.',
    partes: conDueno ? idDeValor(tiene) : [],
  };
}

function dondeEsta({ situacion }: Localizado): { readonly valor: string; readonly explicacion: string } {
  switch (situacion.clase) {
    case 'de': {
      const { nombre } = situacion.variable;
      return {
        valor: nombre === '' ? 'vivo, y sin nombre' : `es de \`${nombre}\``,
        explicacion:
          'Está vivo. Puede cambiar de dueña tantas veces como haga falta, y siempre tiene una sola.',
      };
    }
    case 'dentro':
      return {
        valor: 'dentro de otro',
        explicacion: 'Es de quien lo tiene dentro, y se destruirá con él si nadie lo saca antes.',
      };
    case 'en-camino':
      return {
        valor: 'va a cambiar de dueña',
        explicacion:
          'Ha salido de una función. Será de quien lo reciba, y si no lo recibe nadie se destruye.',
      };
    case 'destruido':
      return {
        valor: `destruido el ${situacion.orden}.º, en la línea ${situacion.linea}`,
        explicacion: `Ya no existe, y su memoria se ha devuelto.${situacion.de === null ? '' : ` La última que lo tuvo fue \`${raizDe(situacion.de)}\`.`}`,
      };
  }
}

function examinarValor(valores: readonly Localizado[], localizado: Localizado): PiezaViva {
  const { id, visto, situacion } = localizado;
  const otro = dentroDe(valores, id);
  return {
    ...SUELTA,
    id: `valor-${id}`,
    // Quien lo contiene es su dueña, así que al moverse cambia de padre.
    padre:
      otro !== null
        ? `valor-${otro}`
        : situacion.clase === 'de'
          ? situacion.variable.id
          : situacion.clase === 'destruido'
            ? 'destruidos'
            : null,
    nombre: citarCodigo(visto.dice),
    ...dondeEsta(localizado),
    partes: valores.filter((uno) => dentroDe(valores, uno.id) === id).map((uno) => `valor-${uno.id}`),
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'programa') {
    const lineas = lineasEscritas(estado);
    return {
      ...SUELTA,
      id,
      nombre: 'El programa',
      valor: `${lineas.length} líneas`,
      explicacion:
        'Al tocar una línea se la puede mover, quitar o poner otra debajo, y el programa se ejecuta otra vez entero.',
      partes: lineas.map(idDeLinea),
    };
  }
  const linea = lineasEscritas(estado).find((una) => idDeLinea(una) === id);
  if (linea !== undefined) return examinarLinea(estado, linea);
  const variable = variablesDe(estado).find((una) => una.id === id);
  if (variable !== undefined) return examinarVariable(variable);
  const valores = valoresDe(estado);
  if (id === 'destruidos') {
    const suyos = destruidosDe(valores);
    return {
      ...SUELTA,
      id,
      nombre: 'Los destruidos',
      valor:
        suyos.length === 0 ? 'ninguno todavía' : suyos.map(({ visto }) => citarCodigo(visto.dice)).join(', '),
      explicacion:
        'Por el orden en que se han destruido. Los números y las referencias no salen, porque de ellos no hay que devolver nada.',
      partes: suyos.map((uno) => `valor-${uno.id}`),
    };
  }
  const suyo = valores.find((uno) => `valor-${uno.id}` === id);
  return suyo === undefined ? null : examinarValor(valores, suyo);
}
