/** Lo que se puede señalar: las líneas, las bandas de los préstamos, las variables y los fallos. */
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { codigo, contar, juntar } from '../comun/lenguaje.ts';
import { alcance, comoSeDice, explicarFallo, nombreDeError, queEsLaBanda } from './explicar.ts';
import type { Analisis, Banda, Estado, Fallo, Variable } from './tipos.ts';

export const lineasDe = ({ codigo: escrito }: Pick<Estado, 'codigo'>): readonly string[] =>
  escrito.split('\n');

/** Solo se enseña lo que ya se ha leído: si no, el final se vería desde el principio. */
const bandasVistas = ({ analisis, leidas }: Estado): readonly Banda[] =>
  analisis.bandas.filter(({ desde }) => desde <= leidas);
const fallosVistos = ({ analisis, leidas }: Estado): readonly Fallo[] =>
  analisis.fallos.filter(({ seVe }) => seVe <= leidas);
/** Las que han nacido y no han llegado a su llave. Al acabar de leer se quedan todas, para poder mirarlas. */
const variablesVivas = (estado: Estado): readonly Variable[] => {
  const todo = estado.leidas >= lineasDe(estado).length;
  return estado.analisis.variables.filter(
    ({ desde, hasta }) => desde <= estado.leidas && (todo || hasta > estado.leidas),
  );
};
const enVigor = ({ hasta }: Banda, leidas: number): boolean => hasta > leidas;

/** Un nombre que no repita ninguna otra: si hay varios iguales, se dice de qué línea es cada uno. */
function nombreDeVariable({ variables }: Analisis, { id, nombre, desde }: Variable): string {
  const iguales = variables.filter((otra) => otra.nombre === nombre);
  if (iguales.length === 1) return codigo(nombre);
  const enSuLinea = iguales.filter((otra) => otra.desde === desde);
  const orden = enSuLinea.length > 1 ? `, número ${enSuLinea.findIndex((otra) => otra.id === id) + 1}` : '';
  return `${codigo(nombre)} de la línea ${desde}${orden}`;
}
function nombreDeBanda({ bandas }: Analisis, { id, sitio, desde }: Banda): string {
  const iguales = bandas.filter((otra) => otra.sitio === sitio && otra.desde === desde);
  const orden = iguales.length > 1 ? `, número ${iguales.findIndex((otra) => otra.id === id) + 1}` : '';
  return `Préstamo de ${comoSeDice(sitio)} en la línea ${desde}${orden}`;
}

export const piezas = (): readonly string[] => ['programa', 'prestamos', 'variables', 'veredicto'];

const LINEA = /^linea-([1-9]\d*)$/u;

function examinarLinea(estado: Estado, id: string, numero: number): PiezaViva | null {
  const texto = lineasDe(estado)[numero - 1];
  if (texto === undefined) return null;
  const { saltos } = estado.analisis;
  const relaciones = saltos
    .filter(({ de }) => de === numero)
    .map(({ a }): RelacionViva => ({
      tipo: 'precede',
      hacia: `linea-${a}`,
      explicacion:
        a < numero
          ? 'Aquí se da la vuelta: el programa puede volver a esa línea.'
          : 'Según la condición, se salta hasta ahí.',
    }));
  const pasan = estado.analisis.bandas.filter(
    ({ lineas, desde }) => lineas.includes(numero) && desde <= estado.leidas,
  );
  return {
    id,
    padre: 'programa',
    nombre: `Línea ${numero}`,
    valor: texto.trim() === '' ? 'en blanco' : codigo(texto.trim()),
    explicacion:
      numero > estado.leidas
        ? 'Todavía no se ha leído.'
        : pasan.length === 0
          ? 'Ningún préstamo pasa por aquí.'
          : `Por aquí ${pasan.length === 1 ? 'pasa' : 'pasan'} ${juntar(pasan.map(({ sitio, desde }) => `el préstamo de ${comoSeDice(sitio)} que empieza en la línea ${desde}`))}.`,
    partes: [],
    relaciones,
  };
}

