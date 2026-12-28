/** Todo lo que se puede señalar: las líneas del programa, las variables que hay ahora y los valores. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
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
const deFuera = (valores: readonly Localizado[]): readonly Localizado[] =>
  valores.filter(({ situacion, id }) => situacion.clase !== 'dentro' && dondeVa(valores, id) === null);
/** Un valor destruido que estaba dentro de otro se enseña dentro de él. */
function dondeVa(valores: readonly Localizado[], id: number): number | null {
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
  'valores',
];
export const idsDeTodo = (estado: Estado): readonly IdPieza[] => [
  ...idsDe(estado),
  ...lineasEscritas(estado).map(idDeLinea),
  ...valoresDe(estado).map(({ id }) => `valor-${id}`),
];

function examinarLinea(estado: Estado, linea: number): PiezaViva {
  const texto = estado.codigo.split('\n')[linea - 1]?.trim() ?? '';
  const { pasos } = estado.ejecucion;
  const pasado = pasos.slice(0, estado.dados).findLast((uno) => uno.linea === linea);
  const fallo = estado.fallos.find((uno) => uno.linea === linea);
  const actual = pasoActual(estado)?.linea === linea;
  // Lo que no compila solo se cuenta cuando se ha llegado al final: antes está por descubrir.
  const seSabe = fallo !== undefined && estado.dados > pasos.length;
  return {
    ...SUELTA,
    id: idDeLinea(linea),
    padre: 'programa',
    nombre: `Línea ${linea}`,
    valor: `${texto}${seSabe ? ', y no compila' : actual ? ', la que se acaba de ejecutar' : ''}`,
    explicacion: seSabe
      ? fallo.porque
      : pasado === undefined
        ? 'Todavía no se ha llegado aquí.'
        : pasado.hechos.map(decirElHecho).join(' '),
  };
}

function examinarVariable({ id, nombre, linea, tiene, estrenada }: Variable): PiezaViva {
  const conDueno = tiene !== null && tiene.id !== null;
  return {
    ...SUELTA,
    id,
    nombre: nombre === '' ? 'Un valor sin nombre' : `La variable \`${nombre}\``,
    valor: tiene === null ? (estrenada ? 'vacía' : 'sin ningún valor todavía') : `\`${tiene.dice}\``,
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
    relaciones: conDueno
      ? idDeValor(tiene).map((hacia) => ({
          tipo: 'posee' as const,
          hacia,
          explicacion: 'Es suyo, y de nadie más. Quien lo tenga al final lo destruye.',
        }))
      : [],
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
  const { id, visto } = localizado;
  const padre = dondeVa(valores, id);
  return {
    ...SUELTA,
    id: `valor-${id}`,
    padre: padre === null ? 'valores' : `valor-${padre}`,
    nombre: `\`${visto.dice}\``,
    ...dondeEsta(localizado),
    partes: valores.filter((uno) => dondeVa(valores, uno.id) === id).map((uno) => `valor-${uno.id}`),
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
  if (id === 'valores') {
    const vivos = valores.filter(({ situacion }) => situacion.clase !== 'destruido').length;
    return {
      ...SUELTA,
      id,
      nombre: 'Los valores',
      valor: `${vivos === 1 ? 'uno vivo' : `${vivos} vivos`} de ${valores.length}`,
      explicacion:
        'Los que hay que destruir alguna vez, por el orden en que han salido. Los números y las referencias no están, porque de ellos no hay que devolver nada.',
      partes: deFuera(valores).map((uno) => `valor-${uno.id}`),
    };
  }
  const suyo = valores.find((uno) => `valor-${uno.id}` === id);
  return suyo === undefined ? null : examinarValor(valores, suyo);
}
