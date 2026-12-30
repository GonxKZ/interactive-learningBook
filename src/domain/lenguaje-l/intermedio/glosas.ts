/** Qué hace cada instrucción de la representación intermedia, en una frase. */
import { codigo } from '../errores.ts';
import {
  escribirOperando,
  nombreDeBloque,
  type FuncionIr,
  type Instruccion,
  type Operacion,
  type Operando,
} from './ir.ts';

/** Lo que hay que decir de estas depende de sus operandos o de sus datos. */
type ConDetalle = Extract<
  Operacion,
  | ('phi' | 'copia' | 'celda' | 'clausura' | 'con' | 'campo' | 'llama' | 'llama_valor')
  | ('abre' | 'cierra' | 'de_la_pila' | 'a_la_pila')
>;

const FIJAS: Readonly<Record<Exclude<Operacion, ConDetalle>, string>> = {
  SUMA_E: 'Suma los dos enteros y para el programa si el resultado no cabe en 64 bits.',
  RESTA_E: 'Resta el segundo del primero y para el programa si no cabe en 64 bits.',
  MUL_E: 'Multiplica los dos enteros y para el programa si no cabe en 64 bits.',
  DIV_E: 'Divide y quita los decimales. Para el programa si el divisor es cero o el resultado no cabe.',
  MOD_E: 'El resto de dividir, con el signo del primero. Para el programa si el divisor es cero.',
  NEG_E:
    'Le cambia el signo y para el programa si no cabe: al menor `Ent` no le corresponde ningún positivo.',
  SUMA_N: 'Suma los dos `Num` y redondea.',
  RESTA_N: 'Resta el segundo del primero y redondea.',
  MUL_N: 'Multiplica los dos `Num` y redondea.',
  DIV_N: 'Divide y redondea. Entre cero da infinito o `nan`.',
  MOD_N: 'El resto exacto de dividir los dos `Num`.',
  NEG_N: 'Le cambia el signo.',
  NO: 'Lo contrario: `cierto` si era `falso`.',
  UNE: 'Un texto nuevo con los dos seguidos. Gasta presupuesto según lo largo que sea.',
  IGUAL_T: 'Compara los dos textos byte a byte. Gasta presupuesto según lo largos que sean.',
  IGUAL_E: '`cierto` si los dos enteros son iguales.',
  MENOR_E: '`cierto` si el primero es menor, mirando el signo.',
  MENOR_IG_E: '`cierto` si el primero es menor o igual, mirando el signo.',
  MAYOR_E: '`cierto` si el primero es mayor, mirando el signo.',
  MAYOR_IG_E: '`cierto` si el primero es mayor o igual, mirando el signo.',
  IGUAL_N: '`cierto` si valen lo mismo. Si alguno es `nan`, da `falso`.',
  MENOR_N: '`cierto` si el primero es menor. Si alguno es `nan`, da `falso`.',
  MENOR_IG_N: '`cierto` si el primero es menor o igual. Si alguno es `nan`, da `falso`.',
  MAYOR_N: '`cierto` si el primero es mayor. Si alguno es `nan`, da `falso`.',
  MAYOR_IG_N: '`cierto` si el primero es mayor o igual. Si alguno es `nan`, da `falso`.',
  IGUAL_B: '`cierto` si los dos son `cierto` o los dos son `falso`.',
  texto_e: 'El número escrito en base diez.',
  texto_n: 'El número con las cifras justas para que al leerlo salga el mismo.',
  texto_b: '`cierto` o `falso`, como texto.',
  texto_t: 'El mismo texto.',
  abs_e: 'El número sin su signo. Para el programa con el menor `Ent`, que no tiene positivo.',
  abs_n: 'El número sin su signo.',
  min_e: 'El menor de los dos.',
  min_n: 'El menor de los dos. Si alguno es `nan`, `nan`.',
  max_e: 'El mayor de los dos.',
  max_n: 'El mayor de los dos. Si alguno es `nan`, `nan`.',
  global: 'El valor de una variable del nivel superior, que ya no cambia.',
  captura: 'La dirección de la celda de una variable de otra función, que esta se trajo al crearse.',
  estructura: 'Una estructura nueva, con sus campos en el orden de la declaración.',
  gasta: 'Gasta una unidad de presupuesto por esta vuelta. Si no queda, para el programa.',
  lee: 'Lee la celda. Otra función ha podido cambiarla.',
  guarda: 'Cambia lo que hay en la celda, y lo verán todas las funciones que la tengan.',
  escribe: 'Escribe una línea. Gasta presupuesto según lo larga que sea.',
  num: 'Pasa el entero a `Num`, redondeando si tiene más de 53 bits.',
  ent: 'Quita los decimales. Para el programa si es `nan` o no cabe en 64 bits.',
  raiz: 'La raíz cuadrada. De un número negativo sale `nan`.',
  suelo: 'El mayor número sin decimales que no lo pasa.',
};

