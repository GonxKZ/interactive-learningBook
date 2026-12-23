/**
 * Los programas que se pueden mirar en la mesa `lab02/cache`.
 *
 * Cada uno se cuenta de tres maneras que dicen lo mismo: el código en C que se lee en pantalla, los datos
 * que tiene en la memoria y la lista de accesos que hace a esos datos, en orden. Que las tres coinciden no
 * es una promesa: `pruebas/lab02/cache/` compila el código con GCC, graba sus accesos con Valgrind y los
 * compara uno a uno con los de aquí.
 *
 * Solo se cuentan los accesos a los datos del programa. Los contadores de los bucles y las sumas viven en
 * registros del procesador, que es donde los pone el compilador.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import { hexadecimal } from '../comun/palabras.ts';
import type { Acceso, TipoDeAcceso } from '../comun/cache.ts';

export type Programa =
  /** Suma una matriz entera, en el orden de las filas o en el de las columnas. */
  | {
      readonly tipo: 'sumar-matriz';
      readonly orden: 'filas' | 'columnas';
      readonly filas: number;
      readonly columnas: number;
    }
  /** Suma una lista entera saltando de `salto` en `salto`, con una pasada por cada resto. */
  | { readonly tipo: 'sumar-a-saltos'; readonly elementos: number; readonly salto: number }
  /** Suma solo un elemento de cada `cada`. */
  | { readonly tipo: 'sumar-uno-de-cada'; readonly elementos: number; readonly cada: number }
  | {
      readonly tipo: 'sumar-al-azar';
      readonly elementos: number;
      readonly lecturas: number;
      readonly semilla: number;
    }
  /** Lee en círculo unas pocas direcciones, todas a la misma distancia de la anterior. */
  | {
      readonly tipo: 'dar-vueltas';
      readonly cuantas: number;
      readonly separacion: number;
      readonly vueltas: number;
    }
  | {
      readonly tipo: 'seguir-punteros';
      readonly nodos: number;
      readonly bytesPorNodo: number;
      readonly semilla: number;
    }
  /** Acumula en una variable que vive en la memoria y luego lee otras dos que la echan de la caché. */
  | { readonly tipo: 'acumular'; readonly elementos: number }
  | { readonly tipo: 'multiplicar'; readonly lado: number; readonly bloque: number | null }
  | { readonly tipo: 'transponer'; readonly lado: number; readonly bloque: number | null }
  /** Lee los elementos que se digan de una lista, uno detrás de otro. */
  | { readonly tipo: 'leer-estos'; readonly elementos: number; readonly indices: readonly number[] };

export interface LineaDeCodigo {
  readonly texto: string;
  /** Qué hace, para quien aún no sabe leer C. */
  readonly explicacion: string;
}

/** Un dato del programa: una variable, un elemento de una lista o un puntero. */
export interface Celda {
  readonly nombre: string;
  readonly direccion: number;
  readonly bytes: number;
  /** Lo que vale al empezar. En un puntero, la dirección a la que apunta. */
  readonly valor: number;
  readonly esPuntero: boolean;
}

/** Qué hace el núcleo con el dato que lee, o de dónde saca el que escribe. */
export type Efecto =
  | 'sumar'
  | 'empezar-la-suma-en-el-dato'
  | 'guardar'
  | 'guardar-y-poner-la-suma-a-cero'
  | 'sumar-el-producto'
  | 'escribir-la-suma'
  | 'escribir-lo-guardado'
  | 'sumar-lo-guardado-al-dato';

export interface PasoDePrograma {
  readonly acceso: Acceso;
  /** Posición del dato en `celdas`. */
  readonly celda: number;
  readonly efecto: Efecto;
  /** Posición en `codigo` de la línea que hace este acceso. */
  readonly linea: number;
  /** Los accesos de una misma vuelta del bucle comparten número. */
  readonly vuelta: number;
}

export interface ProgramaPreparado {
  readonly codigo: readonly LineaDeCodigo[];
  readonly celdas: readonly Celda[];
  readonly pasos: readonly PasoDePrograma[];
  /** Qué hace cada vuelta, para decir «toca …»: «sumar la fila 3». */
  readonly tareas: readonly string[];
  /** Hasta dónde llegan sus datos, contando desde la dirección 0. */
  readonly bytes: number;
  /** Cómo se llama en el código la variable donde queda el resultado. */
  readonly resultado: 'suma' | 'x' | 'p' | 'el dato';
}

