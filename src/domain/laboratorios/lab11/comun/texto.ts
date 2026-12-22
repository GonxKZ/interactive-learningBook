/** Números y listas como se escriben en el libro. */
import { escritor } from '#dominio/texto/numeros.ts';

const conDecimales = (decimales: number): ((valor: number) => string) =>
  escritor({ minimumFractionDigits: decimales, maximumFractionDigits: decimales });

/** Los que se usan a todas horas, ya preparados: sin decimales, con uno y con dos. */
const PREPARADOS = [0, 1, 2].map(conDecimales);

/** Un número con los decimales que se pidan, aunque sean ceros: «1024», «16 384», «3,0». */
export const numero = (valor: number, decimales = 0): string =>
  (PREPARADOS[decimales] ?? conDecimales(decimales))(valor);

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
