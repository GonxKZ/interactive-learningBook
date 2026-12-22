/** Qué hace cada instrucción de WebAssembly, en una frase. */
import { codigo } from '../errores.ts';

const FIJAS: Readonly<Record<string, string>> = {
  unreachable: 'Aquí no se llega nunca. Si se llegara, el módulo se pararía.',
  else: 'Lo que se hace si la condición era falsa.',
  end: 'Cierra el último bloque abierto.',
  return: 'Vuelve a quien ha llamado, con lo que haya encima de la pila.',
  drop: 'Tira el valor de encima.',
  select: 'Saca tres valores y deja el primero si el tercero no es cero; si lo es, el segundo.',
  'memory.size': 'Deja cuántos trozos de 64 KiB tiene la memoria.',
  'memory.grow': 'Pide más memoria y deja cuánta había, o -1 si no se puede.',
  'memory.copy': 'Copia bytes de un sitio de la memoria a otro.',
  block: 'Abre un bloque. Un salto que lo nombre va a su final.',
  loop: 'Abre un bucle. Un salto que lo nombre vuelve aquí, al principio.',
  if: 'Saca la condición. Si no es cero, entra en el bloque.',
};
const CUENTAS: Readonly<Record<string, string>> = {
  add: 'los suma',
  sub: 'resta el segundo del primero',
  mul: 'los multiplica',
  div: 'divide el primero entre el segundo',
  div_s: 'divide el primero entre el segundo y quita los decimales',
  rem_s: 'deja el resto, con el signo del primero',
  and: 'deja un 1 donde los dos bits son 1',
  or: 'deja un 1 donde alguno de los dos bits es 1',
  xor: 'deja un 1 donde los bits son distintos',
  eq: 'deja un 1 si son iguales',
  ne: 'deja un 1 si son distintos',
  lt: 'deja un 1 si el primero es menor',
  gt: 'deja un 1 si el primero es mayor',
  le: 'deja un 1 si el primero es menor o igual',
  ge: 'deja un 1 si el primero es mayor o igual',
  min: 'deja el menor, o `nan` si alguno lo es',
  max: 'deja el mayor, o `nan` si alguno lo es',
};
const DE_UNO: Readonly<Record<string, string>> = {
  eqz: 'Cambia el valor de encima por un 1 si era cero, y por un 0 si no.',
  neg: 'Cambia el signo del número de encima.',
  abs: 'Quita el signo al número de encima.',
  sqrt: 'Cambia el número de encima por su raíz cuadrada.',
  floor: 'Cambia el número de encima por el entero que queda justo debajo.',
  convert_i64_s: 'Pasa el entero de encima a real. Con más de 53 bits redondea.',
  trunc_f64_s: 'Quita los decimales al número de encima y lo pasa a entero.',
  promote_f32: 'Pasa el número de encima de 32 bits a 64.',
  demote_f64: 'Redondea el número de encima a 32 bits.',
};

export function glosarWasm(texto: string): string {
  const [nombre = '', dato = ''] = texto.split(' ');
  const fija = FIJAS[nombre];
  if (fija !== undefined) return fija;
  const cual = codigo(dato.replace('$', ''));
  switch (nombre) {
    case 'local.get':
      return `Pone en la pila lo que vale ${cual}.`;
    case 'local.set':
      return `Saca el valor de encima y lo guarda en ${cual}.`;
    case 'local.tee':
      return `Guarda el valor de encima en ${cual} y lo deja donde está.`;
    case 'global.get':
      return `Pone en la pila la variable global ${cual}.`;
    case 'global.set':
      return `Saca el valor de encima y lo guarda en la variable global ${cual}.`;
    case 'call':
      return `Llama a ${cual} con los valores de encima y deja lo que devuelva.`;
    case 'call_indirect':
      return 'Llama a la función cuyo número está encima de la pila, si tiene esos tipos.';
    case 'br':
    case 'br_if': {
      const lejos =
        dato === '0' ? 'del bloque de dentro' : `${dato} bloque${dato === '1' ? '' : 's'} más afuera`;
      return nombre === 'br'
        ? `Salta siempre: ${lejos}.`
        : `Si el valor de encima no es cero, salta: ${lejos}.`;
    }
    default:
  }
  const [, operacion = ''] = nombre.split('.');
  const mas = codigo(dato.replace('offset=', ''));
  if (operacion === 'const') return `Pone ${codigo(dato)} en la pila.`;
  if (operacion === 'load')
    return `Cambia la dirección de encima por lo que hay en la memoria ${mas} bytes después.`;
  if (operacion === 'store')
    return `Saca un valor y una dirección, y lo guarda ${mas} bytes después de ella.`;
  const deUno = DE_UNO[operacion];
  if (deUno !== undefined) return deUno;
  const cuenta = CUENTAS[operacion] ?? CUENTAS[operacion.replace(/_[su]$/u, '')];
  if (cuenta === undefined) throw new RangeError(`No hay glosa para \`${texto}\`.`);
  return `Saca los dos números de encima y ${cuenta}.`;
}
