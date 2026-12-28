/**
 * Al fondo, los tres talleres que trabajan una vez, al hacer el nivel. Delante, los nueve puestos de cada imagen, y la
 * cinta por la que pasan las paredes. La de cobre es la que se sigue hasta la pantalla. Las otras tres se quedan por el
 * camino, y caen delante del puesto en el que se descartan.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Taller = 'cortar' | 'iluminar' | 'ver';
type Puesto =
  | 'hoja'
  | 'marcar'
  | 'recorrer'
  | 'aristas'
  | 'tramos'
  | 'superficies'
  | 'textura'
  | 'profundidad'
  | 'entidades';

export interface Estado {
  /** Dónde está la pared que se sigue, o `null` si todavía no ha salido de la cinta. */
  readonly pared: Taller | Puesto | null;
  /** Cuántas de las otras tres se han descartado ya. */
  readonly caidas: number;
  /** Si se enciende la pared que se sigue o la última que ha caído. */
  readonly luz: 'pared' | 'caida' | null;
}
export const REPOSO: Estado = { pared: 'profundidad', caidas: 3, luz: null };

const EN_ORDEN: readonly (Taller | Puesto)[] = [
  'cortar',
  'iluminar',
  'ver',
  'marcar',
  'aristas',
  'tramos',
  'superficies',
  'textura',
  'profundidad',
];
export const estadoDelPaso = pasosDe({
  'una-pared-que-se-ve': EN_ORDEN.map((pared): Estado => ({ pared, caidas: 0, luz: 'pared' })),
  'una-pared-que-no': [1, 2, 3].map((caidas): Estado => ({ pared: null, caidas, luz: 'caida' })),
}) satisfies EstadoDelPaso<Estado>;

/* — Las medidas ——————————————————————————————————————————————————————————————— */

const SUELO = 0.4;
/** Lo que no está todavía se queda dentro del cartón, donde no se ve. */
const DENTRO = 0.1;
const DERECHA = 23;
const RENDIJA = 0.25;

const TALLERES: readonly { readonly id: Taller; readonly nombre: string }[] = [
  { id: 'cortar', nombre: 'cortar' },
  { id: 'iluminar', nombre: 'iluminar' },
  { id: 'ver', nombre: 'ver' },
];
const TALLER = { ancho: 15, z: -5.3, fondo: 6.2 };
const enTaller = (cual: Taller): number =>
  (TALLERES.findIndex(({ id }) => id === cual) - 1) * (TALLER.ancho + 0.45);

const PUESTOS: readonly { readonly id: Puesto; readonly nombre: string; readonly ancho: number }[] = [
  { id: 'hoja', nombre: 'hoja', ancho: 4.3 },
  { id: 'marcar', nombre: 'marcar', ancho: 4.6 },
  { id: 'recorrer', nombre: 'recorrer', ancho: 5 },
  { id: 'aristas', nombre: 'aristas', ancho: 4.6 },
  { id: 'tramos', nombre: 'tramos', ancho: 4.6 },
  { id: 'superficies', nombre: 'caché', ancho: 4.4 },
  { id: 'textura', nombre: 'pintar', ancho: 4.5 },
  { id: 'profundidad', nombre: 'profundidad', ancho: 6.5 },
  { id: 'entidades', nombre: 'monstruos', ancho: 5.5 },
];
const PUESTO = { z: 2, fondo: 7, dibujo: 0.9, nombre: 4.6 };
function enPuesto(cual: Puesto): number {
  const lugar = PUESTOS.findIndex(({ id }) => id === cual);
  const antes = PUESTOS.slice(0, lugar).reduce((va, { ancho }) => va + ancho + RENDIJA, 0);
  return -DERECHA + antes + (PUESTOS[lugar]?.ancho ?? 0) / 2;
}
const CINTA = { z: 7, fondo: 2.4 };
const CAIDA = 9.7;

/* — La pared que se sigue y las que no llegan —————————————————————————————————— */

const LOSA: V3 = [2.8, 0.45, 1.5];
const EN_LA_CINTA = SUELO + 0.05;

const esTaller = (cual: Taller | Puesto): cual is Taller => TALLERES.some(({ id }) => id === cual);

