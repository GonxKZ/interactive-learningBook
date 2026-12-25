/**
 * `1 + 2 * 3` dos veces. Al fondo, el árbol, con cada nodo puesto justo encima de la instrucción en la que se convierte:
 * por eso se inclina hacia la derecha, porque un nodo se escribe cuando sus dos lados ya lo están. Debajo, los once
 * bytes. Delante, la tabla de constantes, a la que apuntan los operandos, y la pila, que sube como una escalera.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, enFila, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** En el orden en que quedan en la lista. La columna es la de su primer byte. */
const INSTRUCCIONES = [
  { nodo: 'nodo-uno', signo: '1', pieza: 'carga-uno', byte: 0, bytes: ['CONST', '0', '0'], alto: 2 },
  { nodo: 'nodo-dos', signo: '2', pieza: 'carga-dos', byte: 3, bytes: ['CONST', '1', '0'], alto: 2 },
  { nodo: 'nodo-tres', signo: '3', pieza: 'carga-tres', byte: 6, bytes: ['CONST', '2', '0'], alto: 2 },
  { nodo: 'nodo-producto', signo: '*', pieza: 'mul', byte: 9, bytes: ['MUL_E'], alto: 5 },
  { nodo: 'nodo-suma', signo: '+', pieza: 'sum', byte: 10, bytes: ['SUMA_E'], alto: 8 },
] as const;
type Nodo = (typeof INSTRUCCIONES)[number]['nodo'];
const HILOS: readonly (readonly [de: Nodo, a: Nodo])[] = [
  ['nodo-dos', 'nodo-producto'],
  ['nodo-tres', 'nodo-producto'],
  ['nodo-uno', 'nodo-suma'],
  ['nodo-producto', 'nodo-suma'],
];
const CONSTANTES = ['1', '2', '3'] as const;

export interface Estado {
  /** Cuántas instrucciones lleva escritas el compilador. */
  readonly escritas: number;
  /** El nodo o la instrucción de la que se habla. */
  readonly habla?: string;
  /** La pila de operandos, con lo de más abajo primero. */
  readonly pila: readonly string[];
}