const LONG = 8;
const INT = 4;
const LINEA = 64;

const SUMA: LineaDeCodigo = {
  texto: 'long suma = 0;',
  explicacion:
    'La suma empieza en cero. El compilador la guarda en un registro del núcleo, fuera de la memoria.',
};

const bucle = (sangria: number, variable: string, limite: number, explicacion: string): LineaDeCodigo => ({
  texto: `${'  '.repeat(sangria)}for (int ${variable} = 0; ${variable} < ${limite}; ${variable}++)`,
  explicacion,
});

/** Un bucle de varias líneas, que en C se encierran entre llaves. */
const conLlave = ({ texto, explicacion }: LineaDeCodigo): LineaDeCodigo => ({
  texto: `${texto} {`,
  explicacion,
});

const cerrar = (sangria: number, variable: string): LineaDeCodigo => ({
  texto: `${'  '.repeat(sangria)}}`,
  explicacion: `Aquí acaba cada vuelta del bucle de \`${variable}\`.`,
});

const rango = (hasta: number, paso = 1, desde = 0): readonly number[] =>
  Array.from({ length: Math.ceil((hasta - desde) / paso) }, (_, vez) => desde + vez * paso);

/** Una lista `nombre[0]`, `nombre[1]`… en la que cada elemento vale su posición. */
function lista(nombre: string, elementos: number, bytes: number, direccion = 0): Celda[] {
  return rango(elementos).map((i) => ({
    nombre: `${nombre}[${i}]`,
    direccion: direccion + i * bytes,
    bytes,
    valor: i,
    esPuntero: false,
  }));
}

/** Una matriz por filas, como las guarda C. `a[2][3]` vale 23, para reconocerla allí donde aparezca. */
function matriz(
  nombre: string,
  filas: number,
  columnas: number,
  direccion = 0,
  valor = (fila: number, columna: number): number => 10 * fila + columna,
): Celda[] {
  return rango(filas).flatMap((fila) =>
    rango(columnas).map((columna) => ({
      nombre: `${nombre}[${fila}][${columna}]`,
      direccion: direccion + (fila * columnas + columna) * LONG,
      bytes: LONG,
      valor: valor(fila, columna),
      esPuntero: false,
    })),
  );
}

/** Convierte una lista de «qué dato, para qué, desde qué línea y en qué vuelta» en accesos. */
function pasosSobre(
  celdas: readonly Celda[],
  visitas: readonly (readonly [
    celda: number,
    efecto: Efecto,
    linea: number,
    vuelta: number,
    tipo?: TipoDeAcceso,
  ])[],
): PasoDePrograma[] {
  return visitas.flatMap(([celda, efecto, linea, vuelta, tipo = 'lectura']) => {
    const dato = celdas[celda];
    if (dato === undefined) return [];
    const { direccion, bytes } = dato;
    return [{ acceso: { tipo, direccion, bytes }, celda, efecto, linea, vuelta }];
  });
}

const hastaElFinal = (celdas: readonly Celda[]): number =>
  celdas.reduce((lejos, { direccion, bytes }) => Math.max(lejos, direccion + bytes), 0);