function seguida({ pared, luz }: Estado): Solido {
  const mas: Mas = { luz: luz === 'pared' ? 1 : 0, aparte: [0, 0, 1.5], turno: 0.5 };
  if (pared === null)
    return caja('pared', 'imagen', [enPuesto('hoja'), DENTRO, CINTA.z], [1, 0.1, 1], 'cobre');
  if (esTaller(pared))
    return caja(
      'pared',
      pared,
      [enTaller(pared) + SITIO_EN_EL_TALLER, SUELO, TALLER.z - 0.9],
      LOSA,
      'cobre',
      mas,
    );
  return caja('pared', pared, [enPuesto(pared), EN_LA_CINTA, CINTA.z], LOSA, 'cobre', mas);
}

/** En qué puesto se descarta cada una de las otras tres. */
export const SE_CAEN: readonly Puesto[] = ['marcar', 'recorrer', 'tramos'];

function descartadas({ caidas, luz }: Estado): readonly Solido[] {
  return SE_CAEN.map((puesto, i) => {
    const cayo = i < caidas;
    return caja(
      `descartada-${puesto}`,
      puesto,
      [enPuesto(puesto) + 0.3, cayo ? 0 : DENTRO, cayo ? CAIDA : CINTA.z],
      cayo ? LOSA : [1, 0.1, 1],
      'ceramica',
      {
        giro: cayo ? [0, 14 + i * 6, 0] : [0, 0, 0],
        luz: cayo && luz === 'caida' && i === caidas - 1 ? 1 : 0,
        aparte: [0, 0, 1.5],
        turno: 0,
      },
    );
  });
}

/* — Los tres talleres —————————————————————————————————————————————————————————— */

/** A la derecha de cada taller hay sitio para la pared que se sigue. */
const SITIO_EN_EL_TALLER = 5.2;

type Pon = (id: string, en: V3, mide: V3, mas?: Mas & { readonly material?: Solido['material'] }) => Solido;
const deLaPieza =
  (pieza: string, comun: Mas): Pon =>
  (id, en, mide, { material = 'papel', ...mas } = {}) =>
    caja(`${pieza}-${id}`, pieza, en, mide, material, { ...comun, ...mas });

/** Un plano con sus paredes, la cuchilla que lo parte y el árbol que sale. */
function cortar(x: number, z: number, pon: Pon, comun: Mas): readonly Solido[] {
  const y = SUELO + 0.15;
  const nodos: readonly (readonly [number, number])[] = [
    [1.6, -1.6],
    [0.6, 0],
    [2.6, 0],
    [0, 1.6],
    [1.4, 1.6],
  ];
  const ramas: readonly (readonly [number, number])[] = [
    [0, 1],
    [0, 2],
    [1, 3],
    [1, 4],
  ];
  return [
    pon('plano', [x - 4, SUELO, z], [5.6, 0.15, 4.4]),
    ...(
      [
        [-6.4, 0, 0.3, 3.8],
        [-1.6, 0, 0.3, 3.8],
        [-4, -1.8, 4.6, 0.3],
        [-4, 1.8, 4.6, 0.3],
        [-4.9, 0.3, 0.3, 2.7],
        [-3, -0.9, 2.6, 0.3],
      ] as const
    ).map(([dx, dz, ancho, fondo], i) =>
      pon(`muro-${String(i)}`, [x + dx, y, z + dz], [ancho, 0.7, fondo], { material: 'aluminio' }),
    ),
    pon('cuchilla', [x - 3.7, y, z], [0.12, 2, 4.8], { material: 'cobre' }),
    ...ramas.map(([de, a], i): Solido => {
      const [x0, z0] = nodos[de] ?? [0, 0];
      const [x1, z1] = nodos[a] ?? [0, 0];
      return {
        ...comun,
        id: `cortar-rama-${String(i)}`,
        pieza: 'cortar',
        forma: 'hilo',
        en: [x + x0, SUELO + 0.25, z + z0],
        hasta: [x + x1, SUELO + 0.25, z + z1],
        radio: 0.09,
        arco: 0,
        material: 'aluminio',
      };
    }),
    ...nodos.map(([dx, dz], i) => pon(`nodo-${String(i)}`, [x + dx, SUELO, z + dz], [0.95, 0.5, 0.8])),
  ];
}

