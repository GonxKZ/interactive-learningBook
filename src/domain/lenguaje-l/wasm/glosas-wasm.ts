/** Qué hace cada instrucción de WebAssembly, en una frase. */
import { codigo } from '../errores.ts';
import { queNoEsDelPrograma } from './ayudas.ts';
import type { InstruccionWasm } from './ensamblador.ts';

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
  convert_i64_s: 'Pasa el entero de encima a coma flotante. Con más de 53 bits redondea.',
  trunc_f64_s: 'Quita los decimales al número de encima y lo pasa a entero.',
  promote_f32: 'Pasa el número de encima de 32 bits a 64.',
  demote_f64: 'Redondea el número de encima a 32 bits.',
};

const DEL_MODULO = 'una función del propio módulo';
const CON_CUIDADO = `${DEL_MODULO} que mira si el resultado cabe, porque WebAssembly no avisa.`;
const SIN_CERO = `${DEL_MODULO}. Si el divisor es cero, para el programa y dice dónde.`;
/** Las funciones que no son del programa: las que lleva siempre el módulo y las que pone la página. */
const DE_FUERA = {
  suma: `Suma los dos enteros con \`suma\`, ${CON_CUIDADO}`,
  resta: `Resta los dos enteros con \`resta\`, ${CON_CUIDADO}`,
  mul: `Multiplica los dos enteros con \`mul\`, ${CON_CUIDADO}`,
  div: `Divide los dos enteros con \`div\`, ${SIN_CERO}`,
  mod: `Deja el resto de los dos enteros con \`mod\`, ${SIN_CERO}`,
  ent: `Le quita los decimales con \`ent\`, ${DEL_MODULO} que para el programa si no cabe en 64 bits.`,
  abs: `Le quita el signo con \`abs\`, ${DEL_MODULO}. El menor entero no tiene opuesto, y con él se para.`,
  gasta: 'Gasta una unidad del presupuesto. Si no queda ninguna, el programa se para.',
  abre: 'Se prepara para llamar: gasta una unidad y aparta sus niveles. Si no quedan, el programa se para.',
  pide: 'Aparta esos bytes en la memoria y deja la dirección del primero.',
  falla: 'Avisa a la página del fallo.',
  une: 'Le pide a la página que junte los dos textos.',
  iguales: 'Le pregunta a la página si los dos textos son iguales.',
  texto_e: 'Le pide a la página que escriba el entero como texto.',
  texto_n: 'Le pide a la página que escriba el número como texto.',
  escribe: 'Le pide a la página que escriba el texto.',
  resto: 'Le pide a la página el resto de los dos, porque WebAssembly no lo sabe calcular con decimales.',
} as const satisfies Readonly<Record<NonNullable<ReturnType<typeof queNoEsDelPrograma>>, string>>;
type DeFuera = keyof typeof DE_FUERA;
const SITIO = [
  'La línea del programa, por si hay que avisar de un fallo.',
  'La columna, por si hay que avisar de un fallo.',
] as const;
/** Lo que significan los números que se les acaba de poner en la pila, de abajo arriba. */
const LO_QUE_RECIBEN: Readonly<Partial<Record<DeFuera, readonly string[]>>> = {
  abre: ['Los niveles que va a ocupar en la pila de llamadas.', ...SITIO],
  pide: ['Los bytes que hacen falta.'],
  ...Object.fromEntries(
    (['suma', 'resta', 'mul', 'div', 'mod', 'ent', 'abs', 'gasta', 'escribe'] as const).map((una) => [
      una,
      SITIO,
    ]),
  ),
};

/** Las glosas de un trozo seguido: lo que significa un número suelto depende de a quién se le da. */
export function glosarWasm(instrucciones: readonly InstruccionWasm[]): readonly string[] {
  const glosas: string[] = [];
  for (const una of instrucciones) {
    const deFuera = queNoEsDelPrograma(una);
    const recibe = deFuera === null ? [] : (LO_QUE_RECIBEN[deFuera] ?? []);
    glosas.splice(glosas.length - recibe.length, recibe.length, ...recibe);
    glosas.push(deFuera === null ? glosar(una.texto) : DE_FUERA[deFuera]);
  }
  return glosas;
}

function glosar(texto: string): string {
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
