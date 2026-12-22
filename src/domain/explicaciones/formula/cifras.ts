/** Los números de una fórmula, escritos como en el libro: coma decimal, los millares separados y sin ruido. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';

const SUPERINDICES = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

export const enSuperindice = (exponente: number): string =>
  (exponente < 0 ? '⁻' : '') +
  String(Math.abs(exponente)).replace(/\d/gu, (cifra) => SUPERINDICES[Number(cifra)] ?? '');

/** Con cuatro cifras de verdad se ve lo que cambia sin llenar la línea de decimales. */
const CIFRAS = 4;

/** `toFixed` redondea lo que hay guardado, y 1,3225 está guardado como 1,32249999…: así se redondea lo que se lee. */
function redondear(numero: number, decimales: number): string {
  const [mantisa = '', exponente = '0'] = numero.toExponential(14).split('e');
  const enteros = Math.round(Number(`${mantisa}e${String(Number(exponente) + decimales)}`));
  return Number(`${String(enteros)}e-${String(decimales)}`).toFixed(decimales);
}

function conDecimales(numero: number, decimales: number): string {
  const [entera = '', parte = ''] = redondear(Math.abs(numero), decimales).split('.');
  const resto = parte.replace(/0+$/u, '');
  const signo = numero < 0 && (Number(entera) !== 0 || resto !== '') ? '−' : '';
  return `${signo}${numeroEscrito(BigInt(entera))}${resto === '' ? '' : `,${resto}`}`;
}

/** El valor de un símbolo, con todos los decimales de su paso: quien rehaga la cuenta tiene que llegar al mismo número. */
export const enSusCifras = (numero: number, decimales: number): string =>
  Number.isFinite(numero) ? conDecimales(numero, decimales) : enCifras(numero);

/**
 * Los enteros salen enteros: en una dirección o en un número de bits importan todas las cifras. Los demás, con
 * cuatro cifras significativas o con toda su parte entera, y por potencias de diez si son muy grandes o muy
 * pequeños.
 */
export function enCifras(numero: number): string {
  if (Number.isNaN(numero)) return 'no se puede calcular';
  if (!Number.isFinite(numero)) return numero < 0 ? '−∞' : '∞';
  const tamano = Math.abs(numero);
  if (Number.isInteger(numero) && tamano < 1e15) return conDecimales(numero, 0);
  const [mantisa = '', escrito = '0'] = numero.toExponential(CIFRAS - 1).split('e');
  const exponente = Number(escrito);
  if (exponente >= 9 || exponente < -4)
    return `${conDecimales(Number(mantisa), CIFRAS - 1)} × 10${enSuperindice(exponente)}`;
  return conDecimales(numero, Math.max(0, CIFRAS - 1 - exponente));
}
