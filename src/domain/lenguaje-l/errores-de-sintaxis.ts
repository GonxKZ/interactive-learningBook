/** Los errores del analizador sintáctico. */
import {
  cambiar,
  codigo,
  enumerar,
  errorEn,
  insertarDetras,
  rodear,
  type Arreglo,
  type ErrorDeL,
} from './errores.ts';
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

const estanSeparadas = (anterior: Ficha, ficha: Ficha): boolean =>
  ficha.clase === 'fin' || ficha.tramo.inicio.linea > anterior.tramo.fin.linea;

/**
 * Falta algo entre dos fichas. Si la segunda está en otra línea o es el final, el sitio está detrás de la
 * primera: señalar la línea siguiente mandaría a buscar donde no es.
 */
export function inesperado({ que, forma }: Esperado, anterior: Ficha, ficha: Ficha): ErrorDeL {
  const alFinal = ficha.clase === 'fin';
  const detras = `detrás de ${decirFicha(anterior)}`;
  return error({
    codigo: 'inesperado',
    motivo: forma,
    ...(estanSeparadas(anterior, ficha)
      ? {
          mensaje: alFinal ? `El programa se acaba y falta ${que}.` : `Falta ${que} ${detras}.`,
          sugerencia: `Escribe ${que} ${alFinal ? 'al final' : detras}.`,
          tramo: tramoVacio(anterior.tramo.fin),
        }
      : {
          mensaje: `Aquí va ${que} y hay ${decirFicha(ficha)}.`,
          sugerencia: `Pon ${que} antes de ${decirFicha(ficha)}.`,
          tramo: ficha.tramo,
        }),
  });
}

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

/** Uno o varios cierres seguidos que no cierran nada. */
export function cierreDeMas(primero: Ficha, ultimo: Ficha, cuantos: number): ErrorDeL {
  const tramo = unirTramos(primero.tramo, ultimo.tramo);
  return error({
    codigo: 'cierre-de-mas',
    mensaje:
      cuantos === 1
        ? `Este ${decirFicha(primero)} no cierra nada.`
        : `Estos ${cuantos} cierres no cierran nada.`,
    motivo: 'Todo lo que se había abierto antes ya está cerrado.',
    sugerencia: `${cuantos === 1 ? 'Bórralo' : 'Bórralos'}, o busca más arriba dónde falta abrir.`,
    tramo,
    arreglo: cambiar(tramo, '', cuantos === 1 ? `Quitar ${decirFicha(primero)}` : 'Quitarlos'),
  });
}

/**
 * Detrás de una función hay sentencias sueltas y después una `}` que no cierra nada: la función se ha cerrado
 * antes de donde se quería. Se dice una vez, y no una por cada cosa que ha quedado fuera.
 */
export const cierreAdelantado = (cierre: Tramo, laQueSobra: Tramo): ErrorDeL =>
  error({
    codigo: 'cierre-adelantado',
    mensaje: 'La función se acaba en esta `}`, y lo que viene detrás se queda fuera.',
    motivo: 'Fuera de las funciones solo se declara, y más abajo hay una `}` que ya no cierra nada.',
    sugerencia:
      'Cuenta las llaves de la función desde el principio: sobra una `}` o falta una `{`. Si debajo hay otra función, le falta la primera línea.',
    tramo: cierre,
    relacionado: { tramo: laQueSobra, texto: 'Esta `}` no cierra nada.' },
  });

/** `escribe("a"};`: se ha cerrado, pero con otro símbolo. */
export const cierreCambiado = (abre: Ficha, cierra: Ficha): ErrorDeL =>
  error({
    codigo: 'cierre-cambiado',
    mensaje: `Esto se abre con ${decirFicha(abre)} y se cierra con ${decirFicha(cierra)}.`,
    motivo: 'Un paréntesis se cierra con otro paréntesis, y una llave, con otra llave.',
    sugerencia: 'Escribe `)`.',
    tramo: cierra.tramo,
    relacionado: { tramo: abre.tramo, texto: 'Aquí se abre.' },
    arreglo: cambiar(cierra.tramo, ')'),
  });