function examinarBanda(estado: Estado, banda: Banda): PiezaViva {
  const { leidas, analisis } = estado;
  const { id, exclusivo, desde, hasta, lleva, de, paraSiempre, reservado } = banda;
  const sigue = enVigor(banda, leidas);
  const vivas = variablesVivas(estado);
  const duena = vivas.find((variable) => variable.id === de);
  const llevan = vivas.filter((variable) => lleva.some((una) => una.id === variable.id));
  const trato = reservado ? 'reservado y luego exclusivo' : exclusivo ? 'exclusivo' : 'compartido';
  const donde = sigue
    ? `en vigor desde la línea ${desde}`
    : paraSiempre
      ? `desde la línea ${desde} y más allá de la función`
      : alcance(desde, hasta);
  return {
    id,
    padre: 'prestamos',
    nombre: nombreDeBanda(analisis, banda),
    valor: `${trato}, ${donde}`,
    explicacion: queEsLaBanda(banda, sigue),
    partes: [],
    relaciones: [
      ...(duena === undefined
        ? []
        : [
            {
              tipo: 'apunta' as const,
              hacia: duena.id,
              explicacion: exclusivo
                ? 'Mientras dure, a esa variable solo se llega por este préstamo.'
                : 'Mientras dure, esa variable se puede leer y nadie la puede cambiar.',
            },
          ]),
      ...llevan.map((variable) => ({
        tipo: 'necesita' as const,
        hacia: variable.id,
        explicacion: banda.hastaLaLlave
          ? 'Dura hasta que se cierre el bloque de esa variable.'
          : 'Dura mientras quede algún uso de esa variable por delante.',
      })),
    ],
  };
}

function examinarVariable(estado: Estado, variable: Variable): PiezaViva {
  const { leidas, analisis } = estado;
  const { id, tipo, cambia, desde, tras, esReferencia } = variable;
  const como = tras[Math.min(leidas - desde, tras.length - 1)] ?? 'llena';
  const prestada = bandasVistas(estado).filter((banda) => banda.de === id && enVigor(banda, leidas));
  const QUE_ES = {
    llena: esReferencia
      ? 'Guarda una referencia: sabe dónde está el valor, y el valor es de otro.'
      : 'Tiene un valor y es su dueña.',
    vacía: 'Todavía no se le ha dado ningún valor. Leerla ahora sería un error.',
    movida: 'Su valor se ha ido a otro sitio, o puede haberse ido. Hasta que reciba otro, no se puede usar.',
    'a medias': 'Se ha movido un trozo suyo. Lo demás se puede usar, y ella entera no.',
  };
  return {
    id,
    padre: 'variables',
    nombre: nombreDeVariable(analisis, variable),
    valor: `${como}${prestada.length === 0 ? '' : prestada.some(({ exclusivo }) => exclusivo) ? ', prestada en exclusiva' : ', prestada para leer'}`,
    explicacion: `${QUE_ES[como]} ${cambia ? 'Es `mut`: se puede cambiar.' : 'No es `mut`: no se puede cambiar una vez que tiene valor.'}`,
    cifras: [{ nombre: 'Tipo', valor: codigo(tipo), categoria: 'norma' }],
    partes: [],
    relaciones: [],
  };
}

function examinarFallo(estado: Estado, fallo: Fallo): PiezaViva {
  const { analisis } = estado;
  const banda = analisis.bandas.find(({ id }) => id === fallo.banda) ?? null;
  const iguales = analisis.fallos.filter(
    ({ codigo: cual, linea }) => cual === fallo.codigo && linea === fallo.linea,
  );
  const orden = iguales.length > 1 ? `, número ${iguales.indexOf(fallo) + 1}` : '';
  return {
    id: fallo.id,
    padre: 'veredicto',
    nombre: `Error de la línea ${fallo.linea}${orden}`,
    valor: nombreDeError(fallo.codigo),
    explicacion: explicarFallo(fallo, banda),
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: `linea-${fallo.linea}`, explicacion: 'Es la línea que señala `rustc`.' },
      ...(banda === null
        ? []
        : [{ tipo: 'compite' as const, hacia: banda.id, explicacion: 'Es el préstamo con el que choca.' }]),
    ],
  };
}