/** Una lámpara y la pared a la que alumbra, con una medida en cada cuadro: cuanto más cerca, más clara. */
function iluminar(x: number, z: number, pon: Pon, comun: Mas): readonly Solido[] {
  const [columnas, filas] = [5, 4];
  const lado = 1.05;
  return [
    pon('pie', [x - 6, SUELO, z + 0.6], [1.5, 0.3, 1.5], { material: 'aluminio' }),
    pon('palo', [x - 6, SUELO, z + 0.6], [0.25, 2, 0.25], { material: 'aluminio' }),
    {
      ...comun,
      id: 'iluminar-bombilla',
      pieza: 'iluminar',
      forma: 'esfera',
      en: [x - 6, SUELO + 1.8, z + 0.6],
      mide: [1.4, 1.4, 1.4],
      material: 'oro',
    },
    ...Array.from({ length: columnas * filas }, (_, i) => {
      const [columna, fila] = [i % columnas, Math.floor(i / columnas)];
      const lejos = Math.hypot(columna + 0.6, fila - 1.9);
      return pon(
        `medida-${String(i)}`,
        [x - 3.9 + columna * lado, SUELO, z + (fila - 1.5) * lado],
        [lado - 0.08, 0.3, lado - 0.08],
        { material: 'ceramica', tono: 0.55 - lejos * 0.28 },
      );
    }),
  ];
}

/** Dos salas con un hueco en medio. Desde una se llega con la vista a parte de la otra. */
function ver(x: number, z: number, pon: Pon, comun: Mas): readonly Solido[] {
  const desde: V3 = [x - 5.8, SUELO + 0.5, z];
  const muro = (id: string, dz: number, fondo: number): Solido =>
    pon(id, [x - 2.8, SUELO, z + dz], [0.35, 1.5, fondo], { material: 'aluminio' });
  return [
    pon('sala-de-aqui', [x - 4.9, SUELO, z], [3.6, 0.12, 4.6]),
    pon('sala-de-alla', [x - 0.5, SUELO, z], [4.2, 0.12, 4.6]),
    muro('muro-de-atras', -1.45, 1.7),
    muro('muro-de-delante', 1.45, 1.7),
    {
      ...comun,
      id: 'ver-ojo',
      pieza: 'ver',
      forma: 'esfera',
      en: [desde[0], SUELO + 0.1, desde[2]],
      mide: [1, 1, 1],
      material: 'papel',
    },
    pon('pupila', [desde[0] + 0.35, SUELO + 0.45, desde[2]], [0.4, 0.4, 0.4], { material: 'resina' }),
    ...[-1.7, 0, 1.7].map((dz, i): Solido => ({
      ...comun,
      id: `ver-vista-${String(i)}`,
      pieza: 'ver',
      forma: 'hilo',
      en: [desde[0] + 0.6, SUELO + 0.6, z],
      hasta: [x + 1.5, SUELO + 0.6, z + dz],
      radio: 0.09,
      arco: 0,
      material: 'cobre',
    })),
  ];
}

const DE_TALLER = { cortar, iluminar, ver } as const;

function talleres(): readonly Solido[] {
  const fuera: Mas = { aparte: [0, 0, -3], turno: 0.6 };
  return [
    caja(
      'mesa-de-antes',
      'antes',
      [0, 0, TALLER.z],
      [2 * DERECHA + 0.4, 0.2, TALLER.fondo + 0.7],
      'aluminio',
      {
        aparte: [0, -1, -3],
        turno: 0.6,
      },
    ),
    ...TALLERES.flatMap(({ id, nombre }) => {
      const x = enTaller(id);
      const comun: Mas = fuera;
      return [
        caja(`taller-${id}`, id, [x, 0.2, TALLER.z], [TALLER.ancho, SUELO - 0.2, TALLER.fondo], 'carton', {
          ...fuera,
          impresos: [letra(nombre, 1.55, [SITIO_EN_EL_TALLER - 0.5, 2.1], { letra: 'interfaz' })],
        }),
        ...DE_TALLER[id](x, TALLER.z, deLaPieza(id, comun), comun),
      ];
    }),
  ];
}

/* — Los nueve puestos ——————————————————————————————————————————————————————————— */

/** La pantalla, con lo que se ve en ella: la pared al fondo y, delante, una columna que la tapa por el medio. */
const PANTALLA = { ancho: 3.9, fondo: 3.3, alto: 0.3 };
const PARED = { ancho: 3.2, arriba: -1.15, abajo: 0.75 };
const COLUMNA = { ancho: 0.8, arriba: -1.35, abajo: 1.2 };
const SOBRE = SUELO + PANTALLA.alto;

const pantalla = (x: number, z: number, pon: Pon): Solido =>
  pon('pantalla', [x, SUELO, z], [PANTALLA.ancho, PANTALLA.alto, PANTALLA.fondo], { material: 'resina' });

