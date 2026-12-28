/**
 * A la izquierda, cuatro terrazas metidas una en otra. En la de más arriba está la llamada, y la búsqueda de siempre baja
 * desde ella hasta la primera que tiene un `avisar`. A la derecha, los cajones a los que lleva el tipo del argumento. Se
 * llega por detrás de las terrazas, y solo si la barrera está levantada, que es cuando lo que ha encontrado la primera
 * búsqueda es una función y no un método. Lo de los dos lados cae en la misma bandeja, delante.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Hasta dónde ha llegado la primera búsqueda: a ningún sitio, al bloque, a la clase o al espacio de nombres. */
  readonly primera: 0 | 1 | 2 | 3;
  readonly abierta: boolean;
  /** Cuántos cajones del tipo se han mirado. */
  readonly segunda: 0 | 1 | 2 | 3 | 4;
  /** Cuántas funciones han llegado a la bandeja. */
  readonly reunidas: 0 | 1 | 3;
  readonly mira?: string;
}

const TODO = { primera: 3, abierta: true, segunda: 4, reunidas: 3 } as const;
const SOLO_LA_PRIMERA = { abierta: false, segunda: 0, reunidas: 0 } as const;
const CON_LA_PRIMERA = { primera: 3, abierta: true, reunidas: 1 } as const;

