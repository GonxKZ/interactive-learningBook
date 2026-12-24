/**
 * Las cajas son los ámbitos, unas dentro de otras como en el texto. Cada función tiene delante su fila de ranuras, y cada
 * declaración baja por un hilo a la que le ha tocado. Un uso busca saliendo de caja en caja.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, celdas, conCamara, flecha, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Lo que hay apuntado en cada ranura de `principal`. */
  readonly ranuras: readonly string[];
  /** Los nombres de `principal` que ya tienen ranura. */
  readonly puestos: readonly string[];
  readonly capturada: boolean;
  readonly halla: boolean;
  readonly mira?: string;
}

const LIBRE = '';
export const REPOSO: Estado = {
  ranuras: ['portada', 'n', LIBRE, LIBRE, LIBRE],
  puestos: ['portada', 'n-de-principal'],
  capturada: true,
  halla: true,
};
const NUMERAR = [
  ['portada', ['portada'], ['portada']],
  ['ocultas', ['portada', 'por dónde', 'hasta'], ['portada', 'ocultas']],
  ['i', ['portada', 'por dónde', 'hasta', 'i'], ['portada', 'ocultas', 'i']],
  ['frase', ['portada', 'por dónde', 'hasta', 'i', 'frase'], ['portada', 'ocultas', 'i', 'frase']],
  ['para', ['portada'], ['portada']],
  ['n-de-principal', ['portada', 'n'], ['portada', 'n-de-principal']],
] as const;
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'buscar-la-n-de-dentro': [
    { ...REPOSO, capturada: false, halla: false, mira: 'usos-de-n' },
    { ...REPOSO, capturada: false, halla: false, mira: 'la-de-dentro' },
    { ...REPOSO, mira: 'n-de-contador' },
  ],
  'numerar-principal': NUMERAR.map(([mira, ranuras, puestos]) => ({ ...REPOSO, mira, ranuras, puestos })),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const PISO = 0.6;
const GROSOR = 0.5;
const SUBE: Mas = { aparte: [0, 1.6, 0], turno: 0.5 };
const RANURA_Z = 7.4;

interface Nombre {
  readonly id: string;
  readonly renglones: readonly string[];
  readonly en: V3;
  readonly ancho: number;
  readonly uso?: boolean;
}

const ficha = ({ id, renglones, en, ancho, uso = false }: Nombre, luz: number, mas: Mas = SUBE): Solido =>
  tarjeta(
    id,
    id,
    en,
    { renglones, cuerpo: 0.9, ancho, fondo: 2.6, grosor: GROSOR, material: uso ? 'papel' : 'cobre' },
    { ...mas, luz },
  );

const CONTADOR_X = -11.6;
const DENTRO: V3 = [CONTADOR_X, SUELO + PISO, 1.7];

function contador({ capturada, halla, mira }: Estado): readonly Solido[] {
  const luz = (id: string): number => (mira === id ? 1 : 0);
  const y = SUELO + PISO;
  const nombre: Nombre = {
    id: 'nombre',
    renglones: ['1  nombre', 'capturada'],
    en: [CONTADOR_X + 4.6, y, -4.6],
    ancho: 7.4,
  };
  const laN: Nombre = {
    id: 'n-de-contador',
    renglones: ['2  var n = 0', capturada ? 'capturada' : 'sin usar aún'],
    en: [CONTADOR_X - 4.2, y, -4.6],
    ancho: 8,
  };
  const usos: Nombre = {
    id: 'usos-de-n',
    renglones: ['4  n = n + 1', '5  texto(n)'],
    en: [CONTADOR_X - 4.2, y + PISO, 1.7],
    ancho: 8,
    uso: true,
  };
  const uso: Nombre = {
    id: 'uso-de-nombre',
    renglones: ['5  nombre ++'],
    en: [CONTADOR_X + 4.6, y + PISO, 1.7],
    ancho: 7.4,
    uso: true,
  };
  const dentro = [ficha(usos, luz('usos-de-n')), ficha(uso, luz('uso-de-nombre'))];
  const ranuras = celdas(
    'ranura-de-contador',
    'contador',
    {
      celdas: [{ texto: 'nombre' }, { texto: 'n', luz: mira === 'n-de-contador' ? 0.6 : 0 }],
      centro: [CONTADOR_X, y, RANURA_Z],
      mide: [4.6, 0.6, 1.7],
      cuerpo: 0.85,
      alPie: (i) => String(i),
    },
    { aparte: [0, 0.6, 0], turno: 0.2 },
  );
  return [
    caja('piso-de-contador', 'contador', [CONTADOR_X, SUELO, 1.4], [18.4, PISO, 16.4], 'papel', {
      luz: 0,
      aparte: [0, 0.4, 0],
      turno: 0,
    }),
    ficha(nombre, luz('nombre')),
    ficha(laN, luz('n-de-contador')),
    caja('piso-de-dentro', 'la-de-dentro', DENTRO, [17.4, PISO, 4], 'carton', {
      luz: luz('la-de-dentro'),
      aparte: [0, 1, 0],
      turno: 0.4,
    }),
    ...dentro,
    ...ranuras,
    ...busca('de-n', 'usos-de-n', usos.en, laN.en, halla, mira === 'n-de-contador'),
    ...busca('de-nombre', 'uso-de-nombre', uso.en, nombre.en, true, false),
  ];
}