const lista = (textos: readonly string[]): string => {
  const [ultimo = '', ...antes] = textos.toReversed();
  return antes.length === 0 ? ultimo : `${antes.reverse().join(', ')} y ${ultimo}`;
};

/** Los operandos de una `phi`, cada uno con el bloque del que viene. */
function porCaminos(funcion: FuncionIr, { operandos, vienen }: Instruccion): string {
  const caminos = operandos.map((operando, lugar) => {
    const desde = codigo(nombreDeBloque(funcion, vienen[lugar] ?? -1));
    return `${codigo(escribirOperando(funcion, operando))} si se llega desde ${desde}`;
  });
  // Las de Braun nacen vacías: se sabe que hacen falta antes de saber qué llega por cada camino.
  return caminos.length === 0 ? 'Todavía no se sabe qué le llega.' : `Vale ${lista(caminos)}.`;
}

/** `nombreDe` da el nombre de una función a partir de su nodo. */
export function glosar(
  funcion: FuncionIr,
  instruccion: Instruccion,
  nombreDe: (nodo: number) => string,
): string {
  const glosa = glosarSola(funcion, instruccion, nombreDe);
  return instruccion.segura && /para el programa/iu.test(glosa) ? `${glosa} Aquí no puede pasar.` : glosa;
}

function glosarSola(
  funcion: FuncionIr,
  instruccion: Instruccion,
  nombreDe: (nodo: number) => string,
): string {
  const { operacion, operandos, datos } = instruccion;
  const decir = (operando: Operando | undefined): string =>
    operando === undefined ? 'nada' : codigo(escribirOperando(funcion, operando));
  const [primero] = operandos;
  const [dato = 0] = datos;
  if (operacion === 'phi') return porCaminos(funcion, instruccion);
  if (operacion === 'copia') return `Lo mismo que vale ${decir(primero)}.`;
  if (operacion === 'celda')
    return `Pide memoria para una variable que comparten varias funciones y guarda en ella ${decir(primero)}.`;
  if (operacion === 'clausura')
    return operandos.length === 0
      ? `La función ${codigo(nombreDe(dato))} como valor.`
      : `La función ${codigo(nombreDe(dato))} como valor, con las celdas que usa: ${lista(operandos.map(decir))}.`;
  if (operacion === 'con')
    return `Una copia de ${decir(primero)} con otro valor en ${
      datos.length === 1 ? 'un campo' : `${datos.length} campos`
    }. La primera se queda como estaba.`;
  if (operacion === 'campo')
    return `El campo ${dato} de ${decir(primero)}, contando desde cero. Nada puede cambiarlo.`;
  if (operacion === 'llama') return `Llama a ${codigo(nombreDe(dato))} y espera a que vuelva.`;
  if (operacion === 'llama_valor')
    return `Llama a la función que hay en ${decir(primero)}. No se sabe cuál es hasta que se ejecuta.`;
  if (operacion === 'abre')
    return `Lo que costaba llamar a la función que se ha copiado aquí: una unidad de presupuesto y ${dato} niveles.`;
  if (operacion === 'cierra') return `Libera los ${dato} niveles de la función copiada.`;
  if (operacion === 'de_la_pila') return `Trae el valor de su hueco de la pila, el ${dato}.`;
  if (operacion === 'a_la_pila')
    return `Guarda ${decir(primero)} en el hueco ${dato} de la pila, porque no hay registro para él.`;
  return FIJAS[operacion];
}
