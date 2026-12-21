/** Los errores del analizador sintáctico. */
import { cambiar, codigo, errorEn, insertarDetras, rodear, type Arreglo, type ErrorDeL } from './errores.ts';
import { decirFicha, type Ficha } from './fichas.ts';
import { decirPosicion, tramoVacio, unirTramos, type Tramo } from './posicion.ts';

const error = errorEn('sintaxis');

/** Lo que se esperaba en un sitio: cómo se dice y cómo se escribe la construcción entera. */
export interface Esperado {
  /** «`=`», «el nombre de la función». */
  readonly que: string;
  /** «Una variable se declara con `sea x = 1;`». */
  readonly forma: string;
}

export const inesperado = ({ que, forma }: Esperado, ficha: Ficha): ErrorDeL =>
  error({
    codigo: 'inesperado',
    mensaje:
      ficha.clase === 'fin'
        ? `El programa se acaba y falta ${que}.`
        : `Aquí va ${que} y hay ${decirFicha(ficha)}.`,
    motivo: forma,
    sugerencia:
      ficha.clase === 'fin' ? `Escribe ${que} al final.` : `Pon ${que} antes de ${decirFicha(ficha)}.`,
    tramo: ficha.tramo,
  });

export const nombreReservado = (ficha: Ficha, { que }: Esperado): ErrorDeL =>
  error({
    codigo: 'nombre-reservado',
    mensaje: `${codigo(ficha.lexema)} es una palabra de L y no puede ser un nombre.`,
    motivo: `Aquí va ${que}. Las palabras reservadas ya tienen un significado, y L no sabría cuál de los dos usas.`,
    sugerencia: 'Elige otro nombre.',
    tramo: ficha.tramo,
  });

export const faltaPuntoYComa = (anterior: Ficha): ErrorDeL =>
  error({
    codigo: 'falta-punto-y-coma',
    mensaje: `Falta \`;\` después de ${decirFicha(anterior)}.`,
    motivo: 'Los saltos de línea no significan nada en L. Lo que separa una sentencia de otra es el `;`.',
    sugerencia: 'Ponlo al final de la sentencia.',
    tramo: tramoVacio(anterior.tramo.fin),
    arreglo: insertarDetras(anterior.tramo, ';', 'Poner `;`'),
  });

export const sobraPuntoYComa = (ficha: Ficha): ErrorDeL =>
  error({
    codigo: 'sobra-punto-y-coma',
    mensaje: 'Aquí sobra un `;`.',
    motivo: 'Lo que termina en `}` no lleva `;` detrás, y en L no hay sentencias vacías.',
    sugerencia: 'Bórralo.',
    tramo: ficha.tramo,
    arreglo: cambiar(ficha.tramo, '', 'Quitar el `;`'),
  });

const CIERRES = { '{': '}', '(': ')' } as const;

export function sinCerrar(abre: Ficha, simbolo: '{' | '(', llega: Ficha, anterior: Ficha): ErrorDeL {
  const cierre = CIERRES[simbolo];
  return error({
    codigo: 'sin-cerrar',
    mensaje:
      llega.clase === 'fin'
        ? `El programa se acaba y falta \`${cierre}\`.`
        : `Falta \`${cierre}\` antes de ${decirFicha(llega)}.`,
    motivo: `Cada \`${simbolo}\` necesita su \`${cierre}\`, y el de la ${decirPosicion(abre.tramo.inicio)} no lo tiene.`,
    sugerencia: `Pon \`${cierre}\` donde termina lo que abriste.`,
    tramo: tramoVacio(anterior.tramo.fin),
    relacionado: { tramo: abre.tramo, texto: `Este \`${simbolo}\` sigue abierto.` },
    arreglo: insertarDetras(anterior.tramo, simbolo === '{' ? '\n}' : ')', `Poner \`${cierre}\``),
  });
}

export const cierreDeMas = (ficha: Ficha): ErrorDeL =>
  error({
    codigo: 'cierre-de-mas',
    mensaje: `Este ${decirFicha(ficha)} no cierra nada.`,
    motivo: 'Todo lo que se había abierto antes ya está cerrado.',
    sugerencia: 'Bórralo, o busca más arriba dónde falta abrir.',
    tramo: ficha.tramo,
    arreglo: cambiar(ficha.tramo, '', `Quitar ${decirFicha(ficha)}`),
  });

