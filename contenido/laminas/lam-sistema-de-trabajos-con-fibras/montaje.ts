/**
 * Al fondo, los seis núcleos con un hilo atornillado a cada uno, y sobre cada hilo, la fibra que está usando: un vaso,
 * con el trabajo encima. Delante, las tres colas, el contador, la fibra que espera y las libres. La de `animar_todos` es
 * de cobre: sale de un hilo, espera en la lista y sigue en otro.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** El hilo en el que corre la función que anima a todos, o `null` si está en la lista de espera. */
  readonly principal: number | null;
  /** El primer trabajo que queda en la cola, o `null` si no queda ninguno. */
  readonly primero: number | null;
  /** Si los seis hilos están animando objetos. */
  readonly animan: boolean;
  /** Los que faltan por acabar. */
  readonly faltan: number | null;
  /** Dónde está la fibra con la que sigue el hilo que lanzó los cien. */
  readonly relevo: 'libre' | 'recien-cogida' | 'en-el-hilo';
  readonly ahora: 'principal' | 'cola' | 'contador' | 'relevo' | 'trabajos' | null;
}
const LANZA: Estado = {
  principal: 2,
  primero: null,
  animan: false,
  faltan: null,
  relevo: 'libre',
  ahora: 'principal',
};
const ESPERA: Estado = { ...LANZA, principal: null, primero: 1, faltan: 100 };
/** Con 34 hechos y seis a medias, quedan 60 en la cola. */
const A_MEDIAS: Estado = {
  principal: null,
  primero: 41,
  animan: true,
  faltan: 66,
  relevo: 'en-el-hilo',
  ahora: 'trabajos',
};
const HECHOS: Estado = { ...A_MEDIAS, primero: null, animan: false, faltan: 0 };
export const REPOSO: Estado = { ...A_MEDIAS, ahora: null };

