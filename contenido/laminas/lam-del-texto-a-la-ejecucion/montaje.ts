/**
 * El mismo texto, al fondo, y cinco mesas que bajan de él. La máquina virtual está en medio de las dos que compilan sobre
 * la marcha, porque las dos salen de su bytecode y vuelven a ella. Delante, a todo lo ancho, lo que acompaña al programa.
 * Un compilador es un puente de papel: lo que pasa por debajo entra siendo una cosa y sale siendo otra.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly habla?: string;
  /** Cuántas veces se ha llamado a `suma`. A la quinta se compila. */
  readonly llamadas: number;
  /** De qué han sido los datos que han pasado por la suma. */
  readonly visto?: 'enteros' | 'de todo';
  /** Lo que ya está hecho. */
  readonly ejecutable: boolean;
  readonly funcion: boolean;
  readonly traza: boolean;
  readonly vuelta: boolean;
  /** Qué código se está dejando a medias para volver a la máquina. */
  readonly sale?: 'funcion' | 'vuelta';
  /** Un programa en C, que lleva muy poco consigo. */
  readonly solo?: boolean;
}

export const REPOSO: Estado = {
  llamadas: 5,
  visto: 'enteros',
  ejecutable: true,
  funcion: true,
  traza: true,
  vuelta: true,
};
const HECHAS = { ejecutable: true, funcion: false, traza: true, vuelta: true } as const;
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-funcion-que-se-usa-mucho': [
    { ...HECHAS, llamadas: 0, habla: 'maquina/bytecode' },
    { ...HECHAS, llamadas: 1, habla: 'maquina/bucle' },
    { ...HECHAS, llamadas: 2, visto: 'enteros', habla: 'funciones/visto' },
    { ...HECHAS, llamadas: 5, visto: 'enteros', habla: 'funciones/contador' },
    { ...REPOSO, habla: 'funciones/codigo' },
    { ...REPOSO, habla: 'funciones/vuelta', sale: 'funcion' },
    { ...HECHAS, llamadas: 5, visto: 'de todo', habla: 'maquina/bucle' },
  ],
  'un-programa-en-c': [
    { ...REPOSO, habla: 'programa', ejecutable: false },
    { ...REPOSO, habla: 'antes/compilador', ejecutable: false },
    { ...REPOSO, habla: 'antes/ejecutable' },
    { ...REPOSO, habla: 'runtime', solo: true },
  ],
  'un-bucle-grabado': [
    { ...REPOSO, habla: 'maquina/bucle', traza: false, vuelta: false },
    { ...REPOSO, habla: 'trazas/traza', vuelta: false },
    { ...REPOSO, habla: 'trazas/codigo' },
    { ...REPOSO, habla: 'trazas/guarda', sale: 'vuelta' },
    { ...REPOSO, habla: 'maquina/bucle', sale: 'vuelta' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que va encima de una mesa sube a la vez, y así ningún hilo se suelta. Viene hacia delante, y no tapa el texto. */
const SUBE: Mas = { aparte: [0, 1.2, 0.9], turno: 0.5 };
/** Más grande cuanto más al fondo, para que se lean todas igual. */
const cuerpoEn = (z: number): number => (z < -5 ? 1.8 : z < 2 ? 1.7 : 1.5);

type Mesa = 'antes' | 'arbol' | 'funciones' | 'maquina' | 'trazas';
const MESAS: Readonly<Record<Mesa, { readonly x: number; readonly ancho: number; readonly rotulo: string }>> =
  {
    antes: { x: -26.2, ancho: 9.6, rotulo: 'antes' },
    arbol: { x: -15.6, ancho: 10, rotulo: 'el árbol' },
    funciones: { x: -3.2, ancho: 13.2, rotulo: 'funciones' },
    maquina: { x: 9.5, ancho: 10.6, rotulo: 'la máquina' },
    trazas: { x: 23.3, ancho: 15.4, rotulo: 'vueltas' },
  };
const ANCHO = 62;
const [FONDO, FRENTE] = [-10.4, 10.8];
const TEXTO_Z = -16;
const SALE_DEL_TEXTO = -12.2;
const RUNTIME_Z = 13;

interface Contexto {
  readonly estado: Estado;
  readonly luz: (pieza: string) => number;
}

/** Una ficha con su renglón. Si todavía no está hecha, es el hueco en el que irá. */
const ficha = (
  id: string,
  pieza: string,
  [x, , z]: V3,
  [ancho, alto, fondo]: V3,
  texto: string,
  { hecha = true, ...mas }: Mas & { hecha?: boolean } = {},
): Solido =>
  caja(id, pieza, [x, SUELO, z], [ancho, hecha ? alto : 0.08, fondo], hecha ? 'papel' : 'carton', {
    ...SUBE,
    ...mas,
    tono: hecha ? (mas.tono ?? 0) : -0.2,
    impresos: hecha ? [letra(texto, cuerpoEn(z))] : [],
  });

const hilo = (
  id: string,
  pieza: string,
  de: V3,
  a: V3,
  { arco = 0.5, tendida = true, luz = 0 }: { arco?: number; tendida?: boolean; luz?: number } = {},
): readonly Solido[] =>
  flecha(id, pieza, de, a, { arco, tendida, radio: luz > 0 ? 0.14 : 0.09 }, { ...SUBE, luz });

/** Un puente de papel, y por debajo, lo que se traduce. */
function puente(pieza: string, x: number, hastaZ: number, hecho: boolean, luz: number): readonly Solido[] {
  const z = -7.9;
  const ancho = 8.6;
  const pata = (cual: string, lado: 1 | -1): Solido =>
    caja(`${pieza}/${cual}`, pieza, [x + lado * (ancho / 2 - 0.4), SUELO, z], [0.8, 1.6, 2.5], 'carton', {
      tono: -0.2,
      luz,
    });
  return [
    pata('pata-izquierda', -1),
    pata('pata-derecha', 1),
    caja(`${pieza}/techo`, pieza, [x, SUELO + 1.6, z], [ancho, 0.45, 2.5], 'papel', {
      aparte: [0, 1.8, 0.7],
      turno: 0,
      luz,
      impresos: [letra('traduce', cuerpoEn(z))],
    }),
    // Entra el texto, y no sale nada hasta que no está traducido.
    ...flecha(
      `${pieza}/pasa`,
      pieza,
      [x, SUELO + 0.2, SALE_DEL_TEXTO],
      [x, SUELO + 0.5, hecho ? hastaZ : z],
      { arco: 0, radio: luz > 0 ? 0.14 : 0.09 },
      { luz },
    ),
  ];
}

/** Lo que avanza una letra de código, en cuerpos. */
const AVANCE = 0.43;
/** Abreviado, para que sea el mismo en todas las mesas. Los renglones son cortos y se leen en un teléfono. */
const PROGRAMA = [
  'suma(a, b) { return a + b; }',
  'for (; i < n; i++)',
  '  if (i % 10) s = suma(s, i);',
] as const;
const LARGO = Math.max(...PROGRAMA.map((texto) => texto.length));
const programa = ({ luz }: Contexto): readonly Solido[] => {
  const cuerpo = 2.1;
  // De la primera mesa a la máquina, que son las que lo leen.
  const [desde, ancho] = [-28.8, 40.6];
  return [
    caja('programa', 'programa', [desde + ancho / 2, 0, TEXTO_Z], [ancho, SUELO, 8.2], 'papel', {
      luz: luz('programa'),
      impresos: PROGRAMA.map((texto, i) =>
        letra(texto, cuerpo, [
          (texto.length * AVANCE * cuerpo - LARGO * AVANCE * cuerpo) / 2,
          (i - 1) * 2.4 - 0.35,
        ]),
      ),
    }),
  ];
};

const mesas = ({ luz }: Contexto): readonly Solido[] =>
  Object.entries(MESAS).map(([pieza, { x, ancho, rotulo }]) =>
    caja(`mesa-${pieza}`, pieza, [x, 0, (FONDO + FRENTE) / 2], [ancho, SUELO, FRENTE - FONDO], 'carton', {
      luz: luz(pieza),
      impresos: [letra(rotulo, 1.5, [0, (FRENTE - FONDO) / 2 - 0.85], { letra: 'interfaz' })],
    }),
  );

function antes({ estado, luz }: Contexto): readonly Solido[] {
  const { x } = MESAS.antes;
  const { ejecutable, solo = false } = estado;
  return [
    ...puente('antes/compilador', x, -2, ejecutable, luz('antes/compilador')),
    // Unas cuantas hojas, y en la de arriba los cuatro bytes que deja Clang para `suma`.
    ...[0.3, 0.15, 0].map((corre, i) =>
      caja(
        `ejecutable-${String(i)}`,
        'antes/ejecutable',
        [x + corre, SUELO + i * (ejecutable ? 0.3 : 0.05), 1 - corre],
        [7.4, ejecutable ? 0.28 : 0.04, 5.8],
        ejecutable ? 'papel' : 'carton',
        {
          ...SUBE,
          tono: ejecutable ? (i === 2 ? 0 : -0.15) : -0.2,
          luz: luz('antes/ejecutable'),
          impresos:
            i === 2 && ejecutable ? [letra('8d 04', 1.8, [0, -1.2]), letra('37 c3', 1.8, [0, 1.2])] : [],
        },
      ),
    ),
    ...hilo(
      'ejecutable-y-runtime',
      'antes/ejecutable',
      [x + 3.4, SUELO + 0.4, 3.9],
      [x + 3.4, SUELO + 0.1, RUNTIME_Z - 1.8],
      { arco: 0.3, tendida: ejecutable, luz: solo ? 1 : luz('antes/ejecutable') },
    ),
  ];
}

function arbol({ luz }: Contexto): readonly Solido[] {
  const { x } = MESAS.arbol;
  const deNodos = luz('arbol/nodos');
  const nodo = (texto: string, corre: number, z: number): Solido =>
    ficha(`nodo-${texto}`, 'arbol/nodos', [x + corre, 0, z], [2.9, 0.5, 2.4], texto, { luz: deNodos });
  const rama = (texto: string, corre: number): readonly Solido[] =>
    hilo(`rama-${texto}`, 'arbol/nodos', [x + corre / 3, SUELO + 0.3, -5], [x + corre, SUELO + 0.4, -3.3], {
      luz: deNodos,
    });
  return [
    ...hilo('texto-a-arbol', 'arbol/nodos', [x, SUELO + 0.2, SALE_DEL_TEXTO], [x, SUELO + 0.3, -7.5], {
      arco: 0,
      luz: deNodos,
    }),
    nodo('+', 0, -6.3),
    nodo('a', -2.8, -2.2),
    nodo('b', 2.8, -2.2),
    ...rama('a', -2.8),
    ...rama('b', 2.8),
    ficha('interprete', 'arbol/interprete', [x, 0, 4], [7.2, 0.8, 2.7], 'evalúa', {
      luz: luz('arbol/interprete'),
    }),
    ...hilo('recorre', 'arbol/interprete', [x, SUELO + 0.6, 2.7], [x, SUELO + 0.3, -5], {
      arco: 0.6,
      luz: luz('arbol/interprete'),
    }),
  ];
}

const RENGLON = 2.1;
const enRenglon = (desde: number, i: number): number => desde + i * RENGLON;
const BYTECODE = ['0 Ldar a1', '2 Add a0', '5 Return'] as const;
const instruccion = (i: number): number => enRenglon(-4.5, i);
/** La rueda de la máquina, con las tres cosas que hace en cada vuelta. */
const RUEDA: V3 = [MESAS.maquina.x, SUELO, 4.6];

function maquina({ estado, luz }: Contexto): readonly Solido[] {
  const { x } = MESAS.maquina;
  const enMarcha = luz('maquina/bucle');
  const verbo = (texto: string, corre: number, z: number): Solido =>
    caja(
      `rueda-${texto}`,
      'maquina/bucle',
      [x + corre, SUELO + 0.4, RUEDA[2] + z],
      [3.9, 0.35, 1.9],
      'papel',
      {
        ...SUBE,
        luz: enMarcha,
        impresos: [letra(texto, 1.45)],
      },
    );
  return [
    ...puente('maquina/compilador', x, instruccion(0) - 1, true, luz('maquina/compilador')),
    ...BYTECODE.map((texto, i) =>
      ficha(`bytecode-${String(i)}`, 'maquina/bytecode', [x, 0, instruccion(i)], [9.6, 0.6, 2], texto, {
        tono: i % 2 === 0 ? 0 : -0.1,
        // La que se está haciendo.
        luz: Math.max(luz('maquina/bytecode'), i === 1 ? enMarcha : 0),
      }),
    ),
    {
      id: 'rueda',
      pieza: 'maquina/bucle',
      forma: 'cilindro',
      en: RUEDA,
      mide: [7.4, 0.4, 7.4],
      material: 'carton',
      tono: -0.1,
      luz: enMarcha * 0.5,
      ...SUBE,
    },
    verbo('toma', 0, -2.2),
    verbo('hace', 2.05, 0.9),
    verbo('pasa', -2.05, 0.9),
    ...hilo(
      'toma-la-instruccion',
      'maquina/bucle',
      [x + 4.8, SUELO + 0.4, instruccion(1)],
      [x + 2, SUELO + 0.7, RUEDA[2] - 2.2],
      { arco: 0.9, luz: enMarcha },
    ),
    ...hilo(
      'pasa-a-la-siguiente',
      'maquina/bucle',
      [x - 3.9, SUELO + 0.7, RUEDA[2] + 0.2],
      [x - 4.8, SUELO + 0.4, instruccion(2)],
      { arco: 0.9, luz: enMarcha },
    ),
    ...hilo(
      'trae',
      'runtime/cargador',
      [x + 5, SUELO + 0.5, RUNTIME_Z - 1.2],
      [x + 4.8, SUELO + 0.4, instruccion(2)],
      { arco: 0.3, tendida: estado.solo !== true, luz: luz('runtime/cargador') },
    ),
  ];
}

const LIMITE = 5;
/** El código de una función: dos preguntas, y la suma en medio. */
const FUNCION = ['¿enteros?', 'a + b', '¿cabe?'] as const;

function funciones({ estado, luz }: Contexto): readonly Solido[] {
  const { llamadas, visto, funcion, sale } = estado;
  const cuenta = [-5.6, -8.7] as const;
  const alto = 0.34;
  const enX = -4.4;
  const vuelta: V3 = [-3.6, 0, 6];
  const seSale = sale === 'funcion';
  const contada = luz('funciones/contador');
  const renglon = (i: number): number => enRenglon(-2.3, i);
  return [
    caja('base-del-contador', 'funciones/contador', [cuenta[0], SUELO, cuenta[1]], [8, 0.08, 2.5], 'carton', {
      ...SUBE,
      tono: -0.2,
    }),
    ...Array.from({ length: llamadas }, (_, i) =>
      caja(
        `llamada-${String(i)}`,
        'funciones/contador',
        [cuenta[0], SUELO + 0.08 + i * alto, cuenta[1]],
        [7.8, alto - 0.04, 2.3],
        'papel',
        {
          ...SUBE,
          tono: i % 2 === 0 ? 0 : -0.12,
          luz: contada,
          impresos:
            i === llamadas - 1 ? [letra(llamadas === 1 ? '1 vez' : `${String(llamadas)} veces`, 1.85)] : [],
        },
      ),
    ),
    // El número en el que se compila, como una marca a la altura de la quinta.
    caja(
      'tope',
      'funciones/contador',
      [cuenta[0] + 4.5, SUELO, cuenta[1]],
      [0.4, LIMITE * alto + 0.24, 0.6],
      'carton',
      {
        ...SUBE,
        tono: -0.35,
      },
    ),
    caja(
      'tope-marca',
      'funciones/contador',
      [cuenta[0] + 4.1, SUELO + LIMITE * alto + 0.12, cuenta[1]],
      [1.2, 0.12, 0.6],
      'carton',
      { ...SUBE, tono: -0.35, luz: llamadas === LIMITE ? contada : 0 },
    ),
    ficha('visto', 'funciones/visto', [-3.6, 0, -5.7], [8, 0.5, 2.3], visto ?? '', {
      hecha: visto !== undefined,
      luz: luz('funciones/visto'),
    }),
    ...hilo(
      'apunta',
      'funciones/visto',
      [MESAS.maquina.x - 4.8, SUELO + 0.4, instruccion(1)],
      [0.5, SUELO + 0.4, -5.4],
      { tendida: visto !== undefined, luz: luz('funciones/visto') },
    ),
    ...hilo(
      'se-compila',
      'funciones/contador',
      [-9.1, SUELO + 0.4, -7.4],
      [-8.8, SUELO + 0.6, renglon(0) - 1],
      {
        tendida: llamadas === LIMITE,
        luz: contada,
      },
    ),
    ...hilo('supone', 'funciones/visto', [-5, SUELO + 0.4, -4.5], [-5, SUELO + 0.8, renglon(0) - 0.9], {
      tendida: funcion,
      luz: luz('funciones/visto'),
    }),
    ...FUNCION.map((texto, i) =>
      ficha(
        `funcion-${String(i)}`,
        'funciones/codigo',
        [enX, 0, renglon(i)],
        [10, i === 1 ? 0.6 : 0.8, 2],
        texto,
        {
          hecha: funcion,
          tono: i === 1 ? 0 : -0.15,
          // El dato que no se esperaba falla en la primera pregunta.
          luz: seSale ? (i === 0 ? 1 : 0) : luz('funciones/codigo'),
        },
      ),
    ),
    ficha('vuelta', 'funciones/vuelta', vuelta, [10.6, 0.5, 2.4], 'sigue en 2', {
      hecha: funcion,
      luz: luz('funciones/vuelta'),
    }),
    ...[0, 2].flatMap((i) =>
      hilo(
        `salida-${String(i)}`,
        'funciones/vuelta',
        [enX + 5, SUELO + 0.7, renglon(i)],
        [1.6 - i * 0.3, SUELO + 0.4, vuelta[2] - 1.2],
        { tendida: funcion, luz: seSale && i === 0 ? 1 : 0 },
      ),
    ),
    ...hilo(
      'vuelve',
      'funciones/vuelta',
      [vuelta[0] + 5.3, SUELO + 0.4, vuelta[2]],
      [RUEDA[0] - 3.7, SUELO + 0.3, RUEDA[2] + 2],
      { tendida: funcion, luz: luz('funciones/vuelta') },
    ),
  ];
}

/** La traza de `ejemplos/lenguaje-e-implementacion/trazas`. */
const TRAZA = ['i % 10', 'guarda', 's + i', 'i + 1', 'i < n', 'guarda'] as const;
/** Lo mismo compilado: la última comparación y su guarda van juntas. */
const VUELTA = ['i % 10', '¿≠ 0?', 's + i', 'i + 1', '¿i < n?'] as const;

function trazas({ estado, luz }: Contexto): readonly Solido[] {
  const { traza, vuelta, sale } = estado;
  const [trazaX, codigoX] = [27, 19.4];
  const enTraza = (i: number): number => enRenglon(-9, i);
  const enCodigo = (i: number): number => enRenglon(-2.6, i);
  const deCodigo = luz('trazas/codigo');
  return [
    ...hilo(
      'graba',
      'trazas/traza',
      [MESAS.maquina.x + 4.8, SUELO + 0.4, instruccion(0)],
      [trazaX - 3.5, SUELO + 0.4, enTraza(0)],
      { arco: 0.7, tendida: traza, luz: luz('trazas/traza') },
    ),
    ...TRAZA.map((texto, i) =>
      ficha(`traza-${String(i)}`, 'trazas/traza', [trazaX, 0, enTraza(i)], [7, 0.4, 2], texto, {
        hecha: traza,
        tono: texto === 'guarda' ? -0.15 : 0,
        luz: luz('trazas/traza'),
      }),
    ),
    ...hilo(
      'se-traduce',
      'trazas/codigo',
      [trazaX - 3.5, SUELO + 0.3, enTraza(1)],
      [codigoX + 1, SUELO + 0.3, enCodigo(0) - 1.1],
      { tendida: vuelta, luz: deCodigo },
    ),
    ...VUELTA.map((texto, i) => {
      const guarda = texto.startsWith('¿');
      return ficha(
        `vuelta-${String(i)}`,
        guarda ? 'trazas/guarda' : 'trazas/codigo',
        [codigoX, 0, enCodigo(i)],
        [6.9, guarda ? 0.8 : 0.6, 2],
        texto,
        {
          hecha: vuelta,
          tono: guarda ? -0.15 : 0,
          luz: guarda ? (sale === 'vuelta' && i === 1 ? 1 : 0) : deCodigo,
        },
      );
    }),
    // Al acabar, otra vez desde el principio.
    ...hilo(
      'otra-vez',
      'trazas/codigo',
      [codigoX + 3.4, SUELO + 0.6, enCodigo(4)],
      [codigoX + 3.4, SUELO + 0.5, enCodigo(0)],
      { arco: 0.6, tendida: vuelta, luz: deCodigo },
    ),
    ...[1, 4].flatMap((i) =>
      hilo(
        `falla-${String(i)}`,
        'trazas/guarda',
        [codigoX - 3.45, SUELO + 0.6, enCodigo(i)],
        [RUEDA[0] + 3.7, SUELO + 0.3, RUEDA[2] - 1.2 + i * 0.7],
        { tendida: vuelta, luz: sale === 'vuelta' && i === 1 ? 1 : 0 },
      ),
    ),
  ];
}

function runtime({ estado, luz }: Contexto): readonly Solido[] {
  const hecha = estado.solo !== true;
  const lleva = (pieza: string, texto: string, x: number): Solido =>
    ficha(pieza, pieza, [x, 0, RUNTIME_Z], [11.4, 0.7, 2.5], texto, { hecha, luz: luz(pieza) });
  return [
    caja('runtime', 'runtime', [0, 0, RUNTIME_Z], [ANCHO, SUELO, 3.6], 'carton', {
      luz: luz('runtime'),
      impresos: [letra('lo que lo acompaña', 1.5, [-19.6, 0], { letra: 'interfaz' })],
    }),
    lleva('runtime/recolector', 'recolector', -3.2),
    lleva('runtime/cargador', 'cargador', 10.4),
    lleva('runtime/excepciones', 'excepciones', 24),
    ...hilo('funciones-y-runtime', 'funciones', [-8.4, 0.3, FRENTE], [-8.2, SUELO + 0.5, RUNTIME_Z - 1.25], {
      arco: 0.2,
      tendida: hecha,
      luz: luz('funciones'),
    }),
  ];
}

function todos(estado: Estado): readonly Solido[] {
  const contexto: Contexto = { estado, luz: (pieza) => (estado.habla === pieza ? 1 : 0) };
  return [programa, mesas, antes, arbol, funciones, maquina, trazas, runtime].flatMap((parte) =>
    parte(contexto),
  );
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -8, altura: 52 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
