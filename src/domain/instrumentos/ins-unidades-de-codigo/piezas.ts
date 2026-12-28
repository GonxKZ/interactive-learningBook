/** Las piezas: el texto con sus letras y, en cada lenguaje, los bytes de cada una y lo que contesta. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import { cortar, esAscii, guardar, LENGUAJES, sePara, traeSuUtf8 } from './guardar.ts';
import type { Guardado, Lenguaje, Letra } from './guardar.ts';
import {
  alEmpezar,
  CUANTOS,
  enCodigo,
  enHexadecimal,
  escribir,
  loQueDa,
  nombrar,
  NOMBRES,
} from './textos.ts';

export interface Estado {
  readonly puntos: readonly number[];
  /** Cuántas letras han llegado. */
  readonly escritas: number;
  /** Cuántas posiciones se han pedido. */
  readonly corte: number | null;
}

export const RESPUESTAS = ['longitud', 'bytes', 'total', 'corte'] as const;
export type Respuesta = (typeof RESPUESTAS)[number];

export const idDeLetra = (lugar: number): IdPieza => `letra/${lugar}`;
export const idGuardada = (lenguaje: Lenguaje, lugar: number): IdPieza => `${lenguaje}/${lugar}`;
export const idDeRespuesta = (lenguaje: Lenguaje, cual: Respuesta): IdPieza => `${lenguaje}/${cual}`;

export const llegadas = ({ puntos, escritas }: Estado): readonly number[] => puntos.slice(0, escritas);
export const piezas = (): readonly IdPieza[] => ['texto', ...LENGUAJES];
const partesDe = (lenguaje: Lenguaje, { escritas }: Estado): readonly IdPieza[] => [
  ...Array.from({ length: escritas }, (_, lugar) => idGuardada(lenguaje, lugar)),
  ...RESPUESTAS.map((cual) => idDeRespuesta(lenguaje, cual)),
];
const letrasDe = ({ puntos }: Estado): readonly IdPieza[] => puntos.map((_, lugar) => idDeLetra(lugar));
export const todasLasPiezas = (estado: Estado): readonly IdPieza[] => [
  ...piezas(),
  ...letrasDe(estado),
  ...LENGUAJES.flatMap((lenguaje) => partesDe(lenguaje, estado)),
];

const cuantosBytes = (cuantos: number): string =>
  cuantos === 1 ? 'un byte' : `${CUANTOS[cuantos] ?? cuantos} bytes`;

/** Cómo va guardado el texto entero. */
const COMO: Readonly<Record<Lenguaje, (guardado: Guardado) => Pick<PiezaViva, 'valor' | 'explicacion'>>> = {
  java: ({ ancho }) => ({
    valor: `\`coder\` ${ancho - 1}, ${cuantosBytes(ancho)} por posición`,
    explicacion:
      ancho === 1
        ? 'Todas las letras caben en un byte, y el texto está en Latin-1.'
        : 'Alguna letra no cabe en un byte, y todo el texto está en UTF-16.',
  }),
  python: ({ ancho }) => ({
    valor: `${cuantosBytes(ancho)} por letra`,
    explicacion: 'Todas ocupan lo mismo, y manda la que tiene el número más alto.',
  }),
  rust: () => ({
    valor: 'de uno a cuatro bytes por letra',
    explicacion: 'Está en UTF-8, y cada letra ocupa lo que necesita. Las demás no cambian cuando llega otra.',
  }),
};

function dondeEmpieza(lenguaje: Lenguaje, { posicion, unidades }: Letra): string {
  return lenguaje === 'java' && unidades.length === 2
    ? `en el ${posicion} y el ${posicion + 1}`
    : `en el ${posicion}`;
}