export function faltaExpresion(ficha: Ficha, anterior: Ficha | null): ErrorDeL {
  const detras = anterior === null ? '' : ` después de ${decirFicha(anterior)}`;
  const separadas = anterior !== null && estanSeparadas(anterior, ficha);
  return error({
    codigo: 'falta-expresion',
    mensaje:
      ficha.clase === 'fin'
        ? `El programa se acaba y falta un valor${detras}.`
        : `Falta un valor${detras}${separadas ? '' : `, y hay ${decirFicha(ficha)}`}.`,
    motivo:
      'Aquí tiene que ir algo que valga algo: un número, un texto, un nombre, una operación o una llamada.',
    sugerencia: 'Escribe el valor que falta o quita lo que sobra.',
    tramo: separadas ? tramoVacio(anterior.tramo.fin) : ficha.tramo,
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

const PORQUE_SOBRA: Readonly<Partial<Record<Ficha['clase'], readonly [motivo: string, sugerencia: string]>>> =
  {
    ',': [
      'La coma separa los argumentos de una llamada, los parámetros y los campos, y aquí no hay ninguna lista abierta.',
      'Si declaras varias variables, cada una lleva su `sea` y su `;`. Para guardar varios valores juntos se usa una `estructura`.',
    ],
    '..': [
      'Un rango no es un valor: solo puede ir en un `para`, detrás de `en`.',
      'Escribe el bucle, como en `para i en 0..10 { … }`, o guarda los dos límites por separado.',
    ],
  };

/** Detrás de un valor hay algo que no es ni otro valor ni un operador. */
export function sobra(ficha: Ficha): ErrorDeL {
  const [motivo, sugerencia] = PORQUE_SOBRA[ficha.clase] ?? [
    'Detrás de un valor va un operador, o el `;` que termina la sentencia.',
    'Bórralo, o revisa lo que hay justo antes.',
  ];
  return error({
    codigo: 'sobra',
    mensaje: `Aquí sobra ${decirFicha(ficha)}.`,
    motivo,
    sugerencia,
    tramo: ficha.tramo,
  });
}

/** `a = b = 3;` y `f(a = 1)` fuera de una comparación. */
export const asignacionComoValor = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'asignacion-como-valor',
    mensaje: 'Aquí hace falta un valor, y dar valor a una variable no devuelve ninguno.',
    motivo: 'En C, `b = 3` vale 3 y se puede usar dentro de otra cosa. En L es una sentencia, y va sola.',
    sugerencia: 'Escribe cada asignación en su sentencia. Si querías comparar, usa `==`.',
    tramo,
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

const QUE_VA_FUERA = { estructura: 'Las estructuras', regla: 'Las reglas' } as const;

/** Una `estructura` o una `regla` escrita dentro de una función. */
export const declaracionDentroDeFuncion = (que: 'estructura' | 'regla', cabecera: Tramo): ErrorDeL =>
  error({
    codigo: 'declaracion-dentro-de-funcion',
    mensaje: `${QUE_VA_FUERA[que]} se declaran fuera de las funciones.`,
    motivo:
      'Dentro de una función solo hay sentencias. Lo que se declara fuera lo ve todo lo que viene después.',
    sugerencia: 'Llévala entera por encima de la función.',
    tramo: cabecera,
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

/** Una palabra a medias o con una letra cambiada: `devuel`, `fnn`. */
export const palabraMalEscrita = (ficha: Ficha, parecida: string): ErrorDeL =>
  error({
    codigo: 'palabra-mal-escrita',
    mensaje: `${codigo(ficha.lexema)} no existe.`,
    motivo: 'No es ninguna palabra de L, y en el programa no se declara nada que se llame así.',
    sugerencia: `¿Querías escribir ${codigo(parecida)}?`,
    tramo: ficha.tramo,
    arreglo: cambiar(ficha.tramo, parecida),
  });

/** Un tipo delante de lo que se declara, y la palabra con la que se declara en L. */
export interface TipoDelante {
  readonly tipo: string;
  readonly deQue: Ficha;
  /** Lo primero que hay escrito: el tipo, o la palabra que lleva delante en `const int x`. */
  readonly delante: Ficha;
  readonly enL: 'fn' | 'sea' | 'var';
}

/** `Ent x = 5;` o `int f(…)`: el tipo delante, como en C o en Java. */
export function tipoDelante({ tipo, deQue, delante, enL }: TipoDelante): ErrorDeL {
  const tramo = unirTramos(delante.tramo, deQue.tramo);
  const { lexema } = deQue;
  const esFuncion = enL === 'fn';
  const nuevo = `${enL} ${lexema}: ${tipo}`;
  const cabecera = tipo === 'Nada' ? `fn ${lexema}(…) { … }` : `fn ${lexema}(…) -> ${tipo} { … }`;
  return error({
    codigo: 'tipo-delante',
    mensaje: 'En L el tipo va detrás del nombre.',
    motivo: esFuncion
      ? 'Una función empieza por `fn`, y lo que devuelve se dice al final de su cabecera, detrás de `->`.'
      : 'Una variable empieza por `sea`, o por `var` si va a cambiar, y el tipo va detrás de `:`. Muchas veces ni hace falta.',
    sugerencia: `Escribe ${codigo(esFuncion ? cabecera : `${nuevo} = …;`)}.`,
    tramo,
    arreglo: esFuncion ? null : cambiar(tramo, nuevo),
  });
}

/** `fn f(n: Ent) Ent {` o `fn f(n: Ent): Ent {`. `escrito` es el `:`, o el hueco si no hay nada. */
export const faltaFlecha = (escrito: Tramo): ErrorDeL =>
  error({
    codigo: 'falta-flecha',
    mensaje: 'Delante de lo que devuelve una función va `->`.',
    motivo:
      'Detrás de los paréntesis va lo que devuelve la función. El `:` se pone con los nombres, para decir su tipo.',
    sugerencia: 'Escribe `->` entre el paréntesis y el tipo.',
    tramo: escrito,
    arreglo: cambiar(escrito, ' ->', 'Escribir `->`'),
  });

/** `for (int i = 0; i < 3; i++) {` y `para (i en 0..3) {`. */
export const bucleDeC = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'bucle-de-c',
    mensaje: 'El `para` de L se escribe sin paréntesis.',
    motivo: 'Solo sabe recorrer un rango de enteros de uno en uno, así que no lleva condición ni incremento.',
    sugerencia: 'Escribe la variable y los dos límites: `para i en 0..10 { … }` da diez vueltas, de 0 a 9.',
    tramo,
  });

/** `break;` y `continue;`. */
export const sinSalirDeUnBucle = (ficha: Ficha): ErrorDeL =>
  error({
    codigo: 'sin-salir-de-un-bucle',
    mensaje: `En L no existe ${codigo(ficha.lexema)}.`,
    motivo: 'Un `para` da todas sus vueltas enteras, salvo que un `devuelve` acabe la función.',
    sugerencia:
      ficha.lexema === 'break'
        ? 'Si la función solo hace ese bucle, sal con `devuelve`. Si no, guarda en un `var` si ya has terminado y míralo con un `si` en cada vuelta.'
        : 'Mete en un `si` lo que esa vuelta no tiene que hacer.',
    tramo: ficha.tramo,
  });

/** Lo que hay donde tenía que empezar una sentencia no puede empezar ninguna. */
export const noEmpiezaSentencia = (ficha: Ficha, anterior: Ficha | null): ErrorDeL =>
  error({
    codigo: 'no-empieza-sentencia',
    mensaje: `Aquí tenía que empezar una sentencia, y hay ${decirFicha(ficha)}.`,
    motivo:
      'Una sentencia empieza por `sea`, `var`, `si`, `para` o `devuelve`, por un nombre o por algo que valga algo.',
    sugerencia:
      anterior?.clase === ';'
        ? 'Bórralo. Si sigue lo que hay arriba, quita el `;` que lo termina.'
        : 'Bórralo, o escribe delante lo que falta.',
    tramo: ficha.tramo,
  });

export const sinoSinSi = (ficha: Ficha): ErrorDeL =>
  error({
    codigo: 'sino-sin-si',
    mensaje: `Este ${decirFicha(ficha)} no tiene un \`si\` delante.`,
    motivo: 'Un `sino` va detrás de la `}` de su `si`, sin nada en medio: `si a > 0 { … } sino { … }`.',
    sugerencia: 'Escribe el `si` que falta. Si está más arriba, quita lo que hay entre los dos.',
    tramo: ficha.tramo,
  });

/** `fn f() { {`: una llave escrita dos veces. */
export const llaveDeMas = (llave: Tramo): ErrorDeL =>
  error({
    codigo: 'llave-de-mas',
    mensaje: 'Aquí sobra una `{`.',
    motivo: 'No abre el bloque de nadie, y en el programa hay más `{` que `}`.',
    sugerencia: 'Bórrala.',
    tramo: llave,
    arreglo: cambiar(llave, '', 'Quitar `{`'),
  });

export const bloqueSinNada = (llave: Tramo): ErrorDeL =>
  error({
    codigo: 'bloque-suelto',
    mensaje: 'Aquí se abre un bloque que no es de nadie.',
    motivo:
      'En L las llaves van detrás de un `si`, de un `sino`, de un `para` o de la cabecera de una función.',
    sugerencia: 'Quita las dos llaves y deja lo de dentro. Si algún nombre se repite, cámbialo.',
    tramo: llave,
  });

/**
 * `si a > 0:` y `fn f():`, como en Python. Los dos puntos `sobran` si detrás está la `{`; se `cambian` por ella
 * si el bloque tiene su `}`, y si no, faltan las dos llaves.
 */
export const bloqueConDosPuntos = (tramo: Tramo, que: 'sobra' | 'cambia' | 'faltan-las-dos'): ErrorDeL =>
  error({
    codigo: 'bloque-con-dos-puntos',
    mensaje: 'En L un bloque no empieza con `:`.',
    motivo: 'Eso es de Python. Aquí las sentencias van entre `{` y `}`, y el sangrado no cuenta.',
    sugerencia: {
      sobra: 'Quita los dos puntos.',
      cambia: 'Escribe `{` en su lugar.',
      'faltan-las-dos': 'Escribe `{` en su lugar, y `}` donde termina el bloque.',
    }[que],
    tramo,
    arreglo: {
      sobra: cambiar(tramo, '', 'Quitar `:`'),
      cambia: cambiar(tramo, ' {', 'Escribir `{`'),
      'faltan-las-dos': null,
    }[que],
  });

/** `fn doble(n: Ent) = 2 * n;`, como en Kotlin y en Scala. */
export const bloqueConIgual = (tramo: Tramo, conLlave: boolean): ErrorDeL =>
  error({
    codigo: 'bloque-con-igual',
    mensaje: 'En L un bloque no empieza con `=`.',
    motivo: 'Lo que hace una función va entre `{` y `}`, y lo que contesta se dice con `devuelve`.',
    sugerencia: conLlave ? 'Quita el `=`.' : 'Escríbelo entre llaves, como en `{ devuelve 2 * n; }`.',
    tramo,
    arreglo: conLlave ? cambiar(tramo, '', 'Quitar `=`') : null,
  });

/** `P { x: 1.0, y }`: en Rust y en JavaScript basta con el nombre si hay una variable que se llama igual. */
export const faltaValorDelCampo = ({ lexema, tramo }: Ficha): ErrorDeL =>
  error({
    codigo: 'falta-valor-del-campo',
    mensaje: `Falta el valor del campo ${codigo(lexema)}.`,
    motivo:
      'Aquí cada campo lleva su nombre, `:` y su valor, aunque el valor sea una variable con el mismo nombre.',
    sugerencia: `Escribe ${codigo(`${lexema}: …`)} con lo que tiene que valer.`,
    tramo,
  });

/** `int main(void)`. */
export const sobraVoid = (tramo: Tramo): ErrorDeL =>
  error({
    codigo: 'sobra-void',
    mensaje: 'Una función que no recibe nada lleva los paréntesis vacíos.',
    motivo: 'En C se escribe `void` para decirlo. En L no hace falta.',
    sugerencia: 'Borra `void`.',
    tramo,
    arreglo: cambiar(tramo, '', 'Quitar `void`'),
  });

/** Un campo o un parámetro que no está escrito como `nombre: tipo`. */
export interface ElementoIncompleto {
  readonly le: 'en-otro-orden' | 'falta-el-tipo' | 'falta-el-nombre';
  readonly tramo: Tramo;
  readonly nombre: string;
  /** Si no se ha escrito ninguno, uno que sirve de ejemplo. */
  readonly tipo: string;
}

const comoEnL = ({ nombre, tipo }: ElementoIncompleto): string => `${nombre}: ${tipo}`;
/** Los que se nombran uno a uno. De los demás se dice cuántos son. */
const NOMBRADOS = 3;

function nombrarAlgunos(nombres: readonly string[]): string {
  const distintos = Array.from(new Set(nombres), codigo);
  if (distintos.length <= NOMBRADOS + 1) return enumerar(distintos);
  return `${distintos.slice(0, NOMBRADOS).join(', ')} y otros ${distintos.length - NOMBRADOS}`;
}

/** Los elementos de una lista a los que les pasa lo mismo. De todos se avisa una vez, en el primero. */
export function elementosIncompletos(
  clase: 'campo-declarado' | 'parametro',
  primero: ElementoIncompleto,
  otros: readonly ElementoIncompleto[],
): ErrorDeL {
  const { le, tramo, nombre, tipo } = primero;
  const todos = [primero, ...otros];
  const esUno = otros.length === 0;
  const que = clase === 'parametro' ? 'parámetro' : 'campo';
  switch (le) {
    case 'en-otro-orden':
      return error({
        codigo: 'tipo-delante',
        mensaje: 'En L el tipo va detrás del nombre.',
        motivo: 'Cada campo y cada parámetro se escriben con su nombre, `:` y su tipo.',
        sugerencia: `Escribe ${codigo(comoEnL(primero))}${esUno ? '' : ', y los demás igual'}.`,
        tramo,
        arreglo: {
          rotulo: esUno ? `Escribir ${codigo(comoEnL(primero))}` : `Cambiar los ${todos.length}`,
          cambios: todos.map((uno) => ({ tramo: uno.tramo, nuevo: comoEnL(uno) })),
        },
      });
    case 'falta-el-tipo': {
      const nombres = todos.map((uno) => uno.nombre);
      return error({
        codigo: 'falta-tipo',
        mensaje: `A ${nombrarAlgunos(nombres)} ${new Set(nombres).size === 1 ? 'le' : 'les'} falta el tipo.`,
        motivo:
          'En una variable lo pone L por ti. En los campos y en los parámetros hay que escribirlo siempre.',
        sugerencia: `Escribe ${codigo(comoEnL(primero))}, o el tipo que le toque${esUno ? '' : ', y lo mismo en los demás'}.`,
        tramo,
      });
    }
    case 'falta-el-nombre':
      return error({
        codigo: 'falta-nombre',
        mensaje: esUno ? `A este ${que} le falta el nombre.` : `A estos ${que}s les falta el nombre.`,
        motivo: `${codigo(nombre)} es un tipo. ${
          clase === 'parametro' ? 'Dentro de la función' : 'Para leerlo y para cambiarlo'
        } hace falta un nombre con el que llamarlo.`,
        sugerencia: `Escribe uno delante, como en ${codigo(`${NOMBRE_DE_EJEMPLO[clase]}: ${tipo}`)}${
          esUno ? '' : ', y otro distinto en cada uno de los demás'
        }.`,
        tramo,
      });
  }
}
const NOMBRE_DE_EJEMPLO = { parametro: 'n', 'campo-declarado': 'x' } as const;

/** Campos o parámetros separados con `;`, como en C. */
export const puntoYComaPorComa = (este: Ficha, otros: readonly Ficha[]): ErrorDeL =>
  error({
    codigo: 'punto-y-coma-por-coma',
    mensaje: 'Aquí va `,` y hay `;`.',
    motivo: 'Los campos y los parámetros se separan con `,`. El `;` solo termina sentencias.',
    sugerencia: otros.length === 0 ? 'Escribe `,`.' : 'Escribe `,` aquí y en los demás.',
    tramo: este.tramo,
    arreglo: {
      rotulo: otros.length === 0 ? 'Escribir `,`' : `Cambiar los ${otros.length + 1}`,
      cambios: [este, ...otros].map(({ tramo }) => ({ tramo, nuevo: ',' })),
    },
  });

/** Sentencias sueltas que acaban en una `}`: se ha borrado o se ha olvidado la primera línea de su función. */
export const faltaCabecera = (primera: Tramo, cierre: Tramo, puedeSerPrincipal: boolean): ErrorDeL =>
  error({
    codigo: 'falta-cabecera',
    mensaje: 'A esta función le falta la primera línea.',
    motivo: 'Fuera de las funciones solo se declara, y más abajo hay una `}` que no ha abierto nadie.',
    sugerencia: puedeSerPrincipal
      ? 'Escribe delante `fn principal() {`, o la cabecera que tenía.'
      : 'Escribe delante su cabecera, como en `fn suma(a: Ent, b: Ent) -> Ent {`.',
    tramo: primera,
    relacionado: { tramo: cierre, texto: 'Aquí se cierra.' },
    arreglo: puedeSerPrincipal
      ? {
          rotulo: 'Escribir `fn principal() {`',
          cambios: [{ tramo: tramoVacio(primera.inicio), nuevo: 'fn principal() {\n' }],
        }
      : null,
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
    mensaje: `Esto tiene más de ${limite} niveles.`,
    motivo:
      'Cada paréntesis, cada bloque, cada operación de una cadena y cada `sino si` suma un nivel al árbol del programa. Las etapas que lo recorren guardan en su pila los que tienen abiertos, y sin un límite la agotarían.',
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
