/**
 * La misma historia, contada cuatro veces. Al fondo está lo que hacen los dos programas, que no cambia. Delante hay una
 * columna por nivel: primero las dos filas que se leen, después lo que pone de su parte la base de datos y al final
 * quién queda. Cada figura es una persona de guardia. Lo claro es de Alba y lo oscuro, de Bruno.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Historia = 'confirmada' | 'repetible' | 'instantanea' | 'serializable';
type Quien = 'alba' | 'bruno';

/** Por dónde va una historia. */
interface Momento {
  /** Si ya está lo que se pone al leer: los cerrojos, las fotos o los apuntes. */
  readonly puesto: boolean;
  /** Si ya está lo que pasa al escribir: las flechas o la comprobación. */
  readonly choque: boolean;
  readonly acaba: boolean;
  /** Lo que se está contando. */
  readonly luz?: 'puesto' | 'choque' | 'final';
}

export interface Estado {
  readonly programas?: 'lecturas' | 'escrituras';
  /** Las que van por uno de sus pasos. Las demás se ven enteras. */
  readonly historias: Partial<Readonly<Record<Historia, Momento>>>;
}

export const REPOSO: Estado = { historias: {} };

const LEYENDO: Momento = { puesto: true, choque: false, acaba: false };
const CHOCANDO: Momento = { puesto: true, choque: true, acaba: false, luz: 'choque' };
const ACABADA: Momento = { puesto: true, choque: true, acaba: true, luz: 'final' };