function sumarMatriz({
  orden,
  filas,
  columnas,
}: Extract<Programa, { tipo: 'sumar-matriz' }>): ProgramaPreparado {
  const porFilas = orden === 'filas';
  const [fuera, dentro] = porFilas ? [filas, columnas] : [columnas, filas];
  const celdas = matriz('a', filas, columnas);
  const deLaFila = bucle(
    porFilas ? 0 : 1,
    'f',
    filas,
    'Va pasando por todas las filas, de la primera a la última.',
  );
  const deLaColumna = bucle(
    porFilas ? 1 : 0,
    'c',
    columnas,
    'Va pasando por todas las columnas, de izquierda a derecha.',
  );
  return {
    codigo: [
      {
        texto: `long a[${filas}][${columnas}];`,
        explicacion: `Una matriz de ${filas} filas y ${columnas} columnas de números de 8 bytes. C guarda cada fila entera y detrás la siguiente.`,
      },
      SUMA,
      ...(porFilas ? [deLaFila, deLaColumna] : [deLaColumna, deLaFila]),
      { texto: '    suma += a[f][c];', explicacion: 'Lee un número de la matriz y lo suma.' },
    ],
    celdas,
    pasos: pasosSobre(
      celdas,
      rango(fuera).flatMap((lento) =>
        rango(dentro).map((rapido) => {
          const [fila, columna] = porFilas ? [lento, rapido] : [rapido, lento];
          return [fila * columnas + columna, 'sumar', 4, lento] as const;
        }),
      ),
    ),
    tareas: rango(fuera).map((lento) => `sumar la ${porFilas ? 'fila' : 'columna'} ${lento}`),
    bytes: hastaElFinal(celdas),
    resultado: 'suma',
  };
}

function sumarASaltos({
  elementos,
  salto,
}: Extract<Programa, { tipo: 'sumar-a-saltos' }>): ProgramaPreparado {
  const celdas = lista('a', elementos, LONG);
  return {
    codigo: [
      {
        texto: `long a[${elementos}];`,
        explicacion: `Una lista de ${elementos} números de 8 bytes, uno detrás de otro.`,
      },
      SUMA,
      bucle(0, 's', salto, `Hace ${salto} pasadas; cada una empieza un número más allá que la anterior.`),
      {
        texto: `  for (int i = s; i < ${elementos}; i += ${salto})`,
        explicacion: `En cada pasada lee uno de cada ${salto} números.`,
      },
      { texto: '    suma += a[i];', explicacion: 'Lee un número de la lista y lo suma.' },
    ],
    celdas,
    pasos: pasosSobre(
      celdas,
      rango(salto).flatMap((s) => rango(elementos, salto, s).map((i) => [i, 'sumar', 4, s] as const)),
    ),
    tareas: rango(salto).map((s) => `sumar uno de cada ${salto} desde \`a[${s}]\``),
    bytes: hastaElFinal(celdas),
    resultado: 'suma',
  };
}

function sumarUnoDeCada({
  elementos,
  cada,
}: Extract<Programa, { tipo: 'sumar-uno-de-cada' }>): ProgramaPreparado {
  const celdas = lista('a', elementos, INT);
  const porLinea = LINEA / INT;
  return {
    codigo: [
      {
        texto: `int a[${elementos}];`,
        explicacion: `Una lista de ${elementos} números de 4 bytes, uno detrás de otro.`,
      },
      SUMA,
      cada === 1
        ? bucle(0, 'i', elementos, 'Pasa por todos los números de la lista.')
        : {
            texto: `for (int i = 0; i < ${elementos}; i += ${cada})`,
            explicacion: `Avanza de ${cada} en ${cada}: de cada ${cada} números, lee uno.`,
          },
      { texto: '  suma += a[i];', explicacion: 'Lee un número de la lista y lo suma.' },
    ],
    celdas,
    pasos: pasosSobre(
      celdas,
      rango(elementos, cada).map((i) => [i, 'sumar', 3, Math.floor(i / porLinea)] as const),
    ),
    tareas: rango(elementos, porLinea).map((i) => `sumar los que hay desde \`a[${i}]\``),
    bytes: hastaElFinal(celdas),
    resultado: 'suma',
  };
}

function sumarAlAzar({
  elementos,
  lecturas,
  semilla,
}: Extract<Programa, { tipo: 'sumar-al-azar' }>): ProgramaPreparado {
  const celdas = lista('a', elementos, LONG);
  let azar = crearAzar(semilla);
  const visitas = rango(lecturas).map((vez) => {
    const tirada = tirarEntero(azar, 0, elementos - 1);
    azar = tirada.azar;
    return [tirada.valor, 'sumar', 3, vez] as const;
  });
  return {
    codigo: [
      {
        texto: `long a[${elementos}];`,
        explicacion: `Una lista de ${elementos} números de 8 bytes, uno detrás de otro.`,
      },
      SUMA,
      bucle(0, 'v', lecturas, `Lee ${lecturas} veces, sin importar si repite.`),
      {
        texto: `  suma += a[al_azar(${elementos})];`,
        explicacion: 'Elige un número cualquiera de la lista, lo lee y lo suma.',
      },
    ],
    celdas,
    pasos: pasosSobre(celdas, visitas),
    tareas: rango(lecturas).map((vez) => `hacer la lectura ${vez + 1}`),
    bytes: hastaElFinal(celdas),
    resultado: 'suma',
  };
}