function porQueEsos(lenguaje: Lenguaje, { unidades }: Letra): string {
  if (lenguaje === 'java' && unidades.length === 2)
    return 'Son dos `char`, un par. Cada mitad por su cuenta no es ningún carácter.';
  const suyos = unidades.flat();
  if (lenguaje === 'rust')
    return suyos.length === 1
      ? 'Es ASCII, y en UTF-8 ocupa un byte.'
      : `En UTF-8 ocupa ${cuantosBytes(suyos.length)}. El primero dice cuántos son, y los otros empiezan todos por \`10\` en binario.`;
  if (suyos.length === 1) return 'Cabe en un byte.';
  const deSobra = suyos.length - suyos.findLastIndex((byte) => byte !== 0) - 1;
  if (deSobra === 0) return 'Usa los dos bytes. El menos importante va delante.';
  return deSobra === 1
    ? 'El último byte es un cero que no dice nada. Está para que todas midan lo mismo.'
    : `Los ${CUANTOS[deSobra] ?? deSobra} últimos bytes son ceros. Están para que todas midan lo mismo.`;
}

const QUE_CUENTA: Readonly<Record<Lenguaje, string>> = {
  java: '`length()` cuenta posiciones de 16 bits, y un par son dos.',
  python: '`len` cuenta puntos de código.',
  rust: '`len()` cuenta bytes.',
};

const DE_DONDE_SALE: Readonly<Record<Lenguaje, (guardado: Guardado, puntos: readonly number[]) => string>> = {
  java: ({ bytes, total }) =>
    16 + bytes === total - 24
      ? `El \`String\` son 24. El array, 16 de cabecera y ${bytes} de letras.`
      : `El \`String\` son 24. El array, 16 de cabecera y ${bytes} de letras, que se redondean a ${total - 24}.`,
  python: ({ ancho }, puntos) => {
    const cero = `detrás de las letras va un cero de ${cuantosBytes(ancho)}`;
    if (esAscii(puntos)) return `La cabecera son 40, porque todo es ASCII, y ${cero}.`;
    return traeSuUtf8(puntos)
      ? `La cabecera son 56, y ${cero}. Los textos de una letra vienen hechos, y este trae además su versión en UTF-8, que son tres.`
      : `La cabecera son 56, y ${cero}.`;
  },
  rust: () =>
    'Son las letras y 24 bytes más, con la dirección, la longitud y para cuántas hay sitio reservado.',
};

function alCortar(lenguaje: Lenguaje, puntos: readonly number[], hasta: number): string {
  const guardado = guardar(lenguaje, puntos);
  const corte = cortar(guardado, hasta);
  const { partida, deMas } = corte;
  if (deMas) {
    const { longitud } = guardado;
    if (!sePara(lenguaje, corte))
      return `Se le piden ${hasta} y tiene ${longitud}. Da las que hay, y no avisa de que faltan.`;
    return lenguaje === 'java'
      ? `Se le piden ${hasta} y solo tiene ${longitud}. Lanza una excepción, \`StringIndexOutOfBoundsException\`.`
      : `Se le piden ${hasta} y solo tiene ${longitud}. El programa se para y lo dice.`;
  }
  if (partida === null)
    return lenguaje === 'python'
      ? 'Python cuenta puntos de código, y no puede partir ninguno.'
      : 'El corte no cae dentro de ninguna letra.';
  const cual = nombrar(puntos[partida] ?? 0);
  return lenguaje === 'java'
    ? `Ha quedado media letra de ${cual}, y no salta ningún error. Al escribirla sale una interrogación.`
    : `El byte ${hasta} está dentro de ${cual}, y el programa se para y lo dice.`;
}

