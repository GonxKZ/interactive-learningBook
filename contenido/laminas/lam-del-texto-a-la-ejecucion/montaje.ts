/**
 * El mismo texto, al fondo, y cinco mesas que bajan de él. La máquina virtual está en medio de las dos que compilan sobre
 * la marcha, porque las dos salen de su bytecode y vuelven a ella. Delante, a todo lo ancho, lo que acompaña al programa.
 * Un compilador es un puente de papel: lo que pasa por debajo entra siendo una cosa y sale siendo otra.
 *
 * En cada caso, la hoja de la derecha dice lo que valen las variables, y la ficha de delante de cada mesa, lo que ha dado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { estadoDelPaso as delCaso, REPOSO } from './casos.ts';
import type { Estado, Mesa } from './casos.ts';

export { REPOSO };
export const estadoDelPaso = delCaso satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que va encima de una mesa sube a la vez, y así ningún hilo se suelta. Viene hacia delante, y no tapa el texto. */
const SUBE: Mas = { aparte: [0, 1.2, 0.9], turno: 0.5 };
/** Lo que tiene que ver con lo que se cuenta, sin ser de lo que se habla. */
const A_MEDIAS = 0.45;
/** Más grande cuanto más al fondo, para que se lean todas igual. */
const cuerpoEn = (z: number): number => (z < -5 ? 1.8 : z < 2 ? 1.7 : 1.5);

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
  { hecha = true, cuerpo = cuerpoEn(z), ...mas }: Mas & { hecha?: boolean; cuerpo?: number } = {},
): Solido =>
  caja(id, pieza, [x, SUELO, z], [ancho, hecha ? alto : 0.08, fondo], hecha ? 'papel' : 'carton', {
    ...SUBE,
    ...mas,
    tono: hecha ? (mas.tono ?? 0) : -0.2,
    luz: hecha ? (mas.luz ?? 0) : 0,
    impresos: hecha && texto !== '' ? [letra(texto, cuerpo)] : [],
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
function puente(pieza: string, x: number, hastaZ: number, luz: number, trabaja = true): readonly Solido[] {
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
    ...flecha(
      `${pieza}/pasa`,
      pieza,
      [x, SUELO + 0.2, SALE_DEL_TEXTO],
      [x, SUELO + 0.5, hastaZ],
      { arco: 0, tendida: trabaja, radio: luz > 0 ? 0.14 : 0.09 },
      { luz },
    ),
  ];
}

/** Lo que avanza una letra de código, en cuerpos. */
const AVANCE = 0.43;
/** Abreviado, para que sea el mismo en todas las mesas. Los renglones son cortos y se leen en un teléfono. */
const BUCLE = ['for (; i < n; i++)', '  if (i % 10) s = suma(s, i);'] as const;
const programa = ({ estado: { alReves, valores }, luz }: Contexto): readonly Solido[] => {
  const cuerpo = 2.15;
  const renglones = [`suma(a, b) { return ${alReves === true ? 'b + a' : 'a + b'}; }`, ...BUCLE];
  const largo = Math.max(...renglones.map((texto) => texto.length));
  // De la primera mesa a la máquina, que son las que lo leen.
  const [desde, ancho] = [-27.1, 37.6];
  const suya = luz('programa');
  return [
    caja('programa', 'programa', [desde + ancho / 2, 0, TEXTO_Z], [ancho, SUELO, 8.2], 'papel', {
      luz: suya,
      impresos: renglones.map((texto, i) =>
        letra(texto, cuerpo, [
          (texto.length * AVANCE * cuerpo - largo * AVANCE * cuerpo) / 2,
          (i - 1) * 2.4 - 0.35,
        ]),
      ),
    }),
    // Lo que vale cada variable en este momento.
    caja('valores', 'programa', [18.4, 0, TEXTO_Z], [14.8, SUELO, valores.length * 2.6 + 0.8], 'papel', {
      luz: valores === REPOSO.valores ? suya : A_MEDIAS,
      impresos: valores.map((texto, i) => letra(texto, 2.15, [0, (i - (valores.length - 1) / 2) * 2.6])),
    }),
  ];
};

const mesas = ({ luz }: Contexto): readonly Solido[] =>
  Object.entries(MESAS).map(([pieza, { x, ancho, rotulo }]) =>
    caja(`mesa-${pieza}`, pieza, [x, 0, (FONDO + FRENTE) / 2], [ancho, SUELO, FRENTE - FONDO], 'carton', {
      luz: luz(pieza),
      // El de la máquina, un poco a la izquierda, que por el otro lado sube el hilo del cargador.
      impresos: [
        letra(rotulo, 1.5, [pieza === 'maquina' ? -1 : 0, (FRENTE - FONDO) / 2 - 0.85], {
          letra: 'interfaz',
        }),
      ],
    }),
  );

/** Dónde deja cada mesa lo que da, y de qué pieza es. */
const DELANTE: Readonly<Record<Mesa, { readonly pieza: string; readonly x: number; readonly z: number }>> = {
  antes: { pieza: 'antes/ejecutable', x: MESAS.antes.x - 0.3, z: 6.6 },
  arbol: { pieza: 'arbol/interprete', x: MESAS.arbol.x, z: 7.2 },
  funciones: { pieza: 'funciones/codigo', x: MESAS.funciones.x - 0.4, z: 8.2 },
  maquina: { pieza: 'maquina/bucle', x: MESAS.maquina.x, z: 7.9 },
  trazas: { pieza: 'trazas/codigo', x: 19.4, z: 8 },
};
/** Si se está hablando de algo de esa mesa, la ficha es suya, y el encuadre la enseña. */
const loQueDa = ({ estado: { da = {}, habla = '' } }: Contexto): readonly Solido[] =>
  Object.entries(DELANTE).flatMap(([mesa, { pieza, x, z }]) => {
    const texto = Object.entries(da).find(([cual]) => cual === mesa)?.[1];
    if (texto === undefined) return [];
    const cuerpo = 1.55;
    const ancho = Math.max(5.4, texto.length * AVANCE * cuerpo + 1.4);
    const alto = mesa === 'maquina' ? 0.9 : 0.6;
    return [
      caja(
        `da-${mesa}`,
        habla.startsWith(`${mesa}/`) ? habla : pieza,
        [x, SUELO, z],
        [ancho, alto, 1.8],
        'papel',
        {
          ...SUBE,
          turno: 0.7,
          luz: A_MEDIAS,
          impresos: [letra(texto, cuerpo)],
        },
      ),
    ];
  });

/** Los bytes que deja Clang para `suma`, según para quién sean. */
const BYTES = {
  no: { renglones: [], cuerpo: 1.8 },
  x86: { renglones: ['8d 04', '37 c3'], cuerpo: 1.8 },
  ARM: { renglones: ['20 00 00 0b', 'c0 03 5f d6'], cuerpo: 1.4 },
} as const;
function antes({ estado, luz }: Contexto): readonly Solido[] {
  const { x } = MESAS.antes;
  const { ejecutable, solo = false } = estado;
  const hecho = ejecutable !== 'no';
  const { renglones, cuerpo } = BYTES[ejecutable];
  return [
    ...puente('antes/compilador', x, hecho ? -2 : -7.9, luz('antes/compilador')),
    // Unas cuantas hojas, y en la de arriba los bytes de `suma`.
    ...[0.3, 0.15, 0].map((corre, i) =>
      caja(
        `ejecutable-${String(i)}`,
        'antes/ejecutable',
        [x + corre, SUELO + i * (hecho ? 0.3 : 0.05), 1 - corre],
        [7.4, hecho ? 0.28 : 0.04, 5.8],
        hecho ? 'papel' : 'carton',
        {
          ...SUBE,
          tono: hecho ? (i === 2 ? 0 : -0.15) : -0.2,
          luz: hecho ? luz('antes/ejecutable') : 0,
          impresos: i === 2 ? renglones.map((texto, j) => letra(texto, cuerpo, [0, (j - 0.5) * 2.4])) : [],
        },
      ),
    ),
    ...hilo(
      'ejecutable-y-runtime',
      'antes/ejecutable',
      [x + 4.2, SUELO + 0.1, 3.9],
      [x + 4.2, SUELO + 0.1, RUNTIME_Z - 1.8],
      { arco: 0.1, tendida: hecho, luz: solo ? 1 : luz('antes/ejecutable') },
    ),
  ];
}

const NODOS = { '+': [0, -6.3], a: [-2.8, -2.2], b: [2.8, -2.2] } as const;
/** Lo que ha dado un nodo va al lado de la raíz, y delante de las hojas. */
const DA_EL_NODO = { '+': [3.2, -6.3], a: [-2.8, 0.2], b: [2.8, 0.2] } as const;
const CUALES = ['+', 'a', 'b'] as const;
function arbol({ estado: { arbol: hecho, nodos = {}, visita }, luz }: Contexto): readonly Solido[] {
  const { x } = MESAS.arbol;
  const deNodos = luz('arbol/nodos');
  const rama = (texto: 'a' | 'b'): readonly Solido[] => {
    const [corre] = NODOS[texto];
    return hilo(
      `rama-${texto}`,
      'arbol/nodos',
      [x + corre / 3, SUELO + 0.3, -5],
      [x + corre, SUELO + 0.4, -3.3],
      { luz: deNodos, tendida: hecho },
    );
  };
  const [visitaX, visitaZ] = NODOS[visita ?? '+'];
  return [
    // Es de la mesa, para que el encuadre de los nodos no tenga que llegar hasta el texto.
    ...hilo('texto-a-arbol', 'arbol', [x, SUELO + 0.2, SALE_DEL_TEXTO], [x, SUELO + 0.3, -7.5], {
      arco: 0,
      luz: deNodos,
      tendida: hecho,
    }),
    ...CUALES.map((texto) => {
      const [corre, z] = NODOS[texto];
      return ficha(`nodo-${texto}`, 'arbol/nodos', [x + corre, 0, z], [2.9, 0.5, 2.4], texto, {
        hecha: hecho,
        luz: visita === texto ? 1 : deNodos,
      });
    }),
    ...CUALES.flatMap((texto) => {
      const [corre, z] = DA_EL_NODO[texto];
      const valor = nodos[texto];
      return valor === undefined
        ? []
        : [ficha(`valor-${texto}`, 'arbol/nodos', [x + corre, 0, z], [3, 0.3, 2], valor, { luz: A_MEDIAS })];
    }),
    ...rama('a'),
    ...rama('b'),
    ficha('interprete', 'arbol/interprete', [x, 0, 4], [7.2, 0.8, 2.7], 'evalúa', {
      luz: luz('arbol/interprete'),
    }),
    ...hilo(
      'recorre',
      'arbol/interprete',
      [x, SUELO + 0.6, 2.7],
      [x + visitaX * 0.55, SUELO + 0.3, visitaZ + 1.3],
      { arco: 0.6, luz: luz('arbol/interprete'), tendida: hecho },
    ),
  ];
}

const RENGLON = 2.1;
const enRenglon = (desde: number, i: number): number => desde + i * RENGLON;
/** Cada instrucción, con su posición. Al revés, carga el otro. */
const bytecodeDe = (alReves: boolean): readonly string[] =>
  alReves ? ['0 Ldar a0', '2 Add a1', '5 Return'] : ['0 Ldar a1', '2 Add a0', '5 Return'];
const instruccion = (i: number): number => enRenglon(-4.5, i);
/** La rueda de la máquina, con las tres cosas que hace en cada vuelta. */
const RUEDA: V3 = [MESAS.maquina.x, SUELO, 4.2];

function maquina({ estado, luz }: Contexto): readonly Solido[] {
  const { x } = MESAS.maquina;
  const { bytecode: hay, viene, alReves = false, solo = false } = estado;
  const va = estado.va === 'ninguna' ? null : (estado.va ?? 1);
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
  const seTraduce = viene === 'traducido' && hay;
  return [
    ...puente(
      'maquina/compilador',
      x,
      seTraduce ? instruccion(0) - 1 : -7.9,
      luz('maquina/compilador'),
      seTraduce,
    ),
    // Lo que había guardado es el de antes, aunque el texto haya cambiado.
    ...bytecodeDe(alReves && viene === 'traducido').map((texto, i) =>
      caja(
        `bytecode-${String(i)}`,
        'maquina/bytecode',
        [x, SUELO, instruccion(i)],
        [9.6, hay ? 0.6 : 0.08, 2],
        hay ? 'papel' : 'carton',
        {
          ...SUBE,
          tono: hay ? (i % 2 === 0 ? 0 : -0.1) : -0.2,
          // La que se está haciendo.
          luz: hay ? Math.max(luz('maquina/bytecode'), i === va ? enMarcha : 0) : 0,
          // Un poco a la izquierda, que por el otro lado sale el hilo.
          impresos: hay ? [letra(texto, cuerpoEn(instruccion(i)), [-0.5, 0])] : [],
        },
      ),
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
      [x + 4.8, SUELO + 0.4, instruccion(va ?? 1)],
      [x + 2, SUELO + 0.7, RUEDA[2] - 2.2],
      { arco: 0.9, luz: enMarcha, tendida: hay && va !== null },
    ),
    ...hilo(
      'pasa-a-la-siguiente',
      'maquina/bucle',
      [x - 3.9, SUELO + 0.7, RUEDA[2] + 0.2],
      [x - 4.8, SUELO + 0.4, instruccion(Math.min((va ?? 1) + 1, 2))],
      { arco: 0.9, luz: enMarcha, tendida: hay && va !== null && va < 2 },
    ),
    ...hilo(
      'trae',
      'runtime/cargador',
      [x + 3.2, SUELO + 0.5, RUNTIME_Z - 1.2],
      [x + 4.8, SUELO + 0.4, instruccion(2)],
      {
        arco: 0.3,
        tendida: hay && !solo,
        luz: viene === 'guardado' && hay ? 1 : 0,
      },
    ),
  ];
}

const LIMITE = 5;
/** El código de una función. Con lo que supone son dos preguntas y la suma en medio. Para todo, una llamada. */
const FUNCION = {
  no: ['', '', ''],
  supone: ['¿enteros?', 'a + b', '¿cabe?'],
  'para todo': ['lee a y b', 'llama a Add', ''],
} as const;
/** Cuál de los tres trozos hace la pregunta que falla. */
const PREGUNTA = { enteros: 0, cabe: 2 } as const;

function funciones({ estado, luz }: Contexto): readonly Solido[] {
  const { llamadas, visto, funcion, falla } = estado;
  const cuenta = [-5.6, -8.7] as const;
  const alto = 0.34;
  const enX = -4.4;
  const vuelta: V3 = [-3.6, 0, 5.8];
  const cual = falla === 'enteros' || falla === 'cabe' ? PREGUNTA[falla] : undefined;
  const supone = funcion === 'supone';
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
        tendida: llamadas === LIMITE && funcion !== 'para todo',
        luz: contada,
      },
    ),
    ...hilo('supone', 'funciones/visto', [-5, SUELO + 0.4, -4.5], [-5, SUELO + 0.8, renglon(0) - 0.9], {
      tendida: supone,
      luz: luz('funciones/visto'),
    }),
    ...FUNCION[funcion].map((texto, i) =>
      ficha(
        `funcion-${String(i)}`,
        'funciones/codigo',
        [enX, 0, renglon(i)],
        [10, i === 1 ? 0.6 : 0.8, 2],
        texto,
        {
          hecha: texto !== '',
          tono: i === 1 ? 0 : -0.15,
          luz: cual === undefined ? luz('funciones/codigo') : i === cual ? 1 : 0,
        },
      ),
    ),
    ficha('vuelta', 'funciones/vuelta', vuelta, [10.6, 0.5, 2.4], 'sigue en 2', {
      hecha: supone,
      luz: luz('funciones/vuelta'),
    }),
    ...[0, 2].flatMap((i) =>
      hilo(
        `salida-${String(i)}`,
        'funciones/vuelta',
        [enX + 5, SUELO + 0.7, renglon(i)],
        [1.6 - i * 0.3, SUELO + 0.4, vuelta[2] - 1.2],
        { tendida: supone, luz: i === cual ? 1 : 0 },
      ),
    ),
    ...hilo(
      'vuelve',
      'funciones/vuelta',
      [vuelta[0] + 5.3, SUELO + 0.4, vuelta[2]],
      [RUEDA[0] - 3.7, SUELO + 0.3, RUEDA[2] + 1.6],
      { tendida: supone, luz: luz('funciones/vuelta') },
    ),
  ];
}

