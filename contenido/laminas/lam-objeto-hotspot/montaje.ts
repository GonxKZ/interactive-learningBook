/**
 * La partícula, en gradas de ocho bytes. Cada campo mide de ancho los bytes que ocupa, y al levantar su tapa se cuentan.
 * Detrás está la marca vista de cerca, con sus bits en el orden en que están en la memoria: la etiqueta y la edad van en
 * el byte 0, y el hash, en los cuatro que siguen.
 *
 * Los sitios de los campos salen de `ejemplos/objetos-en-java/por-dentro`, uno por máquina, y el hash es el de ese mismo
 * ejemplo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, type Mas, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Sitio = readonly [desde: number, bytes: number];

interface Maquina {
  readonly dice: string;
  /** Con la cabecera compacta, la clase está dentro de la marca. */
  readonly clase: Sitio | 'en-la-marca';
  readonly id: number;
  readonly x: number;
  readonly viva: number;
  readonly nombre: Sitio;
  readonly mide: 32 | 40;
}

const JAVA_21: Maquina = {
  dice: 'Java 21',
  clase: [8, 4],
  id: 12,
  x: 16,
  viva: 24,
  nombre: [28, 4],
  mide: 32,
};
const MAQUINAS = {
  'java-21': JAVA_21,
  'clase-entera': { ...JAVA_21, clase: [8, 8], x: 16, id: 24, viva: 28, nombre: [32, 4], mide: 40 },
  'referencias-enteras': { ...JAVA_21, nombre: [32, 8], mide: 40 },
  'java-25': { ...JAVA_21, dice: 'Java 25' },
  compacta: { dice: 'Java 25', clase: 'en-la-marca', x: 8, id: 16, viva: 20, nombre: [24, 4], mide: 32 },
} as const satisfies Readonly<Record<string, Maquina>>;

export interface Estado {
  readonly maquina: keyof typeof MAQUINAS;
  /** Lo que se ha apuntado en la marca. */
  readonly conHash: boolean;
  readonly edad: 0 | 1;
  /** Un hilo está dentro de un `synchronized` con este objeto. */
  readonly cerrada: boolean;
  /** El recolector ha cambiado de sitio el texto, o la partícula. */
  readonly mudado: 'nada' | 'el-texto' | 'los-dos';
  readonly mira?: string;
}

export const REPOSO: Estado = {
  maquina: 'java-21',
  conHash: false,
  edad: 0,
  cerrada: false,
  mudado: 'nada',
};