export function faltaExpresion(ficha: Ficha, anterior: Ficha | null): ErrorDeL {
  const detras = anterior === null ? '' : ` después de ${decirFicha(anterior)}`;
  return error({
    codigo: 'falta-expresion',
    mensaje:
      ficha.clase === 'fin'
        ? `El programa se acaba y falta un valor${detras}.`
        : `Falta un valor${detras}, y hay ${decirFicha(ficha)}.`,
    motivo:
      'Aquí tiene que ir algo que valga algo: un número, un texto, un nombre, una operación o una llamada.',
    sugerencia: 'Escribe el valor que falta o quita lo que sobra.',
    tramo: ficha.tramo,
  });
}

export const dosValoresSeguidos = (anterior: Ficha, ficha: Ficha): ErrorDeL =>
  error({
    codigo: 'dos-valores-seguidos',
    mensaje: `Entre ${decirFicha(anterior)} y ${decirFicha(ficha)} falta algo.`,
    motivo: 'Dos valores seguidos no significan nada en L. Entre ellos va un operador, una coma o un `;`.',
    sugerencia: 'Si es una operación, escribe el operador. Si son dos sentencias, sepáralas con `;`.',
    tramo: unirTramos(anterior.tramo, ficha.tramo),
  });

export const comparacionEncadenada = (primero: string, segundo: string, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'comparacion-encadenada',
    mensaje: `${codigo(primero)} y ${codigo(segundo)} no se pueden encadenar.`,
    motivo:
      'En matemáticas `1 < x < 3` dice dos cosas a la vez. En C se admite y compara `x` y `3` con un cero o un uno, que casi nunca es lo que se quiere.',
    sugerencia: 'Escribe las dos comparaciones y únelas con `y`, como en `1 < x y x < 3`.',
    tramo,
  });

export const igualPorComparacion = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'igual-por-comparacion',
    mensaje: 'Aquí va una comparación, y `=` no compara.',
    motivo: 'Un solo `=` da valor a una variable y es una sentencia entera. Para comparar se escribe `==`.',
    sugerencia: 'Escribe `==`.',
    tramo,
    arreglo: cambiar(tramo, '=='),
  });

export const prefijoSinParentesis = (operador: string, tramo: Tramo, operacion: Tramo): ErrorDeL =>
  error({
    codigo: 'prefijo-sin-parentesis',
    mensaje: `Aquí ${codigo(operador)} necesita paréntesis.`,
    motivo: `${codigo(operador)} atrae a sus operandos con menos fuerza que el operador que tiene delante, así que no puede ir detrás de él.`,
    sugerencia: `Pon entre paréntesis lo que ${operador === 'no' ? 'niegas' : 'cambias de signo'}.`,
    tramo,
    arreglo: rodear(operacion, '(', ')', 'Poner los paréntesis'),
  });

export const llaveDeEstructura = (que: string, llave: Tramo, estructura: Tramo): ErrorDeL =>
  error({
    codigo: 'llave-de-estructura',
    mensaje: `Aquí la llave abre el bloque; si ${codigo(que)} es una estructura, ponla entre paréntesis.`,
    motivo:
      'En la condición de un `si` y en los límites de un `para`, la primera `{` empieza el bloque. Rust tiene la misma regla.',
    sugerencia: 'Rodea la estructura con paréntesis.',
    tramo: llave,
    arreglo: rodear(estructura, '(', ')', 'Poner los paréntesis'),
  });

export const campoNoCambia = (tramo: Tramo, arreglo: Arreglo | null): ErrorDeL =>
  error({
    codigo: 'campo-no-cambia',
    mensaje: 'Solo se puede dar valor a una variable, y esto no lo es.',
    motivo: 'Las estructuras de L no cambian: para tener otra `x` se hace una copia con `p con { x: 1.0 }`.',
    sugerencia: 'Guarda la copia en una variable: `p = p con { x: 1.0 };`.',
    tramo,
    arreglo,
  });

export const asignacionCompuesta = (operador: string, tramo: Tramo, nuevo: string): ErrorDeL =>
  error({
    codigo: 'asignacion-compuesta',
    mensaje: `L no tiene ${codigo(operador)}.`,
    motivo: 'Para dar valor a una variable solo hay `=`, y a su derecha va el cálculo entero.',
    sugerencia: `Escribe ${codigo(nuevo)}.`,
    tramo,
    arreglo: cambiar(tramo, nuevo),
  });