type Dibuja = (x: number, z: number, pon: Pon, comun: Mas, luz: number) => readonly Solido[];

/** Se baja por una rama en cada nodo, hasta la hoja donde está el ojo. */
const hoja: Dibuja = (x, z, pon, comun) => {
  const camino: readonly (readonly [number, number])[] = [
    [0, -2],
    [-0.8, -0.7],
    [0, 0.6],
  ];
  const fuera: readonly (readonly [number, number])[] = [
    [1, -0.8],
    [-1.6, 0.6],
    [-0.8, 1.9],
  ];
  const fin: readonly [number, number] = [0.9, 1.8];
  const hilo = (
    id: string,
    de: readonly [number, number],
    a: readonly [number, number],
    radio: number,
  ): Solido => ({
    ...comun,
    id: `hoja-${id}`,
    pieza: 'hoja',
    forma: 'hilo',
    en: [x + de[0], SUELO + 0.3, z + de[1]],
    hasta: [x + a[0], SUELO + 0.3, z + a[1]],
    radio,
    arco: 0,
    material: radio > 0.1 ? 'cobre' : 'aluminio',
  });
  return [
    ...camino.map((nodo, i) => hilo(`baja-${String(i)}`, nodo, camino[i + 1] ?? fin, 0.13)),
    ...camino.flatMap((nodo, i) =>
      fuera[i] === undefined ? [] : [hilo(`deja-${String(i)}`, nodo, fuera[i], 0.07)],
    ),
    ...camino.map(([dx, dz], i) => pon(`nodo-${String(i)}`, [x + dx, SUELO, z + dz], [0.8, 0.55, 0.7])),
    ...fuera.map(([dx, dz], i) =>
      pon(`sin-mirar-${String(i)}`, [x + dx, SUELO, z + dz], [0.6, 0.4, 0.55], {
        material: 'aluminio',
        tono: -0.3,
      }),
    ),
    {
      ...comun,
      id: 'hoja-ojo',
      pieza: 'hoja',
      forma: 'esfera',
      en: [x + fin[0], SUELO, z + fin[1]],
      mide: [1.2, 1.2, 1.2],
      material: 'papel',
    },
    pon('pupila', [x + fin[0] + 0.1, SUELO + 0.65, z + fin[1] + 0.35], [0.45, 0.45, 0.45], {
      material: 'resina',
    }),
  ];
};

/** Las hojas del nivel. Las que se pueden ver desde aquí llevan clavada su marca. */
const marcar: Dibuja = (x, z, pon, _comun, luz) =>
  Array.from({ length: 9 }, (_, i): readonly Solido[] => {
    const en: V3 = [x + ((i % 3) - 1) * 1.35, SUELO, z + (Math.floor(i / 3) - 1) * 1.35];
    const seVe = [1, 2, 4, 5, 7].includes(i);
    const suya = i === 5;
    return [
      pon(`celda-${String(i)}`, en, [1.2, 0.25, 1.2], { tono: seVe ? 0 : -0.3, luz: suya ? luz : 0 }),
      ...(seVe
        ? [
            pon(`marca-${String(i)}`, [en[0], SUELO + 0.25, en[2]], [0.3, 0.9, 0.3], {
              material: 'cobre',
              luz: suya ? luz : 0,
            }),
          ]
        : []),
    ];
  }).flat();

/** Lo que abarca la vista, y las cajas de tres ramas: una dentro, otra a un lado y otra a la espalda. */
const recorrer: Dibuja = (x, z, pon, comun) => [
  ...[-1.9, 1.9].map((dx, i): Solido => ({
    ...comun,
    id: `recorrer-borde-${String(i)}`,
    pieza: 'recorrer',
    forma: 'hilo',
    en: [x, SUELO + 0.2, z + 1.1],
    hasta: [x + dx, SUELO + 0.2, z - 2.3],
    radio: 0.1,
    arco: 0,
    material: 'cobre',
  })),
  pon('dentro', [x, SUELO, z - 1.3], [1.3, 1, 1.1]),
  pon('a-un-lado', [x + 1.7, SUELO, z + 0.5], [1, 0.3, 1.1], { material: 'aluminio', tono: -0.4 }),
  pon('detras', [x - 1, SUELO, z + 2], [1.5, 0.3, 0.8], { material: 'aluminio', tono: -0.4 }),
  {
    ...comun,
    id: 'recorrer-ojo',
    pieza: 'recorrer',
    forma: 'esfera',
    en: [x, SUELO, z + 1.1],
    mide: [0.8, 0.8, 0.8],
    material: 'papel',
  },
];