const ANTES_DEL_PRODUCTO: Estado = { escritas: 5, pila: ['1', '2', '3'] };
export const REPOSO: Estado = ANTES_DEL_PRODUCTO;
const escribir = (escritas: number, habla: string): Estado => ({ escritas, habla, pila: [] });
const ejecutar = (habla: string, ...pila: readonly string[]): Estado => ({ escritas: 5, habla, pila });
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  compilar: [
    escribir(0, 'nodo-suma'),
    escribir(0, 'nodo-uno'),
    escribir(1, 'carga-uno'),
    escribir(1, 'nodo-producto'),
    escribir(1, 'nodo-dos'),
    escribir(2, 'carga-dos'),
    escribir(2, 'nodo-tres'),
    escribir(3, 'carga-tres'),
    escribir(4, 'mul'),
    escribir(5, 'sum'),
  ],
  ejecutar: [
    ejecutar('carga-uno', '1'),
    ejecutar('carga-dos', '1', '2'),
    ejecutar('carga-tres', '1', '2', '3'),
    ejecutar('pila', '1', '2', '3'),
    ejecutar('mul', '1', '6'),
    ejecutar('sum', '7'),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const BYTE = 4.4;
const enElByte = (n: number): number => (n - 5) * BYTE;
const DETRAS = -4.9;
const DELANTE = 6.6;
const RADIO = 1.6;

/**
 * El nodo queda encima del centro de su instrucción, y más atrás cuanto más alto está. Así la sombra de sus ramas no cae
 * en los números de los otros.
 */
const sitioDe = (cual: Nodo): V3 => {
  const suya = INSTRUCCIONES.find(({ nodo }) => nodo === cual) ?? INSTRUCCIONES[0];
  return [enElByte(suya.byte + (suya.bytes.length - 1) / 2), suya.alto, DETRAS - (suya.alto - 2) * 0.43];
};

/** Al despiezarla sube todo lo que va encima de una mesa, a la vez, para que ningún hilo se suelte. */
const SUBE = { aparte: [0, 1.4, 0], turno: 0.4 } as const;

function arbol({ escritas, habla }: Estado): readonly Solido[] {
  const nodos = INSTRUCCIONES.flatMap(({ nodo, signo, pieza }, i): readonly Solido[] => {
    const [x, y, z] = sitioDe(nodo);
    const hoja = i < 3;
    return [
      caja(`poste-${nodo}`, 'arbol', [x, 0, z], [0.3, y, 0.3], 'carton', { ...SUBE, tono: -0.3 }),
      {
        id: nodo,
        pieza: nodo,
        forma: 'cilindro',
        en: [x, y, z],
        mide: [2 * RADIO, 0.6, 2 * RADIO],
        material: hoja ? 'papel' : 'carton',
        luz: habla === nodo ? 1 : habla === pieza || (habla !== undefined && i < escritas) ? 0.3 : 0,
        impresos: [letra(signo, 2.4)],
        ...SUBE,
      },
    ];
  });
  const ramas = HILOS.map(([de, a]): Solido => {
    const [x, y, z] = sitioDe(de);
    const [hastaX, hastaY, hastaZ] = sitioDe(a);
    return {
      id: `rama-${de}`,
      pieza: 'arbol',
      forma: 'hilo',
      // Por detrás, para que no hagan sombra en los números.
      en: [x + 0.5, y + 0.4, z - RADIO + 0.3],
      hasta: [hastaX - 0.9, hastaY + 0.2, hastaZ - RADIO + 0.4],
      radio: 0.12,
      arco: 0.8,
      material: 'cobre',
      ...SUBE,
    };
  });
  return [
    caja('mesa-del-arbol', 'arbol', [0, 0, DETRAS - 1.3], [11 * BYTE + 0.8, 0.3, 6.6], 'carton'),
    ...ramas,
    ...nodos,
  ];
}

function codigo({ escritas, habla }: Estado): readonly Solido[] {
  const suyos = INSTRUCCIONES.flatMap(({ pieza, byte, bytes }, i) => {
    const escrita = i < escritas;
    const ahora = habla === pieza;
    return bytes.map((texto, n): Solido => {
      const primero = n === 0;
      return caja(
        `byte-${String(byte + n)}`,
        pieza,
        [enElByte(byte + n), SUELO, 0],
        [BYTE - 0.12, escrita ? (primero ? 1 : 0.75) : 0.15, 2.8],
        escrita ? 'papel' : 'carton',
        {
          tono: escrita ? (i % 2 === 0 ? 0 : -0.12) : -0.2,
          luz: ahora ? 1 : 0,
          ...SUBE,
          impresos: escrita ? [letra(texto, primero ? 1.12 : 1.4)] : [],
        },
      );
    });
  });
  /** En qué byte empieza cada instrucción, como en la primera columna del listado. A la izquierda, lejos de los hilos. */
  const numeros = INSTRUCCIONES.map(({ pieza, byte }) =>
    caja(`numero-${String(byte)}`, pieza, [enElByte(byte), SUELO, 2.3], [BYTE - 0.6, 0.1, 1.3], 'carton', {
      impresos: [letra(String(byte), 1.2, [byte === 10 ? -0.9 : -1.2, 0])],
      ...SUBE,
    }),
  );
  return [
    caja('mesa-del-codigo', 'codigo', [0, 0, 0.5], [11 * BYTE + 0.8, SUELO, 5], 'carton', {
      canto: 0.1,
    }),
    ...numeros,
    ...suyos,
    // Del nodo a su instrucción: se tiende cuando se escribe.
    ...INSTRUCCIONES.flatMap(({ nodo, pieza }, i) => {
      const [x, y, z] = sitioDe(nodo);
      return flecha(
        `baja-${pieza}`,
        pieza,
        [x + 0.9, y, z + 1.2],
        [x, SUELO + 1, -1],
        { arco: 0, tendida: i < escritas },
        { ...SUBE, luz: habla === pieza ? 1 : 0.1 },
      );
    }),
  ];
}

/** La tabla queda delante de los operandos que apuntan a ella, para que los hilos no pasen por encima de los números. */
const TABLA_EN: V3 = [2.4, SUELO, DELANTE];
const TABLA = enFila(CONSTANTES.length, 3.4, TABLA_EN);

function constantes({ escritas, habla }: Estado): readonly Solido[] {
  // Cada `CONST` deja aquí su valor al escribirse. Hasta entonces, su sitio está vacío.
  const suyas = CONSTANTES.flatMap((texto, i) => {
    const [x, y, z] = TABLA[i] ?? TABLA_EN;
    const esta = i < escritas;
    return [
      caja(
        `constante/${String(i)}`,
        'constantes',
        [x, y, z],
        [3.3, esta ? 0.8 : 0.08, 2.6],
        esta ? 'papel' : 'carton',
        {
          ...SUBE,
          tono: esta ? (i % 2 === 0 ? 0 : -0.12) : -0.2,
          impresos: esta ? [letra(texto, 1.7)] : [],
        },
      ),
      caja(`constante/${String(i)}/pie`, 'constantes', [x, y, z + 2.49], [3.3, 0.05, 1.7], 'papel', {
        ...SUBE,
        impresos: [letra(String(i), 1.36)],
      }),
    ];
  });
  return [
    bandeja('mesa-de-las-constantes', 'constantes', suyas, { margen: 0.5, grosor: SUELO }),
    ...suyas,
    // El operando de `CONST` es un lugar de esta tabla.
    ...INSTRUCCIONES.slice(0, 3).flatMap(({ pieza, byte }, i) => {
      const [x, y, z] = TABLA[i] ?? [0, 0, 0];
      return flecha(
        `busca-${pieza}`,
        pieza,
        [enElByte(byte + 1), SUELO + 0.15, 1.5],
        [x, y + 0.3, z - 1.4],
        { arco: 0, tendida: i < escritas },
        { ...SUBE, luz: habla === pieza ? 1 : 0.1 },
      );
    }),
  ];
}

/** Cada valor queda un peldaño más arriba que el anterior. */
const peldano = (n: number): V3 => [13.4 + n * 4.3, SUELO, DELANTE];
const ALTO = 0.8;

function pila({ pila: valores, habla }: Estado): readonly Solido[] {
  const lugar = valores.length - 1;
  const [x, y, z] = peldano(lugar);
  const llega: V3 = [x, y + ALTO * (lugar + 1), z - 1];
  const quien = INSTRUCCIONES.find(({ pieza }) => pieza === habla);
  const constante = INSTRUCCIONES.findIndex(({ pieza }) => pieza === habla);
  const [tablaX, tablaY, tablaZ] = TABLA[constante] ?? [0, 0, 0];
  return [
    caja('mesa-de-la-pila', 'pila', [peldano(1)[0], 0, DELANTE], [13.6, SUELO, 3.6], 'carton'),
    ...valores.map((texto, n) =>
      caja(`apilado-${String(n)}`, 'pila', peldano(n), [4.2, ALTO * (n + 1), 2.6], 'papel', {
        tono: n % 2 === 0 ? 0 : -0.12,
        luz: habla === 'pila' || (n === lugar && habla !== undefined) ? 1 : 0,
        impresos: [letra(texto, 1.7)],
        ...SUBE,
      }),
    ),
    // Una carga lleva la constante a la pila. Una operación deja en ella lo que ha calculado.
    ...(quien !== undefined && valores.length > 0
      ? flecha(
          'deja',
          quien.pieza,
          constante < 3
            ? [tablaX, tablaY + 0.8, tablaZ - 1]
            : [enElByte(quien.byte) + (quien.pieza === 'mul' ? 1 : -1.9), SUELO + 0.8, 1.4],
          llega,
          { arco: constante < 3 ? 0.8 : 0.2 },
          SUBE,
        )
      : []),
  ];
}

const todos = (estado: Estado): readonly Solido[] => [
  ...arbol(estado),
  ...codigo(estado),
  ...constantes(estado),
  ...pila(estado),
];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -10, altura: 50 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