/** Del uso a su declaración, que está más atrás en el texto. */
const busca = (
  id: string,
  pieza: string,
  uso: V3,
  declara: V3,
  tendida: boolean,
  luce: boolean,
): readonly Solido[] =>
  flecha(
    `busca-${id}`,
    pieza,
    [uso[0] + 2.6, uso[1] + GROSOR, uso[2] - 1],
    [declara[0] + 2.6, declara[1] + GROSOR, declara[2] + 1],
    { tendida, arco: 0.8 },
    { ...SUBE, luz: luce ? 1 : 0 },
  );

const PRINCIPAL_X = 10.4;

function principal({ ranuras, puestos, mira }: Estado): readonly Solido[] {
  const luz = (id: string): number => (mira === id ? 1 : 0);
  const y = SUELO + PISO;
  const yPara = y + PISO;
  const nombres: readonly (Nombre & { readonly ranura: readonly number[] })[] = [
    { id: 'portada', renglones: ['9  sea portada'], en: [PRINCIPAL_X - 5.8, y, -5], ancho: 9.4, ranura: [0] },
    {
      id: 'ocultas',
      renglones: ['sin nombre', 'por dónde y hasta'],
      en: [PRINCIPAL_X - 5, yPara, -0.9],
      ancho: 11,
      ranura: [1, 2],
    },
    { id: 'i', renglones: ['10  i'], en: [PRINCIPAL_X + 3.3, yPara, -0.9], ancho: 4.4, ranura: [3] },
    { id: 'frase', renglones: ['11  frase'], en: [PRINCIPAL_X + 8.5, yPara, -0.9], ancho: 5.6, ranura: [4] },
    {
      id: 'n-de-principal',
      renglones: ['14  sea n = 7'],
      en: [PRINCIPAL_X - 5.4, y, 3.4],
      ancho: 8.4,
      ranura: [1],
    },
  ];
  const uso: Nombre = {
    id: 'uso-de-n',
    renglones: ['15  texto(n)'],
    en: [PRINCIPAL_X + 6, y, 3.4],
    ancho: 8,
    uso: true,
  };
  const suyas = celdas(
    'ranura-de-principal',
    'principal',
    {
      celdas: Array.from({ length: 5 }, (_, i) => {
        const texto = ranuras[i] ?? LIBRE;
        const nueva = nombres.some(({ id, ranura }) => id === mira && ranura.includes(i));
        return { texto, luz: nueva ? 1 : 0, tono: texto === LIBRE ? -0.3 : 0 };
      }),
      centro: [PRINCIPAL_X, y, RANURA_Z],
      mide: [4.4, 0.6, 1.7],
      cuerpo: 0.75,
      hueco: 0.15,
      alPie: (i) => String(i),
    },
    { aparte: [0, 0.6, 0], turno: 0.2 },
  );
  const enRanura = (i: number): V3 => {
    const una = suyas.find(({ id }) => id === `ranura-de-principal/${String(i)}`);
    return una === undefined ? [0, 0, 0] : [una.en[0], y + 0.6, RANURA_Z - 0.6];
  };
  const hilos = nombres
    .filter(({ id }) => puestos.includes(id))
    .flatMap(({ id, en, ranura }) =>
      ranura.flatMap((i) => {
        const [x, alto, z] = enRanura(i);
        return flecha(
          `toca-${id}-${String(i)}`,
          id,
          [en[0] + Math.max(-2, Math.min(2, x - en[0])), en[1] + GROSOR / 2, en[2] + 1.3],
          [x, alto, z],
          { arco: 0.5, radio: 0.07 },
          { ...SUBE, luz: id === mira ? 1 : 0 },
        );
      }),
    );
  return [
    caja('piso-de-principal', 'principal', [PRINCIPAL_X, SUELO, 1.4], [24, PISO, 16.4], 'papel', {
      aparte: [0, 0.4, 0],
      turno: 0,
    }),
    caja('piso-del-para', 'para', [PRINCIPAL_X + 0.6, y, -0.9], [22.4, PISO, 3.6], 'carton', {
      luz: luz('para'),
      aparte: [0, 1, 0],
      turno: 0.4,
    }),
    ...nombres.map((uno) => ficha(uno, luz(uno.id))),
    ficha(uso, luz('uso-de-n')),
    ...suyas,
    ...hilos,
    ...flecha(
      'busca-de-n-de-principal',
      'uso-de-n',
      [uso.en[0] - 4, y + GROSOR, uso.en[2]],
      [PRINCIPAL_X - 1.4, y + GROSOR, 3.4],
      { arco: 0.6 },
      { ...SUBE, luz: 0 },
    ),
  ];
}

function deL(): readonly Solido[] {
  const suyas = ['escribe', 'texto'].map((texto, i) =>
    tarjeta(
      `de-l-${texto}`,
      'de-l',
      [-3 + i * 6, SUELO, -11.2],
      { renglones: [texto], cuerpo: 0.95, ancho: 5.4, fondo: 1.8, grosor: GROSOR },
      { aparte: [0, 1, 0], turno: 0.8 },
    ),
  );
  return [bandeja('mesa-de-l', 'de-l', suyas, { margen: 0.6, grosor: SUELO }), ...suyas];
}

const solidos = (estado: Estado): readonly Solido[] => [
  caja('mesa-del-programa', 'programa', [0.8, 0, 1.4], [45, SUELO, 18], 'carton', { tono: -0.15 }),
  ...deL(),
  ...contador(estado),
  ...principal(estado),
];
const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 56 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