/** La traza de `ejemplos/lenguaje-e-implementacion/trazas`. */
const TRAZA = ['i % 10', 'guarda', 's + i', 'i + 1', 'i < n', 'guarda'] as const;
/** Lo mismo compilado: la última comparación y su guarda van juntas. */
const VUELTA = ['i % 10', '¿≠ 0?', 's + i', 'i + 1', '¿i < n?'] as const;
/** Lo que viene detrás de la guarda cuando falla: el resto era 0, y no hay nada que sumar. */
const SEGUNDA = ['i + 1', '¿i < n?'] as const;

function trazas({ estado, luz }: Contexto): readonly Solido[] {
  const { traza, vuelta, segunda = false, falla } = estado;
  const [trazaX, codigoX] = [27, 19.4];
  const enTraza = (i: number): number => enRenglon(-9, i);
  const enCodigo = (i: number): number => enRenglon(-2.9, i);
  const enSegunda = (i: number): number => enRenglon(5.3, i);
  const deCodigo = luz('trazas/codigo');
  const cual = falla === 'diez' || segunda ? 1 : falla === 'fin' ? 4 : undefined;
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
          luz: guarda ? (i === cual ? 1 : cual === undefined ? luz('trazas/guarda') : 0) : deCodigo,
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
        // Con la segunda traza, por ahí ya no se vuelve.
        { tendida: vuelta && !(segunda && i === 1), luz: i === cual ? 1 : 0 },
      ),
    ),
    ...(segunda
      ? [
          ...hilo(
            'sigue-en-la-segunda',
            'trazas/guarda',
            [codigoX + 3.45, SUELO + 0.6, enCodigo(1)],
            [trazaX - 3.5, SUELO + 0.4, enSegunda(0)],
            { arco: 0.3, luz: 1 },
          ),
          ...SEGUNDA.map((texto, i) =>
            ficha(`segunda-${String(i)}`, 'trazas/guarda', [trazaX, 0, enSegunda(i)], [7, 0.5, 2], texto, {
              tono: i === 1 ? -0.15 : 0,
              luz: 1,
            }),
          ),
        ]
      : []),
  ];
}