function darVueltas({
  cuantas,
  separacion,
  vueltas,
}: Extract<Programa, { tipo: 'dar-vueltas' }>): ProgramaPreparado {
  const celdas = rango(cuantas).map((i) => ({
    nombre: `a[${i * separacion}]`,
    direccion: i * separacion,
    bytes: 1,
    valor: i + 1,
    esPuntero: false,
  }));
  return {
    codigo: [
      {
        texto: `char a[${cuantas * separacion}];`,
        explicacion: `Una lista de ${cuantas * separacion} bytes, de los que solo se van a leer ${cuantas}.`,
      },
      SUMA,
      bucle(0, 'v', vueltas, `Repite ${vueltas} veces la misma ronda.`),
      bucle(1, 'i', cuantas, `En cada ronda lee ${cuantas} bytes.`),
      {
        texto: `    suma += a[i * ${separacion}];`,
        explicacion: `Lee un byte que está ${separacion} bytes más allá que el anterior.`,
      },
    ],
    celdas,
    pasos: pasosSobre(
      celdas,
      rango(vueltas).flatMap((vuelta) => rango(cuantas).map((i) => [i, 'sumar', 4, vuelta] as const)),
    ),
    tareas: rango(vueltas).map((vuelta) => `dar la vuelta ${vuelta + 1}`),
    bytes: hastaElFinal(celdas),
    resultado: 'suma',
  };
}

/**
 * A quién apunta cada nodo: un solo círculo que pasa por todos, en un orden cualquiera. Es el algoritmo de
 * Sattolo, que se distingue de barajar en que nunca deja un nodo en su sitio.
 */
export function circuloAlAzar(nodos: number, semilla: number): readonly number[] {
  const siguiente = [...rango(nodos)];
  let azar = crearAzar(semilla);
  for (let ultimo = nodos - 1; ultimo > 0; ultimo -= 1) {
    const tirada = tirarEntero(azar, 0, ultimo - 1);
    azar = tirada.azar;
    const [uno = 0, otro = 0] = [siguiente[ultimo], siguiente[tirada.valor]];
    siguiente[ultimo] = otro;
    siguiente[tirada.valor] = uno;
  }
  return siguiente;
}

function seguirPunteros({
  nodos,
  bytesPorNodo,
  semilla,
}: Extract<Programa, { tipo: 'seguir-punteros' }>): ProgramaPreparado {
  const siguiente = circuloAlAzar(nodos, semilla);
  const celdas = siguiente.map((destino, nodo) => ({
    nombre: `n[${nodo}].siguiente`,
    direccion: nodo * bytesPorNodo,
    bytes: LONG,
    valor: destino * bytesPorNodo,
    esPuntero: true,
  }));
  const camino = rango(nodos - 1).reduce<number[]>(
    (hasta, _) => [...hasta, siguiente[hasta.at(-1) ?? 0] ?? 0],
    [0],
  );
  const relleno = bytesPorNodo === LONG ? '' : ` char resto[${bytesPorNodo - LONG}];`;
  return {
    codigo: [
      {
        texto: `struct nodo { struct nodo *siguiente;${relleno} } n[${nodos}];`,
        explicacion:
          `Son ${nodos} nodos de ${bytesPorNodo} bytes seguidos en la memoria. Cada uno guarda la dirección de ` +
          'otro, el que va detrás en la cadena, que puede estar en cualquier sitio.',
      },
      {
        texto: 'struct nodo *p = n;',
        explicacion: 'El puntero `p` guarda una dirección, y empieza en la del primer nodo.',
      },
      bucle(0, 'v', nodos, 'Da tantos pasos como nodos hay, así que pasa por todos.'),
      {
        texto: '  p = p->siguiente;',
        explicacion:
          'Va a la dirección que guarda `p` y lee allí cuál es la siguiente. Hasta que no llega ese dato no sabe adónde ir.',
      },
    ],
    celdas,
    pasos: pasosSobre(
      celdas,
      camino.map((nodo, vuelta) => [nodo, 'guardar', 3, vuelta] as const),
    ),
    tareas: camino.map((nodo) => `visitar el nodo ${nodo}`),
    bytes: hastaElFinal(celdas),
    resultado: 'p',
  };
}

