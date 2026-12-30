/** Cuándo nace y cuándo muere el faro, según a qué se ligue lo que da `encender()`. */
import type { Configuracion, Estado, Forma, Momento } from './estado.ts';

/** La línea en la que nace. Lo que se declara en ella se llama siempre `f`. */
export const CODIGO: Readonly<Record<Forma, string>> = {
  suelto: 'encender();',
  directa: 'Faro const& f = encender();',
  campo: 'int const& f = encender().luz;',
  funcion: 'Faro const& f = la_misma(encender());',
  llaves: 'Caseta f{encender()};',
  parentesis: 'Caseta f(encender());',
  new: 'auto* f = new Caseta{encender()};',
  valor: 'Faro f = encender();',
  bucle: 'for (int f : encender().luces())',
};

/** Suelto no se declara nada, y no hay nada que ligar ni por donde mirar. */
export const momentosDe = ({ forma }: Pick<Configuracion, 'forma'>): readonly Momento[] =>
  forma === 'suelto' ? ['nacer', 'acabar', 'cerrar'] : ['nacer', 'ligar', 'acabar', 'mirar', 'cerrar'];

/**
 * Se alarga si el compilador ve el temporal en la propia línea, entero o una parte. A través de una función, de unos
 * paréntesis o de un `new` no, y en la cabecera de un bucle, solo desde C++23. Con `valor` no hay temporal, `f` es el faro.
 */
export function duraLoQueF({ forma, edicion }: Configuracion): boolean {
  switch (forma) {
    case 'directa':
    case 'campo':
    case 'llaves':
    case 'valor':
      return true;
    case 'bucle':
      return edicion === 'cpp23';
    case 'suelto':
    case 'funcion':
    case 'parentesis':
    case 'new':
      return false;
  }
}

/** Los dos momentos, contados desde cero. */
export function vidaDelFaro(configuracion: Configuracion): { readonly nace: number; readonly muere: number } {
  const momentos = momentosDe(configuracion);
  return {
    nace: momentos.indexOf('nacer'),
    muere: momentos.indexOf(duraLoQueF(configuracion) ? 'cerrar' : 'acabar'),
  };
}

/** ¿Se queda `f` ligada a un faro que ya no está? */
export const cuelga = (configuracion: Configuracion): boolean =>
  configuracion.forma !== 'suelto' && !duraLoQueF(configuracion);

export const encendido = (estado: Estado): boolean => {
  const { nace, muere } = vidaDelFaro(estado);
  return estado.pasados > nace && estado.pasados <= muere;
};

export const apagado = (estado: Estado): boolean => estado.pasados > vidaDelFaro(estado).muere;

/** Con `Faro f = encender();` no hay nada que ligar. El faro se construye ya en `f`. */
export const esElFaro = ({ forma }: Pick<Configuracion, 'forma'>): boolean => forma === 'valor';

/** El momento en el que empieza a haber algo por donde mirar. */
export const naceF = (configuracion: Pick<Configuracion, 'forma'>): number =>
  momentosDe(configuracion).indexOf(esElFaro(configuracion) ? 'nacer' : 'ligar');

export type ComoEstaF = 'no-hay' | 'por-hacer' | 'es-el-faro' | 'ligada' | 'colgando' | 'acabada';

/** Si hay algo por donde mirar, y si lo que tiene al otro lado sigue ahí. */
export function comoEstaF(estado: Estado): ComoEstaF {
  if (estado.forma === 'suelto') return 'no-hay';
  if (estado.pasados <= naceF(estado)) return 'por-hacer';
  if (estado.pasados === momentosDe(estado).length) return 'acabada';
  if (esElFaro(estado)) return 'es-el-faro';
  return apagado(estado) ? 'colgando' : 'ligada';
}

export const ultimoMomento = (estado: Estado): Momento | null =>
  momentosDe(estado)[estado.pasados - 1] ?? null;
