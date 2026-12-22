/** Lo que se puede señalar: el analizador, las doce funciones con sus líneas y la cuenta de los errores. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { caminoQueLeHaceAvisar, POLITICAS } from './analizador.ts';
import { BATERIA } from './bateria.ts';
import type { Funcion } from './funcion.ts';
import { escribirFuncion } from './funcion.ts';
import type { Estado, Juicio } from './motor.ts';
import { contarJuicio, recibe } from './texto.ts';

export const idDeFuncion = (id: string): string => `funcion-${id}`;

export type Clase = 'acierto' | 'falso-positivo' | 'falso-negativo';
export const claseDe = ({ avisa, falla }: Juicio): Clase =>
  avisa === falla ? 'acierto' : avisa ? 'falso-positivo' : 'falso-negativo';
export const cuantos = (juicios: readonly Juicio[], clase: Clase): number =>
  juicios.filter((juicio) => claseDe(juicio) === clase).length;

const suelta = (
  pieza: Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'> & Partial<PiezaViva>,
): PiezaViva => ({ padre: null, partes: [], relaciones: [], ...pieza });

const GARANTIAS = {
  'ningun-falso-negativo':
    'Aproxima por exceso, así que no tendrá falsos negativos con ninguna función como estas, de una sola variable y sin bucles.',
  'ningun-falso-positivo':
    'Aproxima por defecto, así que no tendrá falsos positivos con ninguna función como estas, de una sola variable y sin bucles.',
  nada: 'Puede equivocarse hacia los dos lados.',
} as const;

function examinarAnalizador({ politica }: Estado): PiezaViva {
  const { nombre, explicacion, garantiza } = POLITICAS[politica];
  return suelta({
    id: 'analizador',
    nombre: 'El analizador',
    valor: nombre,
    explicacion: `${explicacion} ${GARANTIAS[garantiza]}`,
    termino: 'analisis-estatico',
    relaciones: [
      { tipo: 'describe', hacia: 'funciones', explicacion: 'De cada una dice si avisa o si calla.' },
    ],
  });
}

function examinarFunciones({ juicios }: Estado): PiezaViva {
  return suelta({
    id: 'funciones',
    nombre: 'Las doce funciones',
    valor: `${juicios.length} de ${BATERIA.length} miradas`,
    explicacion:
      'Seis usan su variable sin valor con alguna entrada y seis con ninguna. Se sabe porque se han ejecutado con todas las que admiten.',
    partes: BATERIA.map(({ id }) => idDeFuncion(id)),
  });
}

function examinarFuncion({ politica, juicios }: Estado, funcion: Funcion): PiezaViva {
  const juicio = juicios.find(({ id }) => id === funcion.id);
  const id = idDeFuncion(funcion.id);
  return suelta({
    id,
    padre: 'funciones',
    nombre: `La función \`${funcion.nombre}\``,
    valor:
      juicio === undefined
        ? 'sin mirar'
        : `${juicio.avisa ? 'avisa' : 'calla'}, y ${juicio.falla ? 'falla' : 'está bien'}`,
    explicacion:
      juicio === undefined
        ? `${recibe(funcion.entradas)} La variable que puede quedarse sin valor es \`${funcion.variable}\`.`
        : contarJuicio(funcion, juicio, caminoQueLeHaceAvisar(politica, funcion)),
    partes: escribirFuncion(funcion)
      .split('\n')
      .map((_, lugar) => `${id}/linea-${lugar + 1}`),
  });
}

/** Qué hace una línea, por su forma. */
function queHace(codigo: string, { variable, nombre }: Funcion): string {
  const texto = codigo.trim();
  if (texto.startsWith(`int ${nombre}(`))
    return 'Aquí empieza la función, con lo que recibe entre paréntesis.';
  if (texto === `int ${variable};`) return `Reserva sitio para \`${variable}\` y no escribe nada en él.`;
  if (texto === `return ${variable};`) {
    return `Usa \`${variable}\`. Si por este camino no se le ha dado valor, aquí está el fallo.`;
  }
  if (texto.startsWith('return ')) return `Devuelve un número sin tocar \`${variable}\`.`;
  if (texto.startsWith(`${variable} = `)) return `Le da valor a \`${variable}\`. Desde aquí se puede usar.`;
  if (texto.endsWith(`(&${variable});`)) {
    return `Le dice a otra función dónde está \`${variable}\`. Si esa función escribe algo o no, aquí no se ve.`;
  }
  if (texto.startsWith('if (')) return 'Aquí el camino se divide en dos.';
  return texto === '} else {'
    ? 'Por aquí se va cuando la condición no se cumple.'
    : 'Cierra lo que se abrió antes.';
}

function examinarLinea(funcion: Funcion, numero: number): PiezaViva | null {
  const codigo = escribirFuncion(funcion).split('\n')[numero - 1];
  if (codigo === undefined) return null;
  const padre = idDeFuncion(funcion.id);
  return suelta({
    id: `${padre}/linea-${numero}`,
    padre,
    nombre: `Línea ${numero} de \`${funcion.nombre}\``,
    valor: `\`${codigo}\``,
    explicacion: queHace(codigo, funcion),
  });
}

function examinarCuenta({ juicios }: Estado): PiezaViva {
  const [positivos, negativos] = [cuantos(juicios, 'falso-positivo'), cuantos(juicios, 'falso-negativo')];
  const errores = (numero: number, clase: string): string =>
    numero === 1 ? `1 falso ${clase}` : `${numero} falsos ${clase}s`;
  return suelta({
    id: 'cuenta',
    nombre: 'Los errores',
    valor: `${errores(positivos, 'positivo')} y ${errores(negativos, 'negativo')}`,
    explicacion: 'Un falso positivo es un aviso sin fallo. Un falso negativo es un fallo sin aviso.',
    termino: 'falso-positivo',
    relaciones: [{ tipo: 'describe', hacia: 'analizador', explicacion: 'Dice hacia qué lado se equivoca.' }],
  });
}

/** Cómo está una pieza, o `null` si no existe. */
export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'analizador') return examinarAnalizador(estado);
  if (id === 'funciones') return examinarFunciones(estado);
  if (id === 'cuenta') return examinarCuenta(estado);
  const [entera, linea] = id.split('/');
  const funcion = BATERIA.find((una) => idDeFuncion(una.id) === entera);
  if (funcion === undefined) return null;
  if (linea === undefined) return examinarFuncion(estado, funcion);
  const numero = /^linea-([1-9]\d*)$/u.exec(linea)?.[1];
  return numero === undefined ? null : examinarLinea(funcion, Number(numero));
}