export const varFueraDeFuncion = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'var-fuera-de-funcion',
    mensaje: 'Fuera de las funciones no hay `var`.',
    motivo:
      'Lo que se declara en el nivel superior no cambia nunca. Así, aplicar una regla a una partícula no puede afectar a las demás.',
    sugerencia: 'Usa `sea`, o mete la variable en la función que la cambia.',
    tramo,
    arreglo: cambiar(tramo, 'sea'),
  });

export const fueraDeFuncion = (tramo: Tramo, arreglo: Arreglo | null): ErrorDeL =>
  error({
    codigo: 'fuera-de-funcion',
    mensaje: 'Esto tiene que ir dentro de una función.',
    motivo:
      'Fuera de las funciones solo se declara, con `sea`, `fn`, `regla` o `estructura`. Nada se ejecuta por estar ahí.',
    sugerencia: 'Escríbelo dentro de `fn principal() { … }`, que es la función que se ejecuta.',
    tramo,
    arreglo,
  });

export const funcionDentroDeFuncion = (nombre: string, cabecera: Tramo, cuerpo: Tramo): ErrorDeL =>
  error({
    codigo: 'funcion-dentro-de-funcion',
    mensaje: 'Dentro de una función, las demás se declaran con `sea`.',
    motivo:
      '`fn` con un nombre detrás solo existe fuera. Dentro, una función es un valor más, y se guarda en un nombre.',
    sugerencia: `Escribe \`sea ${nombre} = fn(…) { … };\`.`,
    tramo: cabecera,
    arreglo: {
      rotulo: 'Declararla con `sea`',
      cambios: [
        { tramo: cabecera, nuevo: `sea ${nombre} = fn` },
        { tramo: { inicio: cuerpo.fin, fin: cuerpo.fin }, nuevo: ';' },
      ],
    },
  });

export const palabraDeOtroLenguaje = (ficha: Ficha, enL: string): ErrorDeL =>
  error({
    codigo: 'palabra-de-otro-lenguaje',
    mensaje: `En L no existe ${codigo(ficha.lexema)}.`,
    motivo: `Lo que otros lenguajes llaman ${codigo(ficha.lexema)}, aquí es ${codigo(enL)}.`,
    sugerencia: `Escribe ${codigo(enL)}.`,
    tramo: ficha.tramo,
    arreglo: cambiar(ficha.tramo, enL),
  });

export const bucleSinFinal = (ficha: Ficha): ErrorDeL =>
  error({
    codigo: 'bucle-sin-final',
    mensaje: `L no tiene ${codigo(ficha.lexema)}.`,
    motivo:
      'Un bucle que sigue mientras se cumpla algo puede no acabar nunca, y en L todos los programas acaban.',
    sugerencia:
      'Usa `para` con las vueltas que hagan falta como mucho, y un `si` dentro: `para i en 0..100 { … }`.',
    tramo: ficha.tramo,
  });

export const rangoConFinal = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'rango-con-final',
    mensaje: 'En L el final de un rango nunca entra.',
    motivo: '`0..3` recorre 0, 1 y 2. Rust usa `..=` para que entre el último, y L no lo tiene.',
    sugerencia: 'Quita el `=` y suma uno al final: `0..4` recorre 0, 1, 2 y 3.',
    tramo,
  });

export const demasiadoAnidado = (limite: number, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'demasiado-anidado',
    mensaje: `Aquí hay más de ${limite} niveles, unos dentro de otros.`,
    motivo:
      'El analizador se llama a sí mismo en cada nivel. Sin un límite, un programa podría agotar la pila del propio compilador.',
    sugerencia: 'Guarda una parte en un nombre con `sea`, o llévala a otra función.',
    tramo,
  });

export const demasiados = (que: 'argumentos' | 'parámetros', limite: number, tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'demasiados',
    mensaje: `Aquí hay más de ${limite} ${que}.`,
    motivo: 'La máquina virtual guarda cuántos son en un solo byte.',
    sugerencia: 'Reúnelos en una estructura.',
    tramo,
  });
