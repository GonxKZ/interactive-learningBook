/** Qué hace cada instrucción de la máquina de pila, sin saber todavía con qué valores. */
import type { NombreDeInstruccion } from '../bytecode.ts';
import { codigo } from '../errores.ts';

const CON_LOS_DOS = (hace: string): string => `Saca los dos valores de encima y ${hace}.`;

const FIJAS: Readonly<Partial<Record<NombreDeInstruccion, string>>> = {
  CIERTO: 'Pone `cierto` en la pila.',
  FALSO: 'Pone `falso` en la pila.',
  NADA: 'Pone `nada`, que es lo que devuelve una función sin resultado.',
  CIERRA_CAPTURA: 'Muda la variable de encima a su celda, porque otra función todavía la usa.',
  SUMA_E: CON_LOS_DOS('los suma. Si no cabe en 64 bits, el programa se para'),
  RESTA_E: CON_LOS_DOS('resta el segundo del primero. Si no cabe en 64 bits, el programa se para'),
  MUL_E: CON_LOS_DOS('los multiplica. Si no cabe en 64 bits, el programa se para'),
  DIV_E: CON_LOS_DOS('divide el primero entre el segundo. Si el segundo es cero, el programa se para'),
  MOD_E: CON_LOS_DOS('deja el resto de dividirlos. Si el segundo es cero, el programa se para'),
  NEG_E: 'Cambia el signo del entero de encima.',
  SUMA_N: CON_LOS_DOS('los suma'),
  RESTA_N: CON_LOS_DOS('resta el segundo del primero'),
  MUL_N: CON_LOS_DOS('los multiplica'),
  DIV_N: CON_LOS_DOS('divide el primero entre el segundo'),
  MOD_N: CON_LOS_DOS('deja el resto de dividirlos'),
  NEG_N: 'Cambia el signo del número de encima.',
  UNE: CON_LOS_DOS('deja un texto nuevo con uno detrás del otro'),
  NO: 'Cambia `cierto` por `falso`, y al revés.',
  VUELTA: 'Vuelve atrás, a mirar si toca otra vuelta.',
  GASTA: 'Gasta una unidad de presupuesto. Si no queda, el programa se para.',
  COPIA: 'Hace otra estructura igual que la de encima y la pone en su lugar.',
  DEVUELVE: 'Acaba la función. El valor de encima se queda y lo demás de la función se tira.',
  SACA: 'Tira el valor de encima.',
};
const COMPARA: Readonly<Record<string, string>> = {
  IGUAL: 'son iguales',
  MENOR: 'el primero es menor',
  MENOR_IG: 'el primero es menor o igual',
  MAYOR: 'el primero es mayor',
  MAYOR_IG: 'el primero es mayor o igual',
};

const cuantos = (numero: string, que: string): string => {
  if (numero === '1') return `un ${que}`;
  return `${numero === '0' ? 'ningún' : numero} ${que}${numero === '0' ? '' : que.endsWith('r') ? 'es' : 's'}`;
};

interface Dicho {
  /** El primer operando, escrito como código. */
  readonly que: string;
  readonly byte: string;
  readonly primero: string;
  readonly segundo: string;
}
const CON_OPERANDOS: Readonly<Partial<Record<NombreDeInstruccion, (dicho: Dicho) => string>>> = {
  CONST: ({ que }) => `Pone ${que} en la pila.`,
  LOCAL_CARGA: ({ que }) => `Copia encima de la pila lo que vale ${que}.`,
  GLOBAL_CARGA: ({ que }) => `Copia encima de la pila lo que vale ${que}.`,
  CAPTURA_CARGA: ({ que }) => `Busca ${que} en su celda y deja encima lo que vale.`,
  LOCAL_GUARDA: ({ que }) => `Saca el valor de encima y lo guarda en ${que}.`,
  CAPTURA_GUARDA: ({ que }) => `Saca el valor de encima y lo guarda en la celda de ${que}.`,
  SALTA: ({ byte }) => `Sigue por el byte ${byte}.`,
  SALTA_SI_FALSO: ({ byte }) => `Saca el valor de encima y, si es \`falso\`, sigue por el byte ${byte}.`,
  SALTA_SI_FALSO_QUEDA: ({ byte }) =>
    `Si el valor de encima es \`falso\`, lo deja y sigue por el byte ${byte}. Si no, lo tira.`,
  SALTA_SI_CIERTO_QUEDA: ({ byte }) =>
    `Si el valor de encima es \`cierto\`, lo deja y sigue por el byte ${byte}. Si no, lo tira.`,
  NUEVO: ({ que }) => `Hace un ${que} con los valores de encima.`,
  FIJA: ({ que }) => `Saca el valor de encima y lo pone en ${que}, en la estructura que hay debajo.`,
  CAMPO: ({ que }) => `Cambia la estructura de encima por lo que tiene en ${que}.`,
  CLAUSURA: ({ que }) => `Pone en la pila la función ${que}, con las variables que se lleva.`,
  LLAMA: ({ primero }) =>
    `Llama a la función que hay ${
      primero === '0'
        ? 'encima de la pila'
        : `debajo de ${primero === '1' ? 'su argumento' : `sus ${primero} argumentos`}`
    }.`,
  NATIVA: ({ que, segundo }) =>
    `Llama a ${que}, que ya viene con L, con ${cuantos(segundo, 'valor')} de la pila.`,
};

/** Las variables que pone el compilador, como «el contador del bucle», no están en el programa: no se escriben como código. */
const nombrar = (que: string): string => (/^\p{L}+ \p{L}/u.test(que) ? que : codigo(que));

/** `dice` es lo que significa cada operando: la constante, el nombre de la variable, el byte al que salta. */
export function glosarPila(nombre: NombreDeInstruccion, dice: readonly string[]): string {
  const fija = FIJAS[nombre];
  if (fija !== undefined) return fija;
  const [primero = '', segundo = ''] = dice;
  const compara = COMPARA[nombre.replace(/_[ENBT]$/u, '')];
  if (compara !== undefined) return CON_LOS_DOS(`deja \`cierto\` si ${compara}`);
  const conOperandos = CON_OPERANDOS[nombre];
  if (conOperandos === undefined) throw new RangeError(`No hay glosa para \`${nombre}\`.`);
  return conOperandos({ que: nombrar(primero), byte: primero.replace(/^a /u, ''), primero, segundo });
}