function acumular({ elementos }: Extract<Programa, { tipo: 'acumular' }>): ProgramaPreparado {
  // `total` está sola en la línea 0, `a` empieza en la 1 y `b` y `c` caen en líneas pares, como `total`.
  const lineasDeA = Math.ceil((elementos * LONG) / LINEA);
  const primeraPar = 2 * Math.ceil((1 + lineasDeA) / 2);
  const suelta = (nombre: string, linea: number, valor: number): Celda => ({
    nombre,
    direccion: linea * LINEA,
    bytes: LONG,
    valor,
    esPuntero: false,
  });
  const celdas = [
    suelta('total', 0, 0),
    ...lista('a', elementos, LONG, LINEA).map((celda, i) => ({ ...celda, valor: i + 1 })),
    suelta('b', primeraPar, 50),
    suelta('c', primeraPar + 2, 60),
  ];
  return {
    codigo: [
      {
        texto: 'volatile long total = 0;',
        explicacion:
          'El total empieza en cero. Con `volatile`, el compilador tiene que leerlo y escribirlo cada vez, sin guardárselo en un registro.',
      },
      {
        texto: `long a[${elementos}], b, c;`,
        explicacion: `Una lista de ${elementos} números de 8 bytes y otros dos sueltos, cada uno en su propia línea de memoria.`,
      },
      bucle(0, 'i', elementos, 'Pasa por todos los números de la lista.'),
      {
        texto: '  total += a[i];',
        explicacion: 'Lee un número de la lista, lee el total, los suma y vuelve a escribir el total.',
      },
      { texto: 'long x = b;', explicacion: 'Lee otro dato, que no tiene nada que ver con la suma.' },
      { texto: 'x = c;', explicacion: 'Y otro más.' },
    ],
    celdas,
    pasos: pasosSobre(celdas, [
      ...rango(elementos).flatMap(
        (i) =>
          [
            [1 + i, 'guardar', 3, i],
            [0, 'empezar-la-suma-en-el-dato', 3, i],
            [0, 'sumar-lo-guardado-al-dato', 3, i, 'escritura'],
          ] as const,
      ),
      [1 + elementos, 'guardar', 4, elementos],
      [2 + elementos, 'guardar', 5, elementos],
    ]),
    tareas: [...rango(elementos).map((i) => `sumar \`a[${i}]\` al total`), 'leer `b` y `c`'],
    bytes: hastaElFinal(celdas),
    resultado: 'x',
  };
}

