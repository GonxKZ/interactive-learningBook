/** Cómo se reparten los bytes y los bits en el dibujo del decodificador. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  camposALaVista,
  esDeBytes,
  idDeTrozo,
  mesaDelDecodificador,
  trozosALaVista,
} from '#dominio/instrumentos/ins-decodificador/instrumento.ts';
import type { Estado, Trozo } from '#dominio/instrumentos/ins-decodificador/instrumento.ts';

export interface Byte {
  readonly id: IdPieza;
  readonly escrito: string;
  /** Si está fuera, pendiente o en un trozo ya leído, y si empieza uno o lo acaba. */
  readonly como: 'fuera' | 'pendiente' | 'leido';
  readonly empieza: boolean;
  readonly acaba: boolean;
}

const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');

export const bytesDe = ({ bytes, desde, trozos }: Estado): readonly Byte[] =>
  bytes.map((byte, lugar) => {
    const suyo = trozos.find((trozo) => trozo.lugar <= lugar && lugar < trozo.lugar + trozo.largo);
    return {
      id: `byte-${lugar}`,
      escrito: enHexadecimal(byte),
      como: lugar < desde ? 'fuera' : suyo === undefined ? 'pendiente' : 'leido',
      empieza: suyo?.lugar === lugar,
      acaba: suyo !== undefined && suyo.lugar + suyo.largo === lugar + 1,
    };
  });

/** Unos bits seguidos del mismo campo, o un campo de varios bytes, que se escribe en hexadecimal. */
export interface Celda {
  /** Un campo puede estar en varias celdas. */
  readonly campo: IdPieza;
  /** Si es la primera del campo, que es la que se puede tocar. */
  readonly primera: boolean;
  readonly bits: number;
  readonly escrito: string;
}
/** Los campos de un renglón. Los de una instrucción de 32 bits van en dos mitades, que en una página estrecha se apilan. */
export type Renglon = readonly (readonly Celda[])[];
export interface Lectura {
  readonly id: IdPieza;
  /** Por qué byte empieza, contando desde 1. */
  readonly byte: number;
  readonly texto: string | null;
  /** Los campos, en renglones. */
  readonly renglones: readonly Renglon[];
}

/**
 * Los bits en el orden en que se leen. En x86-64 van byte a byte, como en la memoria. En las otras dos la instrucción
 * es un solo número, con el bit de más peso a la izquierda. El de RISC-V va en un renglón, y así cada campo cae en la
 * misma columna que en las demás instrucciones.
 */
function renglonesDe(estado: Estado, trozo: Trozo): readonly Renglon[] {
  const { isa, bytes } = estado;
  const renglones = new Map<number, Celda[]>();
  const yaEsta = new Set<IdPieza>();
  const poner = (renglon: number, campo: IdPieza, bits: number, escrito: string): void => {
    const suyo = renglones.get(renglon) ?? [];
    const ultima = suyo.at(-1);
    renglones.set(
      renglon,
      ultima?.campo === campo
        ? [...suyo.slice(0, -1), { ...ultima, bits: ultima.bits + bits, escrito: ultima.escrito + escrito }]
        : [...suyo, { campo, primera: !yaEsta.has(campo), bits, escrito }],
    );
    yaEsta.add(campo);
  };
  const ultimoBit = 8 * trozo.largo - 1;
  const enOrden = (bit: number): number =>
    isa === 'x86-64' ? 8 * Math.floor(bit / 8) + 7 - (bit % 8) : ultimoBit - bit;
  const sueltos = camposALaVista(estado, trozo).flatMap((campo) => {
    const id = `${idDeTrozo(trozo)}/${campo.id}`;
    if (isa === 'x86-64' && esDeBytes(campo)) {
      const desde = Math.min(...campo.tramos.map(({ bajo }) => bajo)) / 8;
      const suyos = bytes.slice(trozo.lugar + desde, trozo.lugar + desde + campo.bits.length / 8);
      poner(desde, id, campo.bits.length, suyos.map(enHexadecimal).join(' '));
      return [];
    }
    return campo.tramos
      .flatMap(({ alto, bajo }) => Array.from({ length: alto - bajo + 1 }, (_, cual) => alto - cual))
      .map((bit, cual) => ({ id, valor: campo.bits[cual] ?? '', lugar: enOrden(bit) }));
  });
  for (const { id, valor, lugar } of sueltos.toSorted((uno, otro) => uno.lugar - otro.lugar)) {
    poner(isa === 'riscv64' ? 0 : Math.floor(lugar / 8), id, 1, valor);
  }
  return [...renglones].sort(([uno], [otro]) => uno - otro).map(([, celdas]) => enMitades(celdas));
}

/**
 * Los 32 bits de RISC-V se parten por el primer campo que empieza en el bit 14 o más abajo. En los formatos con `rs1`
 * la primera mitad son 17 bits y la segunda 15, y así también coinciden las columnas.
 */
function enMitades(celdas: readonly Celda[]): Renglon {
  const PRIMERA_MITAD = 17;
  const DE_LA_INSTRUCCION = 32;
  const empiezan = celdas.map((_, cual) => celdas.slice(0, cual).reduce((suma, { bits }) => suma + bits, 0));
  const total = celdas.reduce((suma, { bits }) => suma + bits, 0);
  const corte = empiezan.findIndex((empieza) => empieza >= PRIMERA_MITAD);
  return total === DE_LA_INSTRUCCION && corte > 0 ? [celdas.slice(0, corte), celdas.slice(corte)] : [celdas];
}

/** Cuántas líneas ocupa un texto que se parte por los espacios. */
function lineasDe(texto: string, porLinea: number): number {
  const ultima = { lineas: 1, llevo: 0 };
  for (const palabra of texto.split(' ')) {
    const junto = ultima.llevo === 0 ? palabra.length : ultima.llevo + 1 + palabra.length;
    if (junto <= porLinea || ultima.llevo === 0) {
      ultima.llevo = junto;
    } else {
      ultima.lineas += 1;
      ultima.llevo = palabra.length;
    }
  }
  return ultima.lineas;
}

export const lecturasDe = (estado: Estado): readonly Lectura[] =>
  trozosALaVista(estado).map((trozo) => ({
    id: idDeTrozo(trozo),
    byte: trozo.lugar + 1,
    texto: trozo.texto,
    renglones: renglonesDe(estado, trozo),
  }));

function hastaElFinal(estado: Estado): readonly Estado[] {
  const { motor } = mesaDelDecodificador;
  const accion = motor.siguiente(estado);
  return accion === null ? [estado] : [estado, ...hastaElFinal(motor.reducir(estado, accion).estado)];
}

/** Las letras de la instrucción que caben en una línea con la letra al doble. */
const LETRAS_EN_LO_ESTRECHO = 19;
const ancha = ({ renglones }: Lectura): number => 1 + renglones.length;
const estrecha = ({ texto, renglones }: Lectura): number =>
  lineasDe(texto ?? '', LETRAS_EN_LO_ESTRECHO) +
  renglones.reduce((suma, mitades) => suma + mitades.length, 0);

/** Lo más que va a ocupar la lectura, en renglones, para dejarle sitio desde el principio. */
export function renglonesQueHaranFalta(estado: Estado): {
  readonly ancho: number;
  readonly estrecho: number;
} {
  const lecturas = hastaElFinal(estado).map(lecturasDe);
  const elMayor = (ocupa: (lectura: Lectura) => number): number =>
    Math.max(...lecturas.map((suyas) => suyas.reduce((suma, lectura) => suma + ocupa(lectura), 0)));
  return { ancho: elMayor(ancha), estrecho: elMayor(estrecha) };
}