function respuesta(estado: Estado, lenguaje: Lenguaje, cual: Respuesta): PiezaViva {
  const puntos = llegadas(estado);
  const guardado = guardar(lenguaje, puntos);
  const { longitud, bytes, total } = guardado;
  const quien = NOMBRES[lenguaje];
  const comun = { id: idDeRespuesta(lenguaje, cual), padre: lenguaje, partes: [], relaciones: [] };
  if (cual === 'longitud')
    return {
      ...comun,
      nombre: `Lo que mide para ${quien}`,
      valor: `${longitud}`,
      explicacion: QUE_CUENTA[lenguaje],
    };
  if (cual === 'bytes')
    return {
      ...comun,
      nombre: `Lo que ocupan las letras en ${quien}`,
      valor: `${numeroEscrito(bytes)} bytes`,
      explicacion:
        lenguaje === 'rust'
          ? 'Son los que cuenta `len()`.'
          : `Son ${longitud} por ${guardado.ancho}, sin contar la cabecera.`,
    };
  if (cual === 'total')
    return {
      ...comun,
      nombre: `Lo que ocupa todo en ${quien}`,
      valor: `${numeroEscrito(total)} bytes`,
      explicacion: DE_DONDE_SALE[lenguaje](guardado, puntos),
    };
  const { corte } = estado;
  const da = corte === null ? null : loQueDa(lenguaje, puntos, corte);
  return {
    ...comun,
    nombre: `Lo que da ${quien} al cortar`,
    valor: corte === null ? 'sin cortar' : da === null ? 'se para' : enCodigo(da),
    explicacion:
      corte === null
        ? 'Cuando estén todas las letras se le pedirán las primeras.'
        : alCortar(lenguaje, puntos, corte),
  };
}

function guardada(estado: Estado, lenguaje: Lenguaje, lugar: number): PiezaViva | null {
  const letra = guardar(lenguaje, llegadas(estado)).letras[lugar];
  if (letra === undefined) return null;
  return {
    id: idGuardada(lenguaje, lugar),
    padre: lenguaje,
    nombre: `${alEmpezar(nombrar(letra.punto))} en ${NOMBRES[lenguaje]}, ${dondeEmpieza(lenguaje, letra)}`,
    valor: (lenguaje === 'rust' ? [letra.unidades.flat()] : letra.unidades)
      .map((unidad) => `\`${unidad.map(enHexadecimal).join(' ')}\``)
      .join(' y '),
    explicacion: porQueEsos(lenguaje, letra),
    partes: [],
    relaciones: [],
  };
}

function deLenguaje(estado: Estado, lenguaje: Lenguaje, cual: string): PiezaViva | null {
  const propia = RESPUESTAS.find((una) => una === cual);
  if (propia !== undefined) return respuesta(estado, lenguaje, propia);
  return /^\d+$/u.test(cual) ? guardada(estado, lenguaje, Number(cual)) : null;
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { puntos, escritas } = estado;
  if (id === 'texto')
    return {
      id,
      padre: null,
      nombre: 'El texto',
      valor: enCodigo(escribir(puntos)),
      explicacion:
        'Llega letra a letra. En los tres lenguajes se guarda después cómo queda el texto que hay hasta ahí.',
      partes: letrasDe(estado),
      relaciones: [],
    };
  const entero = LENGUAJES.find((lenguaje) => lenguaje === id);
  if (entero !== undefined)
    return {
      id,
      padre: null,
      nombre: `El texto en ${NOMBRES[entero]}`,
      ...COMO[entero](guardar(entero, llegadas(estado))),
      partes: partesDe(entero, estado),
      relaciones: [],
    };
  const [quien = '', cual = ''] = id.split('/');
  const lenguaje = LENGUAJES.find((uno) => uno === quien);
  if (lenguaje !== undefined) return deLenguaje(estado, lenguaje, cual);
  const lugar = quien === 'letra' && /^\d+$/u.test(cual) ? Number(cual) : -1;
  const punto = puntos[lugar];
  if (punto === undefined) return null;
  return {
    id,
    padre: 'texto',
    nombre: `La letra ${lugar + 1}, ${nombrar(punto)}`,
    valor: `\`${enHexadecimal(punto)}\`, el ${numeroEscrito(punto)}`,
    explicacion:
      'Es el número que le da Unicode, su punto de código. Con él no se sabe todavía qué bytes tendrá.',
    partes: [],
    relaciones:
      lugar < escritas
        ? LENGUAJES.map((uno) => ({
            tipo: 'transforma',
            hacia: idGuardada(uno, lugar),
            explicacion: `Son sus bytes en ${NOMBRES[uno]}.`,
          }))
        : [],
  };
}