function multiplicar({ lado, bloque }: Extract<Programa, { tipo: 'multiplicar' }>): ProgramaPreparado {
  const bytesPorMatriz = lado * lado * LONG;
  const celdas = [
    ...matriz('a', lado, lado, 0, (fila, columna) => fila + columna),
    ...matriz('b', lado, lado, bytesPorMatriz, (fila, columna) => (fila === columna ? 2 : 0)),
    ...matriz('c', lado, lado, 2 * bytesPorMatriz, () => 0),
  ];
  const [A, B, C] = [0, lado * lado, 2 * lado * lado];
  const paso = bloque ?? lado;
  const trozos = rango(lado, paso);
  const linea =
    bloque === null ? { leeC: 4, producto: 5, escribeC: 6 } : { leeC: 5, producto: 7, escribeC: 8 };
  const tareas: string[] = [];
  const visitas = trozos.flatMap((kk) =>
    trozos.flatMap((jj) =>
      rango(lado).flatMap((i) =>
        rango(Math.min(jj + paso, lado), 1, jj).flatMap((j) => {
          const deEsta = tareas.length;
          tareas.push(`${bloque === null ? 'calcular' : 'avanzar en'} \`c[${i}][${j}]\``);
          const productos = rango(Math.min(kk + paso, lado), 1, kk).flatMap((k, vez) => {
            const alEmpezar = bloque === null && vez === 0;
            return [
              [
                A + i * lado + k,
                alEmpezar ? 'guardar-y-poner-la-suma-a-cero' : 'guardar',
                linea.producto,
                deEsta,
              ],
              [B + k * lado + j, 'sumar-el-producto', linea.producto, deEsta],
            ] as const;
          });
          const enC = C + i * lado + j;
          return [
            ...(bloque === null ? [] : [[enC, 'empezar-la-suma-en-el-dato', linea.leeC, deEsta] as const]),
            ...productos,
            [enC, 'escribir-la-suma', linea.escribeC, deEsta, 'escritura'] as const,
          ];
        }),
      ),
    ),
  );
  const declaracion: LineaDeCodigo = {
    texto: `double a[${lado}][${lado}], b[${lado}][${lado}], c[${lado}][${lado}];`,
    explicacion: `Tres matrices de ${lado} por ${lado} números de 8 bytes, una detrás de otra en la memoria.`,
  };
  const producto = (sangria: number): LineaDeCodigo => ({
    texto: `${'  '.repeat(sangria)}suma += a[i][k] * b[k][j];`,
    explicacion: 'Multiplica un número de la fila de `a` por otro de la columna de `b` y suma el producto.',
  });
  const guardar = (sangria: number): LineaDeCodigo => ({
    texto: `${'  '.repeat(sangria)}c[i][j] = suma;`,
    explicacion: 'Escribe el resultado en su sitio de `c`.',
  });
  return {
    codigo:
      bloque === null
        ? [
            declaracion,
            bucle(0, 'i', lado, 'Cada vuelta calcula una fila del resultado.'),
            conLlave(bucle(1, 'j', lado, 'Cada vuelta calcula un número del resultado.')),
            {
              texto: '    double suma = 0;',
              explicacion: 'La suma de ese número empieza en cero, en un registro.',
            },
            bucle(2, 'k', lado, 'Recorre a la vez una fila de `a` y una columna de `b`.'),
            producto(3),
            guardar(2),
            cerrar(1, 'j'),
          ]
        : [
            declaracion,
            {
              texto: `for (int kk = 0; kk < ${lado}; kk += ${bloque})`,
              explicacion: `Parte las filas de \`b\` en franjas de ${bloque}.`,
            },
            {
              texto: `  for (int jj = 0; jj < ${lado}; jj += ${bloque})`,
              explicacion: `Y las columnas también, así que trabaja con un bloque de \`b\` de ${bloque} por ${bloque} cada vez.`,
            },
            bucle(2, 'i', lado, 'Usa ese bloque con todas las filas de `a` antes de pasar al siguiente.'),
            {
              texto: `      for (int j = jj; j < jj + ${bloque}; j++) {`,
              explicacion: 'Recorre las columnas del bloque.',
            },
            {
              texto: '        double suma = c[i][j];',
              explicacion: 'Sigue la suma donde la dejó el bloque anterior.',
            },
            {
              texto: `        for (int k = kk; k < kk + ${bloque}; k++)`,
              explicacion: 'Recorre las filas del bloque.',
            },
            producto(5),
            guardar(4),
            cerrar(3, 'j'),
          ],
    celdas,
    pasos: pasosSobre(celdas, visitas),
    tareas,
    bytes: hastaElFinal(celdas),
    resultado: 'suma',
  };
}

