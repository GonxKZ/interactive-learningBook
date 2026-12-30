/**
 * El volumen que llena `ejemplos/almacenes-de-hiperescala/fotos/almacen.py`: mil fotos en cuatro tamaños, una detrás de
 * otra desde el byte 0, y dos de sus agujas, con todos los bytes que no son de la foto.
 */
/** Lo que mide cada foto en sus cuatro tamaños. */
export const DATOS = [60_000, 25_000, 9_000, 3_000] as const;
export const FOTOS = 1000;
/** Lo que va delante y detrás de la foto, sin contar el relleno. */
const CABECERA = 29;
const PIE = 8;
export const ocupa = (datos: number): number => Math.ceil((CABECERA + datos + PIE) / 8) * 8;
/** Lo que ocupan los cuatro tamaños de una foto. */
export const LAS_CUATRO = DATOS.reduce((suma, datos) => suma + ocupa(datos), 0);

/** Lo que se guarda de una aguja en la memoria. */
export interface Entrada {
  readonly foto: number;
  readonly cual: number;
  readonly empieza: number;
  readonly largo: number;
}
export const entradaDe = (foto: number, cual: number): Entrada => ({
  foto,
  cual,
  empieza: foto * LAS_CUATRO + DATOS.slice(0, cual).reduce((suma, datos) => suma + ocupa(datos), 0),
  largo: ocupa(DATOS[cual] ?? 0),
});
/** La que se sube después de guardar el índice, con ocho letras dentro. Va detrás de todas. */
export const LA_ULTIMA: Entrada = { foto: FOTOS, cual: 0, empieza: FOTOS * LAS_CUATRO, largo: ocupa(8) };

/** Los campos de una aguja en su orden, con sus bytes en hexadecimal. De la foto solo se dice cuántos son. */
export interface Aguja {
  readonly entrada: Entrada;
  readonly marca: string;
  readonly cookie: string;
  readonly clave: string;
  readonly cual: string;
  readonly bandera: string;
  readonly largo: string;
  readonly datos: number;
  readonly pie: string;
  readonly relleno: string;
}
export const LA_SIETE: Aguja = {
  entrada: entradaDe(7, 2),
  marca: '41 47 55 4a',
  cookie: '07 00 60 06 df 94 09 00',
  clave: '07 00 00 00 00 00 00 00',
  cual: '02 00 00 00',
  bandera: '00',
  largo: '28 23 00 00',
  datos: 9_000,
  pie: '41 4a 55 47 45 ad df bf',
  relleno: '00 00 00',
};
/** Borrada justo antes del apagón. En el índice no se nota. */
export const LA_OCHO: Aguja = {
  entrada: entradaDe(8, 0),
  marca: '41 47 55 4a',
  cookie: '08 00 00 61 a6 64 07 00',
  clave: '08 00 00 00 00 00 00 00',
  cual: '00 00 00 00',
  bandera: '01',
  largo: '60 ea 00 00',
  datos: 60_000,
  pie: '41 4a 55 47 6b 71 d5 01',
  relleno: '00 00 00',
};