function veredicto(estado: Estado): PiezaViva {
  const { noSeEntiende } = estado.analisis;
  const fallos = fallosVistos(estado);
  const codigos = [...new Set(fallos.map((fallo) => nombreDeError(fallo.codigo)))];
  const leido = estado.leidas >= lineasDe(estado).length;
  const [valor, explicacion] =
    noSeEntiende !== null && leido
      ? [
          noSeEntiende.noCompila === true ? 'no compila' : 'no se entiende',
          `En la línea ${noSeEntiende.linea}, ${noSeEntiende.porque}. ${noSeEntiende.noCompila === true ? 'Con eso basta para que `rustc` lo rechace, y la mesa no mira los préstamos.' : 'La mesa solo conoce un trozo de Rust, y de lo demás no dice nada.'}`,
        ]
      : fallos.length > 0
        ? [
            `no compila: ${juntar(codigos)}`,
            '`rustc` se niega a compilarlo, y el programa no llega a ejecutarse nunca.',
          ]
        : leido
          ? ['compila', 'Ningún préstamo estorba a otro y nadie usa lo que ya no tiene.']
          : ['sin acabar de leer', 'Hasta aquí no hay ningún error.'];
  return {
    id: 'veredicto',
    padre: null,
    nombre: 'Lo que dice `rustc`',
    valor,
    explicacion,
    partes: fallos.map(({ id }) => id),
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { leidas, analisis } = estado;
  const lineas = lineasDe(estado);
  switch (id) {
    case 'programa':
      return {
        id,
        padre: null,
        nombre: 'El programa',
        valor: `${leidas} de ${contar(lineas.length, 'línea leída', 'líneas leídas')}`,
        explicacion:
          estado.reglas === 'usos'
            ? 'Se lee de arriba abajo. Cada préstamo acaba en el último uso de quien lo lleva.'
            : 'Se lee de arriba abajo, con las reglas de antes de 2018: cada préstamo dura hasta la llave de quien lo lleva.',
        partes: lineas.map((_, lugar) => `linea-${lugar + 1}`),
        relaciones: [],
      };
    case 'prestamos': {
      const vistas = bandasVistas(estado);
      const vigentes = vistas.filter((banda) => enVigor(banda, leidas)).length;
      return {
        id,
        padre: null,
        nombre: 'Los préstamos',
        valor: vistas.length === 0 ? 'ninguno' : `${vistas.length}, ${vigentes} en vigor`,
        explicacion: 'Cada uno es una banda junto a las líneas en las que todavía puede hacer falta.',
        partes: vistas.map((banda) => banda.id),
        relaciones: [],
      };
    }
    case 'variables': {
      const vivas = variablesVivas(estado);
      return {
        id,
        padre: null,
        nombre: 'Las variables',
        valor: vivas.length === 0 ? 'ninguna' : juntar(vivas.map(({ nombre }) => codigo(nombre))),
        explicacion: 'Las que existen en este punto del programa, cada una con lo que le ha pasado.',
        partes: vivas.map((variable) => variable.id),
        relaciones: [],
      };
    }
    case 'veredicto':
      return veredicto(estado);
    default: {
      const numero = LINEA.exec(id)?.[1];
      if (numero !== undefined) return examinarLinea(estado, id, Number(numero));
      const banda = bandasVistas(estado).find((una) => una.id === id);
      if (banda !== undefined) return examinarBanda(estado, banda);
      const variable = variablesVivas(estado).find((una) => una.id === id);
      if (variable !== undefined) return examinarVariable(estado, variable);
      const fallo = fallosVistos(estado).find((uno) => uno.id === id);
      return fallo === undefined || analisis.noSeEntiende !== null ? null : examinarFallo(estado, fallo);
    }
  }
}