function transponer({ lado, bloque }: Extract<Programa, { tipo: 'transponer' }>): ProgramaPreparado {
  const celdas = [...matriz('a', lado, lado), ...matriz('b', lado, lado, lado * lado * LONG, () => 0)];
  const paso = bloque ?? lado;
  const trozos = rango(lado, paso);
  const linea = bloque === null ? 3 : 5;
  const visitas = trozos.flatMap((ff, franja) =>
    trozos.flatMap((cc, trozo) =>
      rango(Math.min(ff + paso, lado), 1, ff).flatMap((f) =>
        rango(Math.min(cc + paso, lado), 1, cc).flatMap((c) => {
          const vuelta = bloque === null ? f : franja * trozos.length + trozo;
          return [
            [f * lado + c, 'guardar', linea, vuelta],
            [lado * lado + c * lado + f, 'escribir-lo-guardado', linea, vuelta, 'escritura'],
          ] as const;
        }),
      ),
    ),
  );
  const copia = (sangria: number): LineaDeCodigo => ({
    texto: `${'  '.repeat(sangria)}b[c][f] = a[f][c];`,
    explicacion: 'Lee un número de `a` y lo escribe en `b` con la fila y la columna cambiadas.',
  });
  return {
    codigo: [
      {
        texto: `long a[${lado}][${lado}], b[${lado}][${lado}];`,
        explicacion: `Dos matrices de ${lado} por ${lado} números de 8 bytes, una detrás de otra en la memoria.`,
      },
      ...(bloque === null
        ? [
            bucle(0, 'f', lado, 'Recorre las filas de `a`, que serán las columnas de `b`.'),
            bucle(1, 'c', lado, 'Recorre las columnas de `a`, que serán las filas de `b`.'),
            copia(2),
          ]
        : [
            {
              texto: `for (int ff = 0; ff < ${lado}; ff += ${bloque})`,
              explicacion: `Avanza de ${bloque} en ${bloque} filas.`,
            },
            {
              texto: `  for (int cc = 0; cc < ${lado}; cc += ${bloque})`,
              explicacion: `Y de ${bloque} en ${bloque} columnas: cada pareja es una tesela de ${bloque} por ${bloque}.`,
            },
            {
              texto: `    for (int f = ff; f < ff + ${bloque}; f++)`,
              explicacion: 'Recorre las filas de la tesela.',
            },
            {
              texto: `      for (int c = cc; c < cc + ${bloque}; c++)`,
              explicacion: 'Recorre las columnas de la tesela.',
            },
            copia(4),
          ]),
    ],
    celdas,
    pasos: pasosSobre(celdas, visitas),
    tareas:
      bloque === null
        ? rango(lado).map((f) => `copiar la fila ${f}`)
        : rango(trozos.length ** 2).map((tesela) => `copiar la tesela ${tesela + 1}`),
    bytes: hastaElFinal(celdas),
    resultado: 'el dato',
  };
}

function leerEstos({ elementos, indices }: Extract<Programa, { tipo: 'leer-estos' }>): ProgramaPreparado {
  const celdas = lista('a', elementos, LONG);
  return {
    codigo: [
      {
        texto: `long a[${elementos}];`,
        explicacion: `Una lista de ${elementos} números de 8 bytes, uno detrás de otro.`,
      },
      ...indices.map((i, vez) => ({
        texto: `${vez === 0 ? 'long ' : ''}x = a[${i}];`,
        explicacion: `Lee el elemento ${i}, que está en la dirección ${hexadecimal(i * LONG, 3)}.`,
      })),
    ],
    celdas,
    pasos: pasosSobre(
      celdas,
      indices.map((i, vez) => [i, 'guardar', 1 + vez, vez] as const),
    ),
    tareas: indices.map((i) => `leer \`a[${i}]\``),
    bytes: hastaElFinal(celdas),
    resultado: 'x',
  };
}

function preparar(programa: Programa): ProgramaPreparado {
  switch (programa.tipo) {
    case 'sumar-matriz':
      return sumarMatriz(programa);
    case 'sumar-a-saltos':
      return sumarASaltos(programa);
    case 'sumar-uno-de-cada':
      return sumarUnoDeCada(programa);
    case 'sumar-al-azar':
      return sumarAlAzar(programa);
    case 'dar-vueltas':
      return darVueltas(programa);
    case 'seguir-punteros':
      return seguirPunteros(programa);
    case 'acumular':
      return acumular(programa);
    case 'multiplicar':
      return multiplicar(programa);
    case 'transponer':
      return transponer(programa);
    case 'leer-estos':
      return leerEstos(programa);
  }
}

const yaPreparados = new WeakMap<Programa, ProgramaPreparado>();

/** El código, los datos y los accesos de un programa. Se calculan una vez por programa. */
export function prepararPrograma(programa: Programa): ProgramaPreparado {
  const conocido = yaPreparados.get(programa);
  if (conocido !== undefined) return conocido;
  const preparado = preparar(programa);
  yaPreparados.set(programa, preparado);
  return preparado;
}