const USADA: Estado = { ...REPOSO, conHash: true, edad: 1 };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-la-variable-al-texto': [
    { ...REPOSO, mira: 'variable' },
    { ...REPOSO, mira: 'objeto' },
    { ...REPOSO, mira: 'clase' },
    { ...REPOSO, mira: 'descripcion' },
    { ...REPOSO, mira: 'nombre' },
    { ...REPOSO, mira: 'texto' },
  ],
  'cinco-configuraciones': [
    { ...REPOSO, mira: 'objeto' },
    { ...REPOSO, maquina: 'clase-entera', mira: 'clase' },
    { ...REPOSO, maquina: 'referencias-enteras', mira: 'nombre' },
    { ...REPOSO, maquina: 'java-25', mira: 'id' },
    { ...REPOSO, maquina: 'compacta', mira: 'marca' },
  ],
  'lo-que-cambia-solo': [
    { ...REPOSO, conHash: true, mira: 'hash' },
    { ...USADA, mira: 'edad' },
    { ...USADA, cerrada: true, mira: 'etiqueta' },
    { ...USADA, mudado: 'el-texto', mira: 'nombre' },
    { ...USADA, mudado: 'los-dos', mira: 'variable' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const BYTE = 1.62;
const FILA = 2.45;
const GRADA = 0.42;
const BLOQUE = { alto: 0.5, fondo: 1.9 } as const;
const TAPA = { alto: 0.28, fondo: 2.1 } as const;
const GRIS = -0.7;

/** Las tapas suben y dejan ver los bytes. */
const DESTAPA: Mas = { aparte: [0, 0.8, 0], turno: 0.4 };

/** El principio de un byte: su grada y su columna. */
const sitioDe = (byte: number): V3 => {
  const fila = Math.floor(byte / 8);
  return [((byte % 8) - 4) * BYTE, SUELO + (4 - fila) * GRADA, -4.2 + fila * FILA];
};

/** Unos bytes seguidos de la misma grada. Los que no se usan se guardan dentro del primero. */
function bytes(id: string, pieza: string, desde: number, cuantos: number, material: Material): Solido {
  const [x, y, z] = sitioDe(desde);
  return {
    ...caja(id, pieza, [x + BYTE / 2, y, z], [BYTE - 0.1, BLOQUE.alto, BLOQUE.fondo], material),
    copias: { cuantas: [cuantos, 1, 1], paso: [BYTE, 0, 0] },
  };
}

interface Tapada {
  readonly id: string;
  readonly pieza: string;
  readonly desde: number;
  /** Cuántos bytes tapa. Puede no ser un número entero, porque la clase compacta empieza en medio de uno. */
  readonly cuantos: number;
  readonly dice: string;
  readonly material?: Material;
  readonly luz: number;
  /** Lo que mide como poco, para que quepa su nombre. Lo que sobra vuela sobre los bytes de al lado. */
  readonly ancho?: number;
}

function tapa({ id, pieza, desde, cuantos, dice, material = 'papel', luz, ancho = 0 }: Tapada): Solido {
  const [x, y, z] = sitioDe(Math.floor(desde));
  const desdeX = x + (desde - Math.floor(desde)) * BYTE;
  const mide = Math.max(ancho, cuantos * BYTE - 0.1);
  return caja(
    id,
    pieza,
    [desdeX + 0.05 + mide / 2, y + BLOQUE.alto, z],
    [mide, TAPA.alto, TAPA.fondo],
    material,
    { impresos: [letra(dice, 1.1)], luz, ...DESTAPA },
  );
}

/** Las gradas, con el número del byte en el que empieza cada una. La quinta sale de debajo cuando hace falta. */
function gradas(mide: 32 | 40): readonly Solido[] {
  return [0, 1, 2, 3, 4].flatMap((fila) => {
    const esta = fila < 4 || mide === 40;
    const [, y, z] = sitioDe((esta ? fila : 3) * 8);
    return [
      caja(
        `grada-${String(fila)}`,
        'objeto',
        [-1, 0, z],
        esta ? [8 * BYTE + 2.4, y, FILA - 0.05] : [8 * BYTE, y - 0.1, FILA - 0.3],
        'carton',
        { tono: fila % 2 === 0 ? 0 : -0.12 },
      ),
      caja(
        `grada-${String(fila)}-byte`,
        'objeto',
        [-4 * BYTE - 1.2, esta ? y : y - 0.3, z],
        [1.9, 0.12, TAPA.fondo],
        'papel',
        { impresos: esta ? [letra(String(fila * 8), 1)] : [] },
      ),
    ];
  });
}

function campos(estado: Estado): readonly Solido[] {
  const { maquina, mira } = estado;
  const { clase, id, x, viva, nombre, mide } = MAQUINAS[maquina];
  const encendido = (cual: string): number => (mira === cual ? 1 : 0);
  const cabecera = mira === 'objeto' ? 0.6 : 0;
  const dentro = clase === 'en-la-marca';
  // La clase compacta son los 22 bits de arriba de la marca, dos bytes y tres cuartos.
  const [desde, cuantos] = dentro ? [5.25, 2.75] : clase;
  const medias = (cual: string, pieza: string, [de, son]: Sitio, material: Material): readonly Solido[] => [
    bytes(`${cual}-bytes`, pieza, de, 4, material),
    bytes(`${cual}-bytes-de-mas`, pieza, son === 8 ? de + 4 : de, 4, material),
  ];
  const hueco = viva + 1;
  const [xDelHueco, yDelHueco, zDelHueco] = sitioDe(hueco);
  const sinUsar = maquina === 'referencias-enteras' ? 7 : 3;
  return [
    ...gradas(mide),
    bytes('marca-bytes', 'objeto/marca', 0, 8, 'cobre'),
    tapa({
      id: 'marca',
      pieza: 'objeto/marca',
      desde: 0,
      cuantos: dentro ? 5.25 : 8,
      dice: 'marca',
      material: 'cobre',
      luz: encendido('marca') || cabecera,
    }),
    ...medias('clase', 'objeto/clase', dentro ? [4, 4] : clase, 'cobre'),
    tapa({
      id: 'clase',
      pieza: 'objeto/clase',
      desde,
      cuantos,
      dice: 'clase',
      material: 'cobre',
      luz: encendido('clase') || (dentro ? encendido('marca') : 0) || cabecera,
    }),
    bytes('id-bytes', 'objeto/id', id, 4, 'papel'),
    tapa({
      id: 'id',
      pieza: 'objeto/id',
      desde: id,
      cuantos: 4,
      dice: 'id 7',
      luz: encendido('id'),
    }),
    bytes('x-bytes', 'objeto/x', x, 8, 'papel'),
    tapa({ id: 'x', pieza: 'objeto/x', desde: x, cuantos: 8, dice: 'x 0,5', luz: encendido('x') }),
    bytes('viva-byte', 'objeto/viva', viva, 1, 'papel'),
    tapa({
      id: 'viva',
      pieza: 'objeto/viva',
      desde: viva,
      cuantos: 1,
      dice: 'viva',
      luz: encendido('viva'),
      ancho: 3.1,
    }),
    caja(
      'hueco',
      'objeto/hueco',
      [xDelHueco + (sinUsar * BYTE) / 2, yDelHueco, zDelHueco],
      [sinUsar * BYTE - 0.1, 0.08, BLOQUE.fondo],
      'carton',
      { tono: -0.6 },
    ),
    ...medias('nombre', 'objeto/nombre', nombre, 'papel'),
    tapa({
      id: 'nombre',
      pieza: 'objeto/nombre',
      desde: nombre[0],
      cuantos: nombre[1],
      dice: 'nombre',
      luz: encendido('nombre') || (mira === 'texto' ? 0.4 : 0),
    }),
  ];
}

const LUPA = { y: SUELO + 5 * GRADA + 0.3, z: -7.6 } as const;

/** La marca vista de cerca. Con el objeto cerrado, donde estaban la edad y el hash hay parte de una dirección. */
function deCerca({ conHash, edad, cerrada, mira }: Estado): readonly Solido[] {
  const [, y, z] = sitioDe(0);
  const partes = [
    { id: 'etiqueta', ancho: 2.5, dice: cerrada ? '00' : '01' },
    { id: 'edad', ancho: 4.9, dice: cerrada ? '' : `edad ${String(edad)}` },
    {
      id: 'hash',
      ancho: 9.2,
      dice: cerrada ? 'una dirección' : `hash ${conHash ? '6e0be858' : '0'}`,
    },
  ] as const;
  const total = partes.reduce((suma, { ancho }) => suma + ancho + 0.12, 0);
  let desde = -total / 2;
  const fichas = partes.map(({ id, ancho, dice }): Solido => {
    const x = desde + ancho / 2 + 0.06;
    desde += ancho + 0.12;
    return caja(id, `objeto/marca/${id}`, [x, LUPA.y, LUPA.z], [ancho, 0.5, 2.1], 'cobre', {
      tono: cerrada && id !== 'etiqueta' ? -0.35 : 0.1,
      impresos: dice === '' ? [] : [letra(dice, 1.1)],
      luz: mira === id ? 1 : mira === 'marca' ? 0.3 : 0,
      aparte: [0, 0.5, 0],
      turno: 0.5,
    });
  });
  const raya = (lado: -1 | 1): Solido => ({
    id: `lupa-${lado === 1 ? 'derecha' : 'izquierda'}`,
    pieza: 'objeto/marca',
    forma: 'hilo',
    en: [lado * 4 * BYTE, y + BLOQUE.alto + TAPA.alto, z - 0.95],
    hasta: [(lado * total) / 2, LUPA.y, LUPA.z + 1],
    radio: 0.05,
    material: 'electrodo',
  });
  // Abierto no se ve: está dentro de la peana.
  const candado = { x: -total / 2 + 1.3, z: cerrada ? LUPA.z - 1.05 : LUPA.z } as const;
  const [alto, encima] = cerrada ? [0.7, LUPA.y + 0.5] : [0.02, LUPA.y - 0.3];
  return [
    caja('lupa', 'objeto/marca', [0, 0, LUPA.z], [total + 0.6, LUPA.y, 2.5], 'carton', { tono: -0.12 }),
    ...fichas,
    raya(-1),
    raya(1),
    // El cerrojo, colgado de la etiqueta.
    caja(
      'cerrojo',
      'objeto/marca/etiqueta',
      [candado.x, encima, candado.z],
      cerrada ? [1.3, alto, 0.6] : [0.6, alto, 0.4],
      'oro',
    ),
    {
      id: 'cerrojo-arco',
      pieza: 'objeto/marca/etiqueta',
      forma: 'hilo',
      en: [candado.x - 0.4, encima + alto * 0.9, candado.z],
      hasta: [candado.x + 0.4, encima + alto * 0.9, candado.z],
      radio: cerrada ? 0.13 : 0.01,
      arco: cerrada ? 0.9 : 0,
      material: 'aluminio',
    },
  ];
}

/** Lo que se corre la partícula cuando el recolector la copia a otro sitio. */
const MUDANZA: V3 = [0.9, 0, 1.5];

const correr = (solido: Solido, [dx, dy, dz]: V3): Solido => {
  const mover = ([x, y, z]: V3): V3 => [x + dx, y + dy, z + dz];
  return solido.forma === 'hilo'
    ? { ...solido, en: mover(solido.en), hasta: mover(solido.hasta) }
    : { ...solido, en: mover(solido.en) };
};

const VARIABLE = { x: -12.6, z: -5.3 } as const;

/** La variable, una caja con su nombre. Dentro no está el objeto, está el cordel que lleva a él. */
function variable(estado: Estado, [dx, , dz]: V3): readonly Solido[] {
  const { x, z } = VARIABLE;
  const luz = estado.mira === 'variable' ? 1 : 0;
  const pared = (cual: string, en: readonly [number, number], mide: readonly [number, number]): Solido =>
    caja(`variable-${cual}`, 'variable', [en[0], SUELO, en[1]], [mide[0], 0.9, mide[1]], 'laca', {
      luz: luz * 0.6,
    });
  const [xDelObjeto, yDelObjeto, zDelObjeto] = sitioDe(0);
  return [
    caja('variable-suelo', 'variable', [x, 0, z], [5.6, SUELO, 3.6], 'carton'),
    caja('variable-nombre', 'variable', [x - 1.65, SUELO, z], [1.7, 0.45, 2.8], 'papel', {
      impresos: [letra('p', 1.5)],
      luz,
    }),
    caja('variable-fondo', 'variable', [x + 0.85, SUELO, z], [3.3, 0.02, 2.8], 'laca'),
    pared('detras', [x + 0.85, z - 1.29], [3.3, 0.22]),
    pared('delante', [x + 0.85, z + 1.29], [3.3, 0.22]),
    pared('izquierda', [x - 0.69, z], [0.22, 2.36]),
    pared('derecha', [x + 2.39, z], [0.22, 2.36]),
    {
      id: 'variable-nudo',
      pieza: 'variable',
      forma: 'cilindro',
      en: [x + 0.85, SUELO + 0.02, z],
      mide: [1.1, 0.3, 1.1],
      material: 'cobre',
      luz: Math.max(luz, 0.15),
    },
    ...flecha(
      'variable-cordel',
      'variable',
      [x + 0.85, SUELO + 0.3, z],
      [xDelObjeto + dx + 0.3, yDelObjeto + BLOQUE.alto + TAPA.alto, zDelObjeto + dz - 0.5],
      { arco: 1.7, radio: 0.14 },
      { luz: Math.max(luz, estado.mira === 'objeto' ? 0.6 : 0.15) },
    ),
  ];
}

/** El rótulo de la máquina y lo que mide en ella la partícula. */
function laMaquina({ maquina, mira }: Estado): readonly Solido[] {
  const { dice, mide } = MAQUINAS[maquina];
  const luz = mira === 'objeto' ? 1 : 0;
  return [
    caja('maquina-suelo', 'objeto', [11.7, 0, -3.6], [6, SUELO, 4.5], 'carton', { tono: -0.12 }),
    caja('maquina', 'objeto', [11.7, SUELO, -4.6], [5.4, 0.35, 1.9], 'resina', {
      impresos: [letra(dice, 1.1, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
    }),
    caja('mide', 'objeto', [11.7, SUELO, -2.5], [5.4, 0.3, 1.9], 'papel', {
      impresos: [letra(`${String(mide)} bytes`, 1.1)],
      luz: maquina === 'java-21' ? luz : 0.5,
    }),
  ];
}

const DESCRIPCION: V3 = [-12.4, SUELO, 0.7];
const TEXTO = { antes: [11.7, SUELO, 3.6], despues: [13.6, SUELO, 6.4] } as const satisfies Readonly<
  Record<string, V3>
>;

function losDeFuera(estado: Estado, [dx, , dz]: V3): readonly Solido[] {
  const { maquina, mudado, mira } = estado;
  const { clase, nombre, mide } = MAQUINAS[maquina];
  const dentro = clase === 'en-la-marca';
  const [xClase, yClase, zClase] = sitioDe(dentro ? 6 : clase[0]);
  const [xNombre, yNombre, zNombre] = sitioDe(nombre[0] + nombre[1] - 1);
  const arriba = BLOQUE.alto + TAPA.alto;
  const [x, y, z] = DESCRIPCION;
  const enTexto = mudado === 'nada' ? TEXTO.antes : TEXTO.despues;
  const luzDeClase = mira === 'clase' || mira === 'descripcion' ? 1 : 0.15;
  const luzDeNombre = mira === 'nombre' || mira === 'texto' ? 1 : 0.15;
  const luz = mira === 'descripcion' ? 1 : 0;
  return [
    caja('descripcion', 'descripcion', [x, 0, z], [7, SUELO + 0.5, 5.6], 'oxido', { tono: GRIS }),
    caja('descripcion-nombre', 'descripcion', [x, y + 0.5, z - 1.65], [6.4, 0.35, 1.9], 'papel', {
      impresos: [letra('Particula', 1.05)],
      luz,
      aparte: [0, 0.6, 0],
      turno: 0.4,
    }),
    ...[`mide ${String(mide)}`, `nombre ${String(nombre[0])}`].map((dice, i) =>
      caja(
        `descripcion-${String(i)}`,
        'descripcion',
        [x, y + 0.5, z + 0.15 + i * 1.65],
        [6.4, 0.15, 1.5],
        'papel',
        { tono: -0.12, impresos: [letra(dice, 0.98)], luz: luz * 0.4, aparte: [0, 0.6, 0], turno: 0.4 },
      ),
    ),
    ...flecha(
      'clase-cordel',
      'objeto/clase',
      // Con la clase dentro de la marca viene de más lejos: sale por delante de las letras y salta los números.
      [xClase + dx + 0.35, yClase + arriba, zClase + dz + (dentro ? 0.9 : -0.8)],
      dentro ? [x, y + 0.5, z - 2.7] : [x + 3.2, y + 0.5, z - 2.55],
      { arco: 1.1, radio: 0.13 },
      { luz: luzDeClase },
    ),
    // Donde estaba el texto, si el recolector se lo ha llevado.
    caja('texto-antes', 'texto', TEXTO.antes, [6, 0.02, 2.4], 'carton', { tono: -0.35 }),
    caja('texto', 'texto', enTexto, [6, 0.6, 2.4], 'oxido', { tono: GRIS }),
    caja('texto-letras', 'texto', [enTexto[0], enTexto[1] + 0.6, enTexto[2]], [5, 0.3, 1.8], 'papel', {
      impresos: [letra('"azul"', 1.15)],
      luz: mira === 'texto' ? 1 : 0,
      aparte: [0, 0.6, 0],
      turno: 0.4,
    }),
    ...flecha(
      'nombre-cordel',
      'objeto/nombre',
      [xNombre + dx + BYTE * 0.7, yNombre + arriba, zNombre + dz],
      [enTexto[0] - 2.8, enTexto[1] + 0.6, enTexto[2]],
      { arco: 1.1, radio: 0.13 },
      { luz: luzDeNombre },
    ),
  ];
}

function todo(estado: Estado): readonly Solido[] {
  const corre: V3 = estado.mudado === 'los-dos' ? MUDANZA : [0, 0, 0];
  const objeto = [...campos(estado), ...deCerca(estado)].map((solido) => correr(solido, corre));
  return [...objeto, ...variable(estado, corre), ...laMaquina(estado), ...losDeFuera(estado, corre)];
}

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