const OBJETOS = [
  { nombre: 'uno', enUso: true },
  { nombre: 'dos', enUso: false },
  { nombre: 'tres', enUso: true },
  { nombre: 'cuatro', enUso: false },
] as const;
/** Dónde va cada uno en la tira, y el sitio que queda entre los dos últimos. */
const LLEVA = { recolector: -4.6, cargador: 8, excepciones: 25.6 } as const;
const ENTRE = 16.8;

function runtime({ estado, luz }: Contexto): readonly Solido[] {
  const { memoria, disco, pila } = estado;
  const hecha = estado.solo !== true;
  const lleva = (cual: keyof typeof LLEVA): Solido =>
    ficha(`runtime/${cual}`, `runtime/${cual}`, [LLEVA[cual], 0, RUNTIME_Z], [9.6, 0.7, 2.5], cual, {
      hecha,
      luz: luz(`runtime/${cual}`),
    });
  return [
    caja('runtime', 'runtime', [0, 0, RUNTIME_Z], [ANCHO, SUELO, 3.6], 'carton', {
      luz: luz('runtime'),
      impresos:
        memoria !== undefined ? [] : [letra('lo que lo acompaña', 1.5, [-19.6, 0], { letra: 'interfaz' })],
    }),
    lleva('recolector'),
    lleva('cargador'),
    lleva('excepciones'),
    ...(memoria === undefined
      ? []
      : OBJETOS.flatMap(({ nombre, enUso }, i) => {
          const x = -27.9 + i * 5.1;
          const hecho = enUso || memoria !== 'limpia';
          return [
            caja(
              `objeto-${nombre}`,
              'runtime/recolector',
              [x, SUELO, RUNTIME_Z],
              [4.7, hecho ? 0.7 : 0.08, 2.5],
              hecho ? 'papel' : 'carton',
              {
                ...SUBE,
                tono: hecho ? 0 : -0.2,
                luz: hecho ? A_MEDIAS : 0,
                impresos: hecho ? [letra(nombre, 1.5, [0, -0.25])] : [],
              },
            ),
            // La marca que deja al pasar, por debajo del nombre.
            ...(enUso && memoria !== 'llena'
              ? [
                  caja(
                    `marca-${nombre}`,
                    'runtime/recolector',
                    [x, SUELO + 0.7, RUNTIME_Z + 0.95],
                    [4.7, 0.2, 0.5],
                    'papel',
                    { ...SUBE, luz: 1 },
                  ),
                ]
              : []),
          ];
        })),
    ...(disco === undefined
      ? []
      : [
          ficha('disco', 'runtime/cargador', [ENTRE, 0, RUNTIME_Z], [7, 0.7, 2.5], disco, {
            hecha: disco !== '',
            cuerpo: 1.4,
            luz: A_MEDIAS,
          }),
        ]),
    // Las funciones a medias, una encima de otra. Se lee la de arriba, que es la que está trabajando.
    ...(pila ?? []).map((funcion, i, todas) =>
      caja(
        `marco-${funcion}`,
        'runtime/excepciones',
        [ENTRE, SUELO + i * 0.65, RUNTIME_Z],
        [6.8, 0.6, 2.5],
        'papel',
        {
          ...SUBE,
          tono: i % 2 === 0 ? 0 : -0.12,
          luz: i === todas.length - 1 ? 1 : 0,
          impresos: i === todas.length - 1 ? [letra(funcion, cuerpoEn(RUNTIME_Z))] : [],
        },
      ),
    ),
    ...hilo('funciones-y-runtime', 'funciones', [-8.6, 0.3, FRENTE], [-8.6, SUELO + 0.5, RUNTIME_Z - 1.25], {
      arco: 0.2,
      tendida: hecha,
      luz: luz('funciones'),
    }),
  ];
}

function todos(estado: Estado): readonly Solido[] {
  const contexto: Contexto = { estado, luz: (pieza) => (estado.habla === pieza ? 1 : 0) };
  return [programa, mesas, antes, arbol, funciones, maquina, trazas, runtime, loQueDa].flatMap((parte) =>
    parte(contexto),
  );
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -8, altura: 52 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
