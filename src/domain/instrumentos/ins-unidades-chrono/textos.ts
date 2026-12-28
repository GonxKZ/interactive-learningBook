/** Cómo se escribe cada línea y lo que se lee al probarla. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Configuracion, Manera, Suceso, Unidad } from './estado.ts';
import { aLaMitad, enLaRegla, MILISEGUNDOS, sePasaSola } from './reglas.ts';

const conCuatroCifras = escritor({ maximumSignificantDigits: 4 });
/** Los enteros, con todas sus cifras. Los demás, con cuatro. */
export const escribirNumero = (numero: number): string =>
  Number.isInteger(numero) ? numeroEscrito(numero) : conCuatroCifras(numero);

export const idDeManera = (manera: Manera): IdPieza => `linea-${manera}`;

export const TIPO: Readonly<Record<Unidad, string>> = {
  ms: 'milliseconds',
  s: 'seconds',
  min: 'minutes',
  h: 'hours',
};

const CON_DECIMALES: Readonly<Record<Unidad, string>> = {
  ms: 'duration<double, milli>',
  s: 'duration<double>',
  min: 'duration<double, ratio<60>>',
  h: 'duration<double, ratio<3600>>',
};

export function codigoDe(manera: Manera, { a }: Pick<Configuracion, 'a'>): string {
  switch (manera) {
    case 'sola':
      return `${TIPO[a]} x = t;`;
    case 'decimales':
      return `${CON_DECIMALES[a]} x = t;`;
    case 'cast':
      return `duration_cast<${TIPO[a]}>(t)`;
    case 'floor':
    case 'round':
    case 'ceil':
      return `${manera}<${TIPO[a]}>(t)`;
  }
}

/** El tiempo de partida, como se declara. */
export const declaracion = ({ cuenta, de }: Configuracion): string => `${TIPO[de]} t = ${cuenta}${de};`;

const NOMBRE: Readonly<Record<Unidad, readonly [string, string, string]>> = {
  ms: ['un milisegundo', 'milisegundo', 'milisegundos'],
  s: ['un segundo', 'segundo', 'segundos'],
  min: ['un minuto', 'minuto', 'minutos'],
  h: ['una hora', 'hora', 'horas'],
};
export const enPlural = (unidad: Unidad): string => NOMBRE[unidad][2];

/** «1 segundo», «−1,5 segundos». */
export const conUnidad = (cuenta: number, unidad: Unidad): string =>
  `${escribirNumero(cuenta)} ${NOMBRE[unidad][Math.abs(cuenta) === 1 ? 1 : 2]}`;

const enMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

function porQueSePasa({ de, a }: Configuracion): string {
  if (de === a) return 'Compila, porque es la misma unidad.';
  if (!sePasaSola({ de, a })) {
    return `No compila. ${enMayuscula(NOMBRE[de][0])} no es un número entero de ${NOMBRE[a][2]}, y el compilador no mira cuántos hay.`;
  }
  return `Compila. ${enMayuscula(NOMBRE[de][0])} son ${escribirNumero(MILISEGUNDOS[de] / MILISEGUNDOS[a])} ${NOMBRE[a][2]} justos, y no se puede perder nada.`;
}

const HACIA: Readonly<Record<Exclude<Manera, 'sola' | 'decimales'>, string>> = {
  cast: 'Corta hacia el cero',
  floor: 'Va a la raya de abajo',
  round: 'Va a la raya más cercana',
  ceil: 'Va a la raya de arriba',
};

function comoSale(manera: Exclude<Manera, 'sola'>, tiempo: Configuracion): string {
  if (manera === 'decimales') return 'Compila siempre, porque la cuenta es un `double`';
  if (enLaRegla(tiempo).resto === 0) return 'Cae justo en una raya';
  if (manera === 'round' && aLaMitad(tiempo)) return 'Está a la mitad, y elige la raya par';
  return HACIA[manera];
}

function contar({ manera, tiempo, sale }: Extract<Suceso, { tipo: 'probada' }>): string {
  const codigo = `\`${codigoDe(manera, tiempo)}\``;
  if (manera === 'sola') {
    return `${codigo} ${porQueSePasa(tiempo)}${sale === null ? '' : ` Da ${conUnidad(sale, tiempo.a)}.`}`;
  }
  return `${codigo} ${comoSale(manera, tiempo)}, y da ${conUnidad(sale ?? 0, tiempo.a)}.`;
}

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'acabado') return { texto: 'Ya se han probado las seis.' };
  return { texto: contar(suceso), categoria: 'norma', piezas: [idDeManera(suceso.manera)] };
}