export const REPOSO: Estado = TODO;
export const estadoDelPaso = pasosDe<Estado>({
  'la-de-siempre': [
    { ...SOLO_LA_PRIMERA, primera: 0, mira: 'llamada/nombre' },
    { ...SOLO_LA_PRIMERA, primera: 1, mira: 'fuera/bloque' },
    { ...SOLO_LA_PRIMERA, primera: 2, mira: 'fuera/clase' },
    { ...SOLO_LA_PRIMERA, primera: 3, mira: 'fuera/espacio' },
    { ...SOLO_LA_PRIMERA, primera: 3, mira: 'fuera/global' },
    { ...SOLO_LA_PRIMERA, primera: 3, reunidas: 1, mira: 'reunidas' },
  ],
  'la-del-argumento': [
    { ...CON_LA_PRIMERA, abierta: false, segunda: 0, mira: 'llamada/argumento' },
    { ...CON_LA_PRIMERA, segunda: 0, mira: 'freno' },
    { ...CON_LA_PRIMERA, segunda: 1, mira: 'tipos/suyo' },
    { ...CON_LA_PRIMERA, segunda: 2, mira: 'tipos/bases' },
    { ...CON_LA_PRIMERA, segunda: 3, mira: 'tipos/huecos' },
    { ...CON_LA_PRIMERA, segunda: 4, mira: 'tipos/amigas' },
    { ...TODO, mira: 'reunidas' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const GRADA = 0.55;
const RADIO = 0.13;
const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.3 };
const luzDe = (mira: string | undefined, pieza: string): number => (mira === pieza ? 1 : 0);

/** El sitio donde estaría la función. Vacío es una huella; si no hay nada, lo dice, y si la hay, es una ficha de verdad. */
function sitio(id: string, pieza: string, en: V3, ancho: number, dice: string, luz: number): Solido {
  const hallada = dice === 'avisar';
  return caja(
    id,
    pieza,
    en,
    [ancho, hallada ? 0.6 : dice === '' ? 0.05 : 0.2, 2.1],
    hallada ? 'laca' : 'papel',
    {
      ...SUBE,
      luz,
      tono: hallada || dice === '' ? 0 : -0.2,
      impresos:
        dice === ''
          ? []
          : [
              letra(
                dice,
                hallada ? 1.25 : 1.36,
                [0, 0],
                hallada ? { letra: 'codigo', tinta: 'claro' } : { letra: 'interfaz' },
              ),
            ],
    },
  );
}

const alturaDe = (cual: number): number => cual * GRADA;

/**
 * De fuera adentro. Cada terraza deja a la vista una franja delante, con su nombre, y otra a la derecha, con el sitio donde
 * estaría la función.
 */
const TERRAZAS = [
  {
    id: 'global',
    nombre: 'el espacio global',
    letra: 'interfaz',
    de: [-23.2, -9.6],
    a: [6.2, 4.4],
    tono: -0.35,
  },
  { id: 'espacio', nombre: 'namespace app', letra: 'codigo', de: [-22.6, -8.4], a: [0.6, 2.1], tono: -0.15 },
  { id: 'clase', nombre: 'class Alarma', letra: 'codigo', de: [-22, -8], a: [-5, -0.2], tono: 0.05 },
  { id: 'bloque', nombre: 'el bloque', letra: 'interfaz', de: [-21.4, -7.6], a: [-10.6, -2.5], tono: 0.3 },
] as const;
type Terraza = (typeof TERRAZAS)[number]['id'];

/** En el bloque no queda franja a la derecha, y va al lado de su nombre. */
const SITIO: Readonly<Record<Terraza, V3>> = {
  global: [3.6, alturaDe(1), -2.5],
  espacio: [-2.4, alturaDe(2), -3],
  clase: [-7.8, alturaDe(3), -3.4],
  bloque: [-13.1, alturaDe(4), -3.7],
};

/** Lo que se ve en el sitio de cada terraza según lo que ya se ha mirado. */
function loQueDice(id: Terraza, { primera }: Estado): string {
  if (id === 'global') return primera === 3 ? 'sin mirar' : '';
  if (id === 'espacio') return primera === 3 ? 'avisar' : '';
  return primera >= (id === 'clase' ? 2 : 1) ? 'no está' : '';
}

function terrazas(estado: Estado): readonly Solido[] {
  return TERRAZAS.flatMap(({ id, nombre, letra: cual, de, a, tono }, nivel) => {
    const pieza = `fuera/${id}`;
    const [ancho, fondo] = [a[0] - de[0], a[1] - de[1]];
    const luz = luzDe(estado.mira, pieza);
    const alLado = id === 'bloque' ? -2.7 : 6.4 - ancho / 2;
    return [
      caja(
        `terraza-${id}`,
        pieza,
        [(de[0] + a[0]) / 2, alturaDe(nivel), (de[1] + a[1]) / 2],
        [ancho, GRADA, fondo],
        'carton',
        {
          tono,
          luz: luz * 0.6,
          impresos: [letra(nombre, id === 'bloque' ? 1.2 : 1.4, [alLado, fondo / 2 - 1.15], { letra: cual })],
        },
      ),
      sitio(`sitio-${id}`, pieza, SITIO[id], id === 'bloque' ? 4.4 : 5.2, loQueDice(id, estado), luz),
    ];
  });
}

const EN_LA_LLAMADA = { y: alturaDe(4), z: -6.1 } as const;
const NOMBRE = { x: -17.4, ancho: 6.8 } as const;
const ARGUMENTO = { x: -12.3, ancho: 2.9 } as const;

function llamada({ mira }: Estado): readonly Solido[] {
  return (
    [
      ['nombre', 'avisar', NOMBRE],
      ['argumento', '(p)', ARGUMENTO],
    ] as const
  ).map(([cual, texto, { x, ancho }]) =>
    caja(
      `llamada-${cual}`,
      `llamada/${cual}`,
      [x, EN_LA_LLAMADA.y, EN_LA_LLAMADA.z],
      [ancho, 0.8, 2.6],
      'papel',
      { ...SUBE, luz: luzDe(mira, `llamada/${cual}`), impresos: [letra(texto, 1.6)] },
    ),
  );
}

/** Baja de una terraza a la siguiente mientras no encuentra nada. */
function laPrimera({ primera, mira }: Estado): readonly Solido[] {
  const enElBordeDe = (id: Terraza): V3 => [SITIO[id][0] - 1.4, SITIO[id][1] + 0.2, SITIO[id][2] - 1.05];
  const saltos: readonly (readonly [Terraza, V3])[] = [
    ['bloque', [NOMBRE.x + NOMBRE.ancho / 2 - 0.5, EN_LA_LLAMADA.y + 0.4, EN_LA_LLAMADA.z + 1.3]],
    ['clase', enElBordeDe('bloque')],
    ['espacio', enElBordeDe('clase')],
  ];
  return saltos.flatMap(([id, de], cual) =>
    flecha(
      `baja-a-${id}`,
      `fuera/${id}`,
      de,
      enElBordeDe(id),
      { radio: RADIO, arco: 0.8, tendida: primera > cual },
      { ...SUBE, luz: luzDe(mira, `fuera/${id}`) },
    ),
  );
}

/** La barrera, en el camino que va por detrás de las terrazas: un listón que se levanta desde el poste de atrás. */
const PASO = { x: 8.6, z: -7.4 } as const;
const POSTE = { alto: 1.1, separa: 1.8 } as const;
function freno({ abierta, mira }: Estado): readonly Solido[] {
  const luz = luzDe(mira, 'freno');
  return [
    ...[-1, 1].map((lado) =>
      caja(
        `freno-poste-${String(lado)}`,
        'freno',
        [PASO.x, 0, PASO.z + lado * POSTE.separa],
        [0.9, POSTE.alto, 0.9],
        'aluminio',
        SUBE,
      ),
    ),
    caja(
      'freno-liston',
      'freno',
      [PASO.x, POSTE.alto, PASO.z - POSTE.separa],
      [0.5, 2 * POSTE.separa + 0.4, 0.5],
      'plastico',
      { ...SUBE, giro: [abierta ? 14 : 90, 0, 0], luz },
    ),
    caja('freno-pregunta', 'freno', [PASO.x - 0.05, 0, -3.2], [4, 0.2, 3.2], 'papel', {
      ...SUBE,
      luz,
      impresos: [
        letra(abierta ? 'no es un' : '¿es un', 1.15, [0, -0.7], { letra: 'interfaz' }),
        letra(abierta ? 'método' : 'método?', 1.15, [0, 0.7], { letra: 'interfaz' }),
      ],
    }),
  ];
}

const CAJONES = [
  { id: 'suyo', rotulo: 'geo', letra: 'codigo', halla: 'avisar' },
  { id: 'bases', rotulo: 'sus bases', letra: 'interfaz', halla: 'no tiene' },
  { id: 'huecos', rotulo: 'entre < >', letra: 'interfaz', halla: 'no tiene' },
  { id: 'amigas', rotulo: 'sus amigas', letra: 'interfaz', halla: 'avisar' },
] as const;
const TIPOS = { x: 17.2, ancho: 12.6 } as const;
const ROTULO = { x: 14.7, ancho: 5.6 } as const;
const HALLA = { x: 20.1, ancho: 4.6 } as const;
const zDelCajon = (cual: number): number => -4.9 + cual * 2.75;

function porElTipo({ segunda, mira }: Estado): readonly Solido[] {
  return [
    caja('suelo-tipos', 'tipos', [TIPOS.x, 0, -2.6], [TIPOS.ancho, 0.4, 14], 'carton', {
      tono: -0.1,
      impresos: [letra('geo::Punto', 1.4, [0, -5.7])],
    }),
    ...CAJONES.flatMap(({ id, rotulo, letra: cual, halla }, i) => {
      const pieza = `tipos/${id}`;
      const luz = luzDe(mira, pieza);
      return [
        caja(`cajon-${id}`, pieza, [ROTULO.x, 0.4, zDelCajon(i)], [ROTULO.ancho, 0.2, 2.1], 'papel', {
          ...SUBE,
          luz: luz * 0.6,
          impresos: [letra(rotulo, 1.2, [0, 0], { letra: cual })],
        }),
        sitio(`halla-${id}`, pieza, [HALLA.x, 0.4, zDelCajon(i)], HALLA.ancho, segunda > i ? halla : '', luz),
      ];
    }),
  ];
}

/** De `p` sale un hilo por detrás de las terrazas hasta pasar la barrera, y de allí, uno a cada cajón. */
const TRAS_EL_PASO: V3 = [PASO.x + 2.7, 0.7, PASO.z];
function laSegunda({ abierta, segunda, mira }: Estado): readonly Solido[] {
  return [
    ...flecha(
      'pasa',
      'freno',
      [ARGUMENTO.x + ARGUMENTO.ancho / 2, EN_LA_LLAMADA.y + 0.4, EN_LA_LLAMADA.z - 0.8],
      TRAS_EL_PASO,
      { radio: RADIO, arco: 0.4, tendida: abierta },
      { ...SUBE, luz: luzDe(mira, 'freno') },
    ),
    ...CAJONES.flatMap(({ id }, i) =>
      flecha(
        `lleva-a-${id}`,
        `tipos/${id}`,
        TRAS_EL_PASO,
        [ROTULO.x - ROTULO.ancho / 2 - 0.15, 0.5, zDelCajon(i)],
        { radio: RADIO, arco: 0.1, tendida: segunda > i },
        { ...SUBE, luz: luzDe(mira, `tipos/${id}`) },
      ),
    ),
  ];
}

/** Solo mide lo que las tres, y así en un teléfono se leen. Su nombre va aparte. */
const BANDEJA = { x: 8.2, z: 7.6, mide: 30.8, cada: 9.8 } as const;
const EN_LA_BANDEJA = [
  {
    id: 'app',
    texto: 'app::avisar',
    x: -2,
    desde: 1,
    sale: [SITIO.espacio[0], SITIO.espacio[1], SITIO.espacio[2] + 1.05],
  },
  { id: 'amigas', texto: 'la amiga', x: 8.2, desde: 3, sale: [HALLA.x - 1.8, 0.8, zDelCajon(3) + 1.05] },
  {
    id: 'suyo',
    texto: 'geo::avisar',
    x: 18.4,
    desde: 3,
    sale: [HALLA.x + HALLA.ancho / 2, 0.8, zDelCajon(0)],
  },
] as const;

function reunidas({ reunidas: van, mira }: Estado): readonly Solido[] {
  const luz = luzDe(mira, 'reunidas');
  return [
    caja('rotulo-reunidas', null, [-15.5, 0, BANDEJA.z], [15.4, 0.2, 3.9], 'carton', {
      tono: 0.1,
      impresos: [letra('las encontradas', 1.6, [0, 0], { letra: 'interfaz' })],
    }),
    caja('suelo-reunidas', 'reunidas', [BANDEJA.x, 0, BANDEJA.z], [BANDEJA.mide, 0.4, 3.9], 'carton', {
      tono: 0.1,
    }),
    ...EN_LA_BANDEJA.flatMap(({ id, texto, x, desde, sale }) => {
      const hay = van >= desde;
      return [
        caja(
          `reunida-${id}`,
          'reunidas',
          [x, 0.4, BANDEJA.z],
          [BANDEJA.cada, hay ? 0.8 : 0.05, 2.7],
          hay ? 'laca' : 'papel',
          {
            ...SUBE,
            luz: hay ? luz : 0,
            impresos: hay ? [letra(texto, 1.4, [0, 0], { tinta: 'claro' })] : [],
          },
        ),
        ...flecha(
          `cae-${id}`,
          'reunidas',
          sale,
          [x + (id === 'suyo' ? 4.4 : 0), 1, BANDEJA.z - 1.35],
          { radio: RADIO, arco: 0.5, tendida: hay },
          { ...SUBE, luz },
        ),
      ];
    }),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...terrazas(estado),
  ...llamada(estado),
  ...laPrimera(estado),
  ...freno(estado),
  ...porElTipo(estado),
  ...laSegunda(estado),
  ...reunidas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
