/**
 * Cómo escribe el libro los números que calcula un motor: millares con punto, decimales con coma y un
 * espacio antes de la unidad («1.024 bytes», «10,1 µs»). Ver `docs/guias/escribir-un-capitulo.md`.
 */

/** Entero con los millares separados por punto: «25.600». */
export function conPuntos(entero: number): string {
  const signo = entero < 0 ? '-' : '';
  const cifras = String(Math.abs(Math.trunc(entero)));
  return signo + cifras.replace(/\B(?=(?:\d{3})+$)/gu, '.');
}

/** Número con `decimales` cifras tras la coma: «10,1». */
export function conComa(numero: number, decimales: number): string {
  const [entera = '0', fraccion] = numero.toFixed(decimales).split('.');
  const conMillares = conPuntos(Number(entera));
  return fraccion === undefined ? conMillares : `${conMillares},${fraccion}`;
}

const UNIDADES = [
  { desde: 1e9, nombre: 's' },
  { desde: 1e6, nombre: 'ms' },
  { desde: 1e3, nombre: 'µs' },
] as const;

/** Nanosegundos en la unidad que deja entre una y tres cifras enteras: «100 ns», «10,1 µs», «2 s». */
export function duracion(nanosegundos: number): string {
  const unidad = UNIDADES.find(({ desde }) => nanosegundos >= desde);
  if (unidad === undefined) return `${conPuntos(nanosegundos)} ns`;
  return `${conComa(nanosegundos / unidad.desde, 1).replace(/,0$/u, '')} ${unidad.nombre}`;
}

/** Une una lista como se dice en español: «1, 2 y 4». */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1);
  if (ultima === undefined) return '';
  const resto = partes.slice(0, -1);
  return resto.length === 0 ? ultima : `${resto.join(', ')} y ${ultima}`;
}