/** Los bordes de la pared y los de la columna, sin nada pintado todavía. */
const aristas: Dibuja = (x, z, pon, _comun, luz) => {
  const marco = (
    quien: string,
    { ancho, arriba, abajo }: typeof PARED,
    material: 'cobre' | 'aluminio',
    encendida: number,
  ): readonly Solido[] => {
    const grueso = 0.18;
    const medio = z + (arriba + abajo) / 2;
    const mas = { material, luz: encendida };
    return [
      ...[-1, 1].map((lado) =>
        pon(
          `${quien}-${lado < 0 ? 'izquierda' : 'derecha'}`,
          [x + (lado * ancho) / 2, SOBRE, medio],
          [grueso, 0.2, abajo - arriba],
          mas,
        ),
      ),
      ...[arriba, abajo].map((dz, i) =>
        pon(`${quien}-${i === 0 ? 'arriba' : 'abajo'}`, [x, SOBRE, z + dz], [ancho, 0.2, grueso], mas),
      ),
    ];
  };
  return [
    pantalla(x, z, pon),
    ...marco('pared', PARED, 'cobre', luz),
    ...marco('columna', COLUMNA, 'aluminio', 0),
  ];
};

/** Las líneas en las que se corta la pared, y lo que le queda a cada lado de la columna. */
const FILAS = 5;
const alto = (PARED.abajo - PARED.arriba) / FILAS;
const enLaLinea = (i: number): number => PARED.arriba + (i + 0.5) * alto;
const LADOS = [-1, 1].map((lado) => ({
  lado: lado < 0 ? 'izquierda' : 'derecha',
  x: (lado * (PARED.ancho + COLUMNA.ancho)) / 4,
  ancho: (PARED.ancho - COLUMNA.ancho) / 2 - 0.12,
}));

const tramos: Dibuja = (x, z, pon, _comun, luz) => [
  pantalla(x, z, pon),
  ...Array.from({ length: FILAS }, (_, i) => [
    ...LADOS.map(({ lado, x: dx, ancho }) =>
      pon(`${lado}-${String(i)}`, [x + dx, SOBRE, z + enLaLinea(i)], [ancho, 0.2, alto - 0.14], {
        material: 'cobre',
        luz,
      }),
    ),
    pon(`columna-${String(i)}`, [x, SOBRE, z + enLaLinea(i)], [COLUMNA.ancho - 0.1, 0.2, alto - 0.14], {
      material: 'aluminio',
    }),
  ]).flat(),
];

/** Las paredes que ya tienen su luz mezclada, cada una con su sombra. La que se sigue está en medio. */
const superficies: Dibuja = (x, z, pon, _comun, luz) =>
  [-1.5, 0, 1.5].flatMap((dz, cual) =>
    [0, 1, 2, 3].map((i) =>
      pon(`${String(cual)}-${String(i)}`, [x + (i - 1.5) * 0.9, SUELO, z + dz], [0.9, 0.35, 1.25], {
        material: cual === 1 ? 'cobre' : 'ceramica',
        tono: 0.35 - i * 0.25,
        canto: 0.01,
        luz: cual === 1 ? luz : 0,
      }),
    ),
  );

/** La pared pintada: ladrillos en cada línea, y la columna delante. */
const textura: Dibuja = (x, z, pon, _comun, luz) => [
  pantalla(x, z, pon),
  ...Array.from({ length: FILAS }, (_, i) =>
    LADOS.flatMap(({ lado, x: dx, ancho }) =>
      [0, 1].map((ladrillo) => {
        const corto = (i + ladrillo) % 2 === 0;
        const mide = ancho * (corto ? 0.38 : 0.62);
        const enSuLado = ladrillo === 0 ? -ancho / 2 + mide / 2 : ancho / 2 - mide / 2;
        return pon(
          `${lado}-${String(i)}-${String(ladrillo)}`,
          [x + dx + enSuLado, SOBRE, z + enLaLinea(i)],
          [mide - 0.04, 0.2, alto - 0.05],
          { material: 'cobre', tono: corto ? -0.25 : 0.1, luz },
        );
      }),
    ),
  ).flat(),
  pon(
    'columna',
    [x, SOBRE, z + (COLUMNA.arriba + COLUMNA.abajo) / 2],
    [COLUMNA.ancho - 0.1, 0.2, COLUMNA.abajo - COLUMNA.arriba],
    { material: 'aluminio' },
  ),
];