export const estadoDelPaso = pasosDe<Estado>({
  'la-que-espera': [
    { programas: 'lecturas', historias: { repetible: { ...LEYENDO, puesto: false } } },
    { historias: { repetible: { ...LEYENDO, luz: 'puesto' } } },
    { historias: { repetible: CHOCANDO } },
    // Al acabar se sueltan los cerrojos, y ya nadie espera a nadie.
    { historias: { repetible: { ...ACABADA, puesto: false, choque: false } } },
  ],
  'la-que-no-se-entera': [
    { historias: { instantanea: { ...LEYENDO, luz: 'puesto' } } },
    { programas: 'escrituras', historias: { instantanea: LEYENDO } },
    { historias: { instantanea: CHOCANDO } },
    { historias: { instantanea: ACABADA } },
  ],
  'la-que-apunta': [
    { historias: { serializable: { ...LEYENDO, luz: 'puesto' } } },
    { historias: { serializable: CHOCANDO } },
    { historias: { serializable: ACABADA } },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Las medidas ——————————————————————————————————————————————————————————————— */

const SUELO = 0.4;
const COLUMNA = 11.3;
const RENDIJA = 0.5;
const enColumna = (i: number): number => (i - 1.5) * (COLUMNA + RENDIJA);
const ANCHO = 4 * COLUMNA + 3 * RENDIJA;
/** De atrás adelante. */
const PROGRAMAS = { medio: -8.25, fondo: 6.1 };
const NIVELES = { medio: 3.3, fondo: 16 };
const FILAS: Readonly<Record<Quien, number>> = { alba: -2.8, bruno: -0.3 };
const EN_MEDIO = 2.6;
const DELANTE = 5.5;
const FINAL = 8.1;
const NOMBRE = 10.25;

const DE: Readonly<Record<Quien, { nombre: string; inicial: string; material: Material; lado: -1 | 1 }>> = {
  alba: { nombre: 'Alba', inicial: 'A', material: 'papel', lado: -1 },
  bruno: { nombre: 'Bruno', inicial: 'B', material: 'resina', lado: 1 },
};
const LOS_DOS = ['alba', 'bruno'] as const satisfies readonly Quien[];
const tintaDe = (quien: Quien): Parameters<typeof letra>[3] => (quien === 'bruno' ? { tinta: 'claro' } : {});

/* — Las cosas —————————————————————————————————————————————————————————————————— */

/** Una persona de guardia. */
function figura(id: string, pieza: string, [x, y, z]: V3, quien: Quien, mas: Mas = {}): readonly Solido[] {
  const { material } = DE[quien];
  return [
    { ...mas, id, pieza, forma: 'cilindro', en: [x, y, z], mide: [0.85, 0.8, 0.85], material, canto: 0.25 },
    {
      ...mas,
      id: `${id}/cabeza`,
      pieza,
      forma: 'esfera',
      en: [x, y + 0.72, z],
      mide: [0.66, 0.66, 0.66],
      material,
    },
  ];
}

/** El sitio que deja una figura al irse. */
const hueco = (id: string, pieza: string, [x, y, z]: V3, mas: Mas): Solido => ({
  ...mas,
  id,
  pieza,
  forma: 'cilindro',
  en: [x, y, z],
  mide: [1.2, 0.06, 1.2],
  material: 'plastico',
});

function candado(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  { quien, abierto }: { readonly quien: Quien; readonly abierto: boolean },
  mas: Mas,
): readonly Solido[] {
  const { material } = DE[quien];
  const alto = y + 0.85;
  return [
    caja(id, pieza, [x, y, z], [1.4, 0.85, 0.85], material, mas),
    {
      ...mas,
      id: `${id}/arco`,
      pieza,
      forma: 'hilo',
      en: [x - 0.4, alto - 0.05, z],
      hasta: abierto ? [x + 0.75, alto + 0.55, z] : [x + 0.4, alto - 0.05, z],
      radio: 0.13,
      arco: abierto ? 0.6 : 0.85,
      material: 'aluminio',
    },
  ];
}

/** Dos flechas en círculo entre las dos transacciones, y en medio lo que quieren decir. */
function circulo(id: string, pieza: string, x: number, texto: string, mas: Mas): readonly Solido[] {
  const y = SUELO + 0.35;
  const de = (lado: -1 | 1, z: number): V3 => [x + lado * 4.15, y, z];
  const [vuelta, esquina] = [de(1, DELANTE + 0.15), de(-1, DELANTE + 0.15)];
  const tubo = (cual: string, desde: V3, hasta: V3): Solido => ({
    ...mas,
    id: `${id}-${cual}`,
    pieza,
    forma: 'hilo',
    en: desde,
    hasta,
    radio: 0.14,
    arco: 0,
    material: 'cobre',
  });
  const codo = (cual: string, [cx, cy, cz]: V3): Solido => ({
    ...mas,
    id: `${id}-${cual}`,
    pieza,
    forma: 'esfera',
    en: [cx, cy - 0.14, cz],
    mide: [0.28, 0.28, 0.28],
    material: 'cobre',
  });
  return [
    ...flecha(
      `${id}-ida`,
      pieza,
      [x - 2.95, y, EN_MEDIO],
      [x + 2.75, y, EN_MEDIO],
      { radio: 0.14, arco: 0 },
      mas,
    ),
    tubo('baja', de(1, EN_MEDIO + 1.1), vuelta),
    codo('codo-1', vuelta),
    tubo('cruza', vuelta, esquina),
    codo('codo-2', esquina),
    ...flecha(`${id}-vuelta`, pieza, esquina, de(-1, EN_MEDIO + 1.45), { radio: 0.14, arco: 0 }, mas),
    caja(`${id}-dice`, pieza, [x, SUELO, EN_MEDIO + 1.5], [5.4, 0.12, 1.6], 'papel', {
      ...mas,
      impresos: [letra(texto, 1.35, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/* — Los dos programas ——————————————————————————————————————————————————————————— */

/** Quién hace qué, en orden. Lo que ocupa cada paso va a lo ancho. */
const PASOS: readonly {
  readonly quien: Quien;
  readonly texto: string;
  readonly ancho: number;
  readonly pieza: 'lecturas' | 'escrituras';
}[] = [
  { quien: 'alba', texto: 'lee Alba', ancho: 5.9, pieza: 'lecturas' },
  { quien: 'alba', texto: 'y Bruno', ancho: 5.6, pieza: 'lecturas' },
  { quien: 'bruno', texto: 'lee Bruno', ancho: 6.4, pieza: 'lecturas' },
  { quien: 'bruno', texto: 'y Alba', ancho: 5.1, pieza: 'lecturas' },
  { quien: 'alba', texto: 'escribe libre', ancho: 8.4, pieza: 'escrituras' },
  { quien: 'bruno', texto: 'escribe libre', ancho: 8.4, pieza: 'escrituras' },
];

function programas({ programas: cuales }: Estado): readonly Solido[] {
  const { medio, fondo } = PROGRAMAS;
  const mas: Mas = { aparte: [0, 0, -2], turno: 0.1 };
  const calle = (quien: Quien): number => medio + DE[quien].lado * 1.38;
  const izquierda = -ANCHO / 2 + 0.4;
  const antesDe = (i: number): number => PASOS.slice(0, i).reduce((va, { ancho }) => va + ancho, 0);
  return [
    caja('programas', 'programas', [0, 0, medio], [ANCHO, SUELO, fondo], 'carton', mas),
    ...LOS_DOS.map((quien) =>
      caja(
        `programa-${quien}`,
        'programas',
        [izquierda + 2.7, SUELO, calle(quien)],
        [5.4, 0.8, 2.45],
        DE[quien].material,
        { ...mas, impresos: [letra(DE[quien].nombre, 1.5, [0, 0], tintaDe(quien))] },
      ),
    ),
    ...PASOS.map(({ quien, texto, ancho, pieza }, i) =>
      caja(
        `paso-${String(i)}`,
        `programas/${pieza}`,
        [izquierda + 6 + antesDe(i) + ancho / 2, SUELO, calle(quien)],
        [ancho - 0.2, 0.5, 2.45],
        'oxido',
        {
          ...mas,
          luz: cuales === pieza ? 1 : 0,
          impresos: [letra(texto, 1.5, [0, 0], { letra: 'interfaz' })],
        },
      ),
    ),
  ];
}

/* — Las cuatro columnas ————————————————————————————————————————————————————————— */

interface Nivel {
  readonly id: Historia;
  readonly nombre: string;
  readonly queda: Quien | null;
}

const COLUMNAS: readonly Nivel[] = [
  { id: 'confirmada', nombre: 'lectura confirmada', queda: null },
  { id: 'repetible', nombre: 'lectura repetible', queda: 'bruno' },
  { id: 'instantanea', nombre: 'instantánea', queda: null },
  { id: 'serializable', nombre: 'serializable', queda: 'bruno' },
];
/** Vista entera: lo que se lee, lo que hace la base de datos y cómo acaba. */
const ENTERA: Omit<Momento, 'luz'> = { puesto: true, choque: true, acaba: true };

/** Los sitios de los cerrojos, uno de cada persona a los lados de cada fila. */
const alLado = (x: number, de: Quien, fila: Quien): V3 => [x + DE[de].lado * 4.55, SUELO, FILAS[fila]];

function cerrojos(id: 'confirmada' | 'repetible', x: number, puestos: boolean, mas: Mas): readonly Solido[] {
  const pieza = `${id}/cerrojos`;
  return LOS_DOS.flatMap((de) =>
    LOS_DOS.flatMap((fila, k): readonly Solido[] => {
      const suyo = `${id}-cerrojo-${de}-${fila}`;
      const sitio = alLado(x, de, fila);
      const suelto: V3 = [x + DE[de].lado * (1.55 + 2.2 * k), SUELO, DELANTE];
      return [
        caja(`${suyo}-sitio`, pieza, sitio, [1.75, 0.07, 1.75], 'plastico', { ...mas, luz: 0 }),
        ...candado(suyo, pieza, puestos ? sitio : suelto, { quien: de, abierto: !puestos }, mas),
      ];
    }),
  );
}

function fotos(x: number, mas: Mas): readonly Solido[] {
  return LOS_DOS.flatMap((de) => {
    const centro = x + DE[de].lado * 1.45;
    const pieza = 'instantanea/fotos';
    return [
      caja(`foto-${de}`, pieza, [centro, SUELO, EN_MEDIO], [2.7, 0.14, 2.3], 'papel', mas),
      ...LOS_DOS.flatMap((quien) =>
        figura(
          `foto-${de}-${quien}`,
          pieza,
          [centro + DE[quien].lado * 0.62, SUELO + 0.14, EN_MEDIO],
          quien,
          mas,
        ),
      ),
    ];
  });
}

const comprobacion = (x: number, mas: Mas): Solido =>
  caja('comprobacion', 'instantanea/comprobacion', [x, SUELO, DELANTE], [10.7, 0.5, 2.1], 'oxido', {
    ...mas,
    impresos: [letra('filas distintas', 1.3, [0, 0], { letra: 'interfaz' })],
  });

/** Cada una ha leído la fila de la otra, y ahí queda dicho. */
const apuntes = (x: number, mas: Mas): readonly Solido[] =>
  LOS_DOS.map((de) =>
    caja(
      `apunte-${de}`,
      'serializable/apuntes',
      alLado(x, de, de === 'alba' ? 'bruno' : 'alba'),
      [1.75, 0.16, 1.75],
      DE[de].material,
      {
        ...mas,
        giro: [0, de === 'alba' ? -9 : 13, 0],
        impresos: [letra(DE[de].inicial, 1.3, [0, 0], tintaDe(de))],
      },
    ),
  );

function mecanismo(id: Historia, x: number, momento: Momento, mas: Mas): readonly Solido[] {
  const { puesto, choque, luz } = momento;
  const con = (cual: Momento['luz']): Mas => ({ ...mas, luz: luz === cual ? 1 : 0 });
  switch (id) {
    // Aquí ya se han soltado: solo quedan los sitios.
    case 'confirmada':
      return cerrojos(id, x, false, con('puesto'));
    case 'repetible':
      return [
        ...cerrojos(id, x, puesto, con('puesto')),
        ...(choque ? circulo('espera', 'repetible/espera', x, 'espera', con('choque')) : []),
      ];
    case 'instantanea':
      return [
        ...(puesto ? fotos(x, con('puesto')) : []),
        ...(choque ? [comprobacion(x, con('choque'))] : []),
      ];
    case 'serializable':
      return [
        ...(puesto ? apuntes(x, con('puesto')) : []),
        ...(choque ? circulo('antes', 'serializable/flechas', x, 'va antes', con('choque')) : []),
      ];
  }
}

function columna({ id, nombre, queda }: Nivel, i: number, { historias }: Estado): readonly Solido[] {
  const x = enColumna(i);
  const mas: Mas = { aparte: [(i - 1.5) * 1.8, 0, 1], turno: 0.3 };
  const suyo = historias[id];
  const momento: Momento = suyo ?? ENTERA;
  /** Al acabar, quien ha librado deja su fila. Con la historia entera a la vista, las filas están como se leyeron. */
  const sigue = (quien: Quien): boolean => suyo?.acaba !== true || queda === quien;
  return [
    caja(`columna-${id}`, id, [x, 0, NIVELES.medio], [COLUMNA, SUELO, NIVELES.fondo], 'carton', {
      ...mas,
      impresos: [letra(nombre, 1.35, [0, NOMBRE - NIVELES.medio], { letra: 'interfaz' })],
    }),
    ...LOS_DOS.flatMap((quien): readonly Solido[] => {
      const z = FILAS[quien];
      const { inicial, lado, material } = DE[quien];
      const abortada = suyo?.acaba === true && queda === quien;
      return [
        caja(`${id}-fila-${quien}`, id, [x, SUELO, z], [6.9, 0.5, 2.35], 'oxido', {
          ...mas,
          impresos: [letra(DE[quien].nombre, 1.4, [-0.95, 0])],
        }),
        hueco(`${id}-hueco-${quien}`, id, [x + 2.5, SUELO + 0.5, z], mas),
        ...(sigue(quien) ? figura(`${id}-${quien}`, id, [x + 2.5, SUELO + 0.52, z], quien, mas) : []),
        // A la que se aborta la vuelcan.
        caja(
          `${id}-${inicial}`,
          id,
          [x + lado * 4.15, SUELO + (abortada ? 0.55 : 0), EN_MEDIO],
          [2.3, 0.8, 2.3],
          material,
          {
            ...mas,
            ...(abortada && { giro: [0, 0, 24] }),
            impresos: [letra(inicial, 1.5, [0, 0], tintaDe(quien))],
          },
        ),
      ];
    }),
    ...mecanismo(id, x, momento, mas),
    ...final(id, x, { queda, acaba: momento.acaba, luz: momento.luz === 'final' }, mas),
  ];
}

function final(
  id: Historia,
  x: number,
  { queda, acaba, luz }: { readonly queda: Quien | null; readonly acaba: boolean; readonly luz: boolean },
  mas: Mas,
): readonly Solido[] {
  const pieza = `${id}/final`;
  const enSuSitio = (quien: Quien): V3 => [x + (quien === 'alba' ? 3.1 : 4.5), SUELO + 0.5, FINAL];
  const texto = queda === null ? 'no queda nadie' : `queda ${DE[queda].nombre}`;
  return [
    caja(`${id}-final`, pieza, [x, SUELO, FINAL], [10.7, 0.5, 2.4], 'papel', {
      ...mas,
      luz: luz && queda === null ? 1 : 0,
      impresos: acaba ? [letra(texto, 1.25, [-1.45, 0], { letra: 'interfaz' })] : [],
    }),
    ...LOS_DOS.map((quien) => hueco(`${id}-final-hueco-${quien}`, pieza, enSuSitio(quien), mas)),
    ...(acaba && queda !== null
      ? figura(`${id}-final-${queda}`, pieza, enSuSitio(queda), queda, { ...mas, luz: 1 })
      : []),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...programas(estado),
  ...COLUMNAS.flatMap((una, i) => columna(una, i, estado)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
