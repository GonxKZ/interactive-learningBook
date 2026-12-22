/** Números y listas como se escriben en el libro. */

/** Espacio fino que no se parte: separa los millares a partir de cinco cifras. */
const ESPACIO_FINO = '\u202f';

/** Un número con coma decimal. Los millares se separan a partir de 10 000, como pide la ortografía de la RAE. */
export function numero(valor: number, decimales = 0): string {
  const [entera = '', decimal] = Math.abs(valor).toFixed(decimales).split('.');
  const agrupada = entera.length > 4 ? entera.replace(/\B(?=(?:\d{3})+$)/gu, ESPACIO_FINO) : entera;
  const cifras = decimal === undefined ? agrupada : `${agrupada},${decimal}`;
  const esCero = /^[0,]*$/u.test(cifras);
  return valor < 0 && !esCero ? `−${cifras}` : cifras;
}

/** Una parte de un todo como porcentaje: «20 %», «8,9 %». Con un todo vacío, 0 %. */
export function porcentaje(parte: number, todo: number, decimales = 0): string {
  return `${numero(todo === 0 ? 0 : (100 * parte) / todo, decimales)}\u00a0%`;
}

/** «1 foto», «12 fotos». */
export function cuantos(cantidad: number, singular: string, plural = `${singular}s`): string {
  return `${numero(cantidad)} ${cantidad === 1 ? singular : plural}`;
}

/** «Cádiz», «Cádiz y Lugo», «Cádiz, Lugo y Soria». */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1) ?? '';
  if (partes.length < 2) return ultima;
  const nexo = /^h?i(?![aeou])/iu.test(ultima.normalize('NFD').replace(/\p{M}/gu, '')) ? 'e' : 'y';
  return `${partes.slice(0, -1).join(', ')} ${nexo} ${ultima}`;
}

/** Un número de 32 bits en hexadecimal, en dos grupos: «0x3fa2 91c0». */
export function hexadecimal32(valor: number): string {
  const cifras = (valor >>> 0).toString(16).padStart(8, '0');
  return `0x${cifras.slice(0, 4)} ${cifras.slice(4)}`;
}