/** Lo cerca que está cada punto, como altura. La pared va de lejos a cerca, y la columna está delante. */
const profundidad: Dibuja = (x, z, pon, _comun, luz) => {
  const medio = z + (PARED.arriba + PARED.abajo) / 2;
  return [
    pantalla(x, z, pon),
    ...LADOS.flatMap(({ lado, x: dx, ancho }, cual) =>
      [0, 1, 2].map((i) =>
        pon(
          `${lado}-${String(i)}`,
          [x + dx + (i - 1) * (ancho / 3), SOBRE, medio],
          [ancho / 3, 0.25 + (cual * 3 + i) * 0.12, PARED.abajo - PARED.arriba],
          { material: 'cobre', luz },
        ),
      ),
    ),
    pon(
      'columna',
      [x, SOBRE, z + (COLUMNA.arriba + COLUMNA.abajo) / 2],
      [COLUMNA.ancho - 0.1, 1.7, COLUMNA.abajo - COLUMNA.arriba],
      { material: 'aluminio' },
    ),
  ];
};

/** Un monstruo que asoma por detrás de la columna. */
const entidades: Dibuja = (x, z, pon, comun) => {
  const [mx, mz] = [x + 0.5, z - 0.4];
  const bola = (id: string, en: V3, mide: number, material: 'laca' | 'papel'): Solido => ({
    ...comun,
    id: `entidades-${id}`,
    pieza: 'entidades',
    forma: 'esfera',
    en,
    mide: [mide, mide, mide],
    material,
  });
  return [
    pon('suelo', [x, SUELO, z], [4.4, 0.12, 4.2]),
    pon('cuerpo', [mx, SUELO + 0.12, mz], [1.6, 1.5, 1.1], { material: 'laca', canto: 0.3 }),
    bola('cabeza', [mx, SUELO + 1.5, mz], 1.3, 'laca'),
    bola('ojo-izquierdo', [mx - 0.28, SUELO + 2.15, mz + 0.42], 0.34, 'papel'),
    bola('ojo-derecho', [mx + 0.28, SUELO + 2.15, mz + 0.42], 0.34, 'papel'),
    ...[-1, 1].map((lado) =>
      pon(
        `brazo-${lado < 0 ? 'izquierdo' : 'derecho'}`,
        [mx + lado * 1.05, SUELO + 0.5, mz + 0.35],
        [0.45, 0.45, 1.3],
        {
          material: 'laca',
          canto: 0.2,
        },
      ),
    ),
    pon('columna', [x - 0.9, SUELO + 0.12, z + 1.1], [0.95, 2.6, 0.95], { material: 'aluminio' }),
  ];
};

const DE_PUESTO: Readonly<Record<Puesto, Dibuja>> = {
  hoja,
  marcar,
  recorrer,
  aristas,
  tramos,
  superficies,
  textura,
  profundidad,
  entidades,
};

function puestos({ pared, luz }: Estado): readonly Solido[] {
  return PUESTOS.flatMap(({ id, nombre, ancho }, i) => {
    const x = enPuesto(id);
    const comun: Mas = { aparte: [(i - 4) * 0.35, 0, 0], turno: 0.3 };
    const suya = luz === 'pared' && pared === id ? 1 : 0;
    return [
      caja(`puesto-${id}`, id, [x, 0, PUESTO.z], [ancho, SUELO, PUESTO.fondo], 'carton', {
        ...comun,
        impresos: [letra(nombre, 1.35, [0, PUESTO.nombre - PUESTO.z], { letra: 'interfaz' })],
      }),
      ...DE_PUESTO[id](x, PUESTO.dibujo, deLaPieza(id, comun), comun, suya),
    ];
  });
}

const cinta = (): Solido =>
  caja('cinta', 'imagen', [0, 0, CINTA.z], [2 * DERECHA, SUELO + 0.05, CINTA.fondo], 'resina', {
    aparte: [0, 0, 1.5],
    turno: 0.5,
  });

const solidos = (estado: Estado): readonly Solido[] => [
  ...talleres(),
  ...puestos(estado),
  cinta(),
  seguida(estado),
  ...descartadas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