export const estadoDelPaso = pasosDe({
  'animar-cien-objetos': [
    LANZA,
    { ...LANZA, primero: 1, ahora: 'cola' },
    { ...LANZA, primero: 1, faltan: 100, ahora: 'contador' },
    ESPERA,
    { ...ESPERA, relevo: 'recien-cogida', ahora: 'relevo' },
    A_MEDIAS,
    { ...HECHOS, ahora: 'contador' },
    { ...HECHOS, ahora: 'principal' },
    { ...HECHOS, principal: 5, ahora: 'principal' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Dónde va cada cosa ————————————————————————————————————————————————————————— */

const SUELO = 0.4;
/** Lo que no está se queda dentro del cartón, donde no se ve. */
const DENTRO = 0.1;
const HILOS = [1, 2, 3, 4, 5, 6] as const;
const PUESTO = { ancho: 7.3, fondo: 6.4, z: -6.3 };
const enHilo = (hilo: number): number => (hilo - 3.5) * (PUESTO.ancho + 0.35);
/** El núcleo, y encima el hilo: ahí se apoyan las fibras. */
const NUCLEO = 0.5;
const SOBRE_EL_HILO = NUCLEO + 0.4;

const DELANTE = { z: 2.7, fondo: 10 };
const LETRERO = 5.6;
/** De izquierda a derecha: el contador, la lista de espera y las fibras libres. */
const CONTADOR = { x: -0.3, ancho: 8.4 };
const LISTA = { x: 8.4, ancho: 8 };
const LIBRES = { x: 17.9, ancho: 10 };

const VASO: V3 = [3, 1.5, 3];
const FIBRA_Z = -7;
const sobreElHilo = (hilo: number): V3 => [enHilo(hilo), SOBRE_EL_HILO, FIBRA_Z];
const EN_LA_LISTA: V3 = [LISTA.x, SUELO, -0.2];
const enLasLibres = (cual: number): V3 => [
  LIBRES.x + ((cual % 3) - 1) * 3.2,
  SUELO,
  -0.4 + Math.floor(cual / 3) * 3.2,
];

/* — Los hilos ————————————————————————————————————————————————————————————————— */

function hilos(): readonly Solido[] {
  return HILOS.flatMap((hilo): readonly Solido[] => {
    const x = enHilo(hilo);
    const mas: Mas = { aparte: [0, 0, -2], turno: 0.6 };
    const [ancho, fondo] = [PUESTO.ancho - 0.9, PUESTO.fondo - 0.8];
    return [
      caja(
        `nucleo-${String(hilo)}`,
        'nucleos',
        [x, 0, PUESTO.z],
        [PUESTO.ancho, NUCLEO, PUESTO.fondo],
        'silicio',
        {
          aparte: [0, -2.2, -2],
          turno: 0.6,
        },
      ),
      caja(
        `hilo-${String(hilo)}`,
        'hilos',
        [x, NUCLEO, PUESTO.z],
        [ancho, SOBRE_EL_HILO - NUCLEO, fondo],
        'carton',
        {
          ...mas,
          impresos: [letra(`hilo ${String(hilo)}`, 1.6, [0, 1.75], { letra: 'interfaz' })],
        },
      ),
      // Atornillado: no se cambia de núcleo.
      ...([-1, 1] as const).flatMap((lado) =>
        ([-1, 1] as const).map((punta): Solido => ({
          ...mas,
          id: `tornillo-${String(hilo)}-${String(lado)}-${String(punta)}`,
          pieza: 'hilos',
          forma: 'cilindro',
          en: [x + lado * (ancho / 2 - 0.45), SOBRE_EL_HILO, PUESTO.z + punta * (fondo / 2 - 0.45)],
          mide: [0.55, 0.22, 0.55],
          material: 'aluminio',
        })),
      ),
    ];
  });
}

/* — Las fibras ———————————————————————————————————————————————————————————————— */

interface Fibra {
  readonly id: string;
  readonly pieza: string;
  readonly en: V3;
  readonly lleno: number;
  readonly luz: number;
  readonly material?: 'cobre' | 'ceramica';
}
const fibra = ({ id, pieza, en, lleno, luz, material = 'ceramica' }: Fibra): Solido => ({
  id,
  pieza,
  forma: 'vaso',
  en,
  mide: VASO,
  pared: 0.28,
  lleno,
  luz,
  material,
  aparte: [0, 2, 0],
  turno: 0.3,
});

/** Lo que hay en cada fibra, escrito en una ficha que se apoya en el borde del vaso. */
const encima = ([x, y, z]: V3): V3 => [x, y + VASO[1], z];
const FICHA: V3 = [2.8, 0.35, 2];

function laPrincipal({ principal, ahora }: Estado): readonly Solido[] {
  const en = principal === null ? EN_LA_LISTA : sobreElHilo(principal);
  const pieza = principal === null ? 'espera' : 'corriendo';
  const luz = ahora === 'principal' ? 1 : 0;
  return [
    fibra({ id: 'fibra-principal', pieza, en, lleno: 0.6, luz, material: 'cobre' }),
    caja('funcion', pieza, encima(en), [4, FICHA[1], FICHA[2]], 'papel', {
      luz,
      aparte: [0, 2.6, 0],
      turno: 0.2,
      impresos: [letra('todos', 1.5, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/** Las de los otros hilos no se mueven, menos la del 5: al coger la que esperaba, deja la suya con las libres. */
function lasDemas(estado: Estado): readonly Solido[] {
  const { principal, animan, relevo, ahora } = estado;
  const lleno = animan ? 0.45 : 0;
  return [
    ...HILOS.filter((hilo) => hilo !== 2).map((hilo) => {
      const deja = hilo === principal;
      return fibra({
        id: `fibra-${String(hilo)}`,
        pieza: deja ? 'libres' : 'corriendo',
        en: deja ? enLasLibres(0) : sobreElHilo(hilo),
        lleno: deja ? 0 : lleno,
        luz: 0,
      });
    }),
    fibra({
      id: 'fibra-de-relevo',
      pieza: relevo === 'en-el-hilo' ? 'corriendo' : 'libres',
      en: relevo === 'libre' ? enLasLibres(0) : sobreElHilo(2),
      lleno: relevo === 'en-el-hilo' ? lleno : 0,
      luz: ahora === 'relevo' ? 1 : 0,
    }),
    ...[1, 2, 3, 4, 5].map((cual) =>
      fibra({ id: `libre-${String(cual)}`, pieza: 'libres', en: enLasLibres(cual), lleno: 0, luz: 0 }),
    ),
  ];
}

/* — Las colas ————————————————————————————————————————————————————————————————— */

const COLAS = [
  { id: 'alta', nombre: 'alta' },
  { id: 'normal', nombre: 'normal' },
  { id: 'baja', nombre: 'baja' },
] as const;
const COLA = { izquierda: -22.8, derecha: -5, fondo: 3.1, hueco: 0.35 };
const enCola = (cual: number): number => DELANTE.z + (cual - 1) * (COLA.fondo + COLA.hueco);
/** Los tres primeros que quedan, y el último. En medio, los puntos suspensivos. */
const SITIOS = [-15.7, -13.2, -10.7, -6.5] as const;
const PUNTOS = -8.65;

function colas({ primero }: Estado): readonly Solido[] {
  const { izquierda, derecha, fondo } = COLA;
  const centro = (izquierda + derecha) / 2;
  return COLAS.map(({ id, nombre }, i) =>
    caja(`cola-${id}`, `colas/${id}`, [centro, 0, enCola(i)], [derecha - izquierda, SUELO, fondo], 'carton', {
      aparte: [-2, 0, (i - 1) * 1.5],
      turno: 0.5,
      impresos: [
        letra(nombre, 1.8, [izquierda + 2.95 - centro, 0], { letra: 'interfaz' }),
        ...(id === 'normal' && primero !== null ? [letra('…', 1.8, [PUNTOS - centro, 0])] : []),
      ],
    }),
  );
}

/** Los trabajos que salen en algún momento. Los demás son como estos. */
const TRABAJOS = [1, 2, 3, 35, 36, 37, 38, 39, 40, 41, 42, 43, 100] as const;
const PRIMERO_A_MEDIAS = 35;

/** Dónde está un trabajo: en la cola, sobre la fibra de un hilo, o en ninguna parte, antes de lanzarlo y al acabar. */
function dondeEsta(trabajo: number, { primero, animan }: Estado): V3 | null {
  if (animan && trabajo >= PRIMERO_A_MEDIAS && trabajo < PRIMERO_A_MEDIAS + HILOS.length)
    return encima(sobreElHilo(trabajo - PRIMERO_A_MEDIAS + 1));
  if (primero === null) return null;
  const x = trabajo === 100 ? SITIOS[3] : SITIOS[trabajo - primero];
  return x === undefined || (trabajo !== 100 && trabajo - primero > 2) ? null : [x, SUELO, enCola(1)];
}

function trabajos(estado: Estado): readonly Solido[] {
  const { ahora } = estado;
  return TRABAJOS.map((trabajo) => {
    const en = dondeEsta(trabajo, estado);
    const corre = en !== null && en[1] > SUELO;
    const luz = en !== null && (ahora === 'cola' || (ahora === 'trabajos' && corre)) ? 1 : 0;
    return caja(
      `trabajo-${String(trabajo)}`,
      'trabajo',
      en ?? [enHilo(3), DENTRO, FIBRA_Z],
      en === null ? [1, 0.1, 1] : corre ? FICHA : [trabajo === 100 ? 2.7 : 2.3, 0.6, 2.3],
      'papel',
      {
        luz,
        aparte: corre ? [0, 2.6, 0] : [-2, 1, 0],
        turno: 0.2,
        impresos: en === null ? [] : [letra(String(trabajo), 1.85, [0, 0], { letra: 'interfaz' })],
      },
    );
  });
}

/* — El contador, la lista y las libres —————————————————————————————————————————— */

function contador({ faltan, ahora }: Estado): readonly Solido[] {
  const { x, ancho } = CONTADOR;
  const mas: Mas = { aparte: [0, 0, 2], turno: 0.4 };
  return [
    caja('mesa-del-contador', 'contador', [x, 0, DELANTE.z], [ancho, SUELO, DELANTE.fondo], 'carton', {
      ...mas,
      impresos: [letra('faltan', 2, [0, LETRERO - DELANTE.z + 0.6], { letra: 'interfaz' })],
    }),
    caja('numero', 'contador', [x, SUELO, 1], [ancho - 1.2, 1.2, 5], 'papel', {
      ...mas,
      luz: ahora === 'contador' ? 1 : 0,
      impresos: faltan === null ? [] : [letra(String(faltan), 3.8, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

function espera({ principal, ahora }: Estado): readonly Solido[] {
  const { x, ancho } = LISTA;
  const esta = principal === null;
  const mas: Mas = { aparte: [1.5, 0, 2], turno: 0.4 };
  const [fichaZ, fichaAlto] = [3, 0.35];
  return [
    caja('mesa-de-espera', 'espera', [x, 0, DELANTE.z], [ancho, SUELO, DELANTE.fondo], 'carton', {
      ...mas,
      impresos: [letra('espera', 2, [0, LETRERO - DELANTE.z + 0.6], { letra: 'interfaz' })],
    }),
    // Qué valor necesita ver en el contador para seguir.
    caja(
      'hasta',
      'espera',
      [x, esta ? SUELO : DENTRO, fichaZ],
      esta ? [5.6, fichaAlto, 2.2] : [1, 0.1, 1],
      'papel',
      {
        ...mas,
        luz: esta && ahora === 'principal' ? 1 : 0,
        impresos: esta ? [letra('hasta 0', 1.6, [0, 0], { letra: 'interfaz' })] : [],
      },
    ),
    ...flecha(
      'mira-el-contador',
      'espera',
      [x - 2.6, SUELO + fichaAlto, fichaZ],
      [CONTADOR.x + 2.6, SUELO + 1.2, 2.6],
      { tendida: esta, radio: 0.14, arco: 1.4 },
      { luz: 0, ...mas },
    ),
  ];
}

const libres = (): Solido =>
  caja('mesa-de-libres', 'libres', [LIBRES.x, 0, DELANTE.z], [LIBRES.ancho, SUELO, DELANTE.fondo], 'carton', {
    aparte: [3, 0, 2],
    turno: 0.4,
    impresos: [letra('libres', 2, [0, LETRERO - DELANTE.z + 0.6], { letra: 'interfaz' })],
  });

const solidos = (estado: Estado): readonly Solido[] => [
  ...hilos(),
  ...colas(estado),
  ...contador(estado),
  ...espera(estado),
  libres(),
  ...lasDemas(estado),
  ...laPrincipal(estado),
  ...trabajos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
