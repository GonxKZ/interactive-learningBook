/**
 * Dos islas de papel y el cable que las unía, partido en medio.
 *
 * En cada isla hay unas cuantas máquinas que se oyen entre ellas y una copia del dato, un tambor con su valor encima. Ana
 * está en la orilla de una y Bea en la de la otra. Lo que se dicen y lo que les contestan son tarjetas, y los avisos de
 * copia a copia son sobres, que con el cable partido acaban en el agua y con el cable entero van por encima de él. El reloj
 * de cada una dice cuál de las dos va antes.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Hoja, Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Lado = 'norte' | 'sur';
/** Lo que guarda una copia. Con dos valores, uno por cada escritura de la que nadie sabe cuál va detrás. */
type Guarda = '0' | '1' | '2' | '1 y 2' | 'parada';

/** Lo que pide una persona y lo que le contestan. Con `null`, todavía nada. */
interface Charla {
  readonly pide: string | null;
  readonly contesta: string | null;
}
/** Los sobres que ha mandado un lado: los que se han perdido, y si hay uno que va por el cable. */
interface Avisos {
  readonly perdidos: number;
  readonly enCamino?: boolean;
}

export interface Estado {
  readonly red: 'cortada' | 'entera';
  readonly copias: Readonly<Record<Lado, Guarda>>;
  readonly ana: Charla;
  readonly bea: Charla;
  readonly avisos: Readonly<Record<Lado, Avisos>>;
  /** Cómo quedan repartidas las seis máquinas, cuando para contestar tienen que estar de acuerdo cuatro. */
  readonly mayoria?: 'tres y tres' | 'cuatro y dos';
  /** De lo que se habla en este paso. */
  readonly luz?: 'red' | 'ana' | 'norte' | 'sur' | 'bea';
}

const NADA: Charla = { pide: null, contesta: null };
const ESCRIBE: Charla = { pide: 'x=1', contesta: null };
const ESCRITA: Charla = { pide: 'x=1', contesta: 'hecho' };
const PREGUNTA: Charla = { pide: 'x?', contesta: null };
const leido = (contesta: string): Charla => ({ pide: 'x?', contesta });
const avisos = (norte: number, sur = 0): Estado['avisos'] => ({
  norte: { perdidos: norte },
  sur: { perdidos: sur },
});

const SIN_NADIE: Estado = {
  red: 'cortada',
  copias: { norte: '0', sur: '0' },
  ana: NADA,
  bea: NADA,
  avisos: avisos(0),
};
const YA_ESCRITA: Estado = {
  ...SIN_NADIE,
  copias: { norte: '1', sur: '0' },
  ana: ESCRITA,
  avisos: avisos(1),
};
/** Con el cable entero, y lo que va por él en este momento. */
const entera = (estado: Estado, ...deCamino: readonly Lado[]): Estado => ({
  ...estado,
  red: 'entera',
  avisos: {
    norte: { perdidos: 0, enCamino: deCamino.includes('norte') },
    sur: { perdidos: 0, enCamino: deCamino.includes('sur') },
  },
});
const LAS_DOS_A_UNO: Estado['copias'] = { norte: '1', sur: '1' };

/** En el papel ha pasado ya todo: Ana ha escrito y Bea ha leído lo de antes. */
export const REPOSO: Estado = { ...YA_ESCRITA, bea: leido('0') };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  contestar: [
    { ...SIN_NADIE, avisos: avisos(1, 1), luz: 'red' },
    { ...YA_ESCRITA, avisos: avisos(0), luz: 'ana' },
    { ...YA_ESCRITA, luz: 'norte' },
    { ...YA_ESCRITA, bea: PREGUNTA, luz: 'sur' },
    { ...YA_ESCRITA, bea: leido('0'), luz: 'bea' },
  ],
  'nadie-escribe': [
    { ...SIN_NADIE, bea: PREGUNTA, luz: 'bea' },
    { ...SIN_NADIE, bea: leido('0'), luz: 'sur' },
    { ...YA_ESCRITA, bea: leido('0'), luz: 'norte' },
  ],
  callarse: [
    { ...YA_ESCRITA, bea: PREGUNTA, luz: 'bea' },
    { ...YA_ESCRITA, bea: PREGUNTA, avisos: avisos(1, 1), luz: 'sur' },
    { ...YA_ESCRITA, bea: PREGUNTA, avisos: avisos(1, 3), luz: 'red' },
  ],
  'espera-el-norte': [
    { ...YA_ESCRITA, ana: ESCRIBE, luz: 'ana' },
    { ...YA_ESCRITA, ana: ESCRIBE, avisos: avisos(3), luz: 'red' },
    { ...YA_ESCRITA, ana: ESCRIBE, avisos: avisos(3), bea: leido('0'), luz: 'bea' },
  ],
  'se-pierde-la-vuelta': [
    { ...entera({ ...YA_ESCRITA, ana: ESCRIBE }, 'norte'), luz: 'red' },
    { ...YA_ESCRITA, copias: LAS_DOS_A_UNO, ana: ESCRIBE, avisos: avisos(0, 1), luz: 'sur' },
    {
      ...YA_ESCRITA,
      copias: LAS_DOS_A_UNO,
      ana: ESCRIBE,
      bea: leido('1'),
      avisos: avisos(0, 1),
      luz: 'ana',
    },
  ],
  'la-mayoria': [
    { ...SIN_NADIE, ana: ESCRIBE, bea: PREGUNTA, avisos: avisos(1, 1), mayoria: 'tres y tres' },
    { ...YA_ESCRITA, bea: PREGUNTA, avisos: avisos(1, 1), mayoria: 'cuatro y dos', luz: 'ana' },
    { ...YA_ESCRITA, bea: PREGUNTA, avisos: avisos(1, 3), mayoria: 'cuatro y dos', luz: 'sur' },
  ],
  'con-la-red-entera': [
    { ...entera(SIN_NADIE), luz: 'red' },
    { ...entera({ ...YA_ESCRITA, ana: ESCRIBE }, 'norte'), luz: 'ana' },
    { ...entera({ ...SIN_NADIE, copias: LAS_DOS_A_UNO, ana: ESCRIBE }, 'sur'), luz: 'sur' },
    { ...entera({ ...SIN_NADIE, copias: LAS_DOS_A_UNO, ana: ESCRITA, bea: leido('1') }), luz: 'bea' },
  ],
  'solo-tarda': [
    { ...entera(YA_ESCRITA, 'norte'), luz: 'red' },
    { ...entera({ ...YA_ESCRITA, bea: leido('0') }, 'norte'), luz: 'bea' },
    { ...entera({ ...YA_ESCRITA, copias: LAS_DOS_A_UNO, bea: leido('0') }), luz: 'sur' },
  ],
  'se-para-la-copia': [
    { ...entera({ ...YA_ESCRITA, copias: { norte: '1', sur: 'parada' }, bea: PREGUNTA }), luz: 'sur' },
    { ...entera({ ...YA_ESCRITA, bea: PREGUNTA }, 'norte'), luz: 'red' },
    { ...entera({ ...YA_ESCRITA, copias: LAS_DOS_A_UNO, bea: leido('1') }), luz: 'bea' },
  ],
  'vuelve-la-red': [
    { ...entera({ ...YA_ESCRITA, bea: leido('0') }, 'norte'), luz: 'red' },
    { ...entera({ ...YA_ESCRITA, copias: LAS_DOS_A_UNO, bea: leido('0') }), luz: 'sur' },
    { ...entera({ ...YA_ESCRITA, copias: LAS_DOS_A_UNO, bea: leido('1') }), luz: 'bea' },
  ],
  'escriben-las-dos': [
    { ...YA_ESCRITA, luz: 'ana' },
    {
      ...YA_ESCRITA,
      copias: { norte: '1', sur: '2' },
      bea: { pide: 'x=2', contesta: 'hecho' },
      avisos: avisos(1, 1),
      luz: 'bea',
    },
    {
      ...entera({
        ...YA_ESCRITA,
        copias: { norte: '1 y 2', sur: '1 y 2' },
        bea: { pide: 'x=2', contesta: 'hecho' },
      }),
      luz: 'red',
    },
    {
      ...entera({
        ...YA_ESCRITA,
        copias: { norte: '2', sur: '2' },
        bea: { pide: 'x=2', contesta: 'hecho' },
      }),
      luz: 'norte',
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const MAR = 0.5;
const CAPAS = [
  { radio: 1, grosor: 0.45, material: 'carton', tono: -0.15 },
  { radio: 0.93, grosor: 0.45, material: 'carton', tono: 0.25 },
  { radio: 0.86, grosor: 0.35, material: 'papel', tono: 0.1 },
] as const;
const SUELO = MAR + CAPAS.reduce((suma, { grosor }) => suma + grosor, 0);

/** Del centro de la lámina al de cada isla, y hacia dónde queda el mar desde ella. */
const ISLA = { norte: { x: -11.3, mar: 1 }, sur: { x: 11.3, mar: -1 } } as const;

/** Un sitio de una isla, contado desde su centro y con la x hacia el mar: las dos son la misma, del revés. */
const enLaIsla = (lado: Lado, x: number, y: number, z: number): V3 => [
  ISLA[lado].x + ISLA[lado].mar * x,
  SUELO + y,
  z,
];

/** El contorno de una isla: una elipse con entrantes. */
function costa(lado: Lado, radio: number): Hoja['contorno'] {
  const vuelta = 28;
  const [a, b] = lado === 'norte' ? [0.4, 1.9] : [1.3, 0.2];
  return Array.from({ length: vuelta }, (_, i) => {
    const angulo = (i / vuelta) * 2 * Math.PI;
    const r = radio * (1 + 0.06 * Math.sin(3 * angulo + a) + 0.045 * Math.sin(5 * angulo + b));
    return [8.6 * r * Math.cos(angulo), 6.9 * r * Math.sin(angulo)] as const;
  });
}

function isla(lado: Lado): readonly Solido[] {
  let y = MAR;
  return CAPAS.map(({ radio, grosor, material, tono }, i): Solido => {
    const en: V3 = [ISLA[lado].x, y, 0];
    y += grosor;
    return {
      id: `${lado}-capa-${String(i)}`,
      pieza: lado,
      forma: 'hoja',
      en,
      grosor,
      material,
      tono,
      hoja: {
        contorno: costa(lado, radio),
        ...(i === CAPAS.length - 1 && {
          impresos: [letra(lado, 1.5, [ISLA[lado].mar * 0.6, 4.55], { letra: 'interfaz' })],
        }),
      },
      turno: 0,
    };
  });
}

const redondo = (
  id: string,
  pieza: IdPieza,
  en: V3,
  [diametro, alto]: readonly [number, number],
  material: Material,
  mas: Mas = {},
): Solido => ({ id, pieza, forma: 'cilindro', en, mide: [diametro, alto, diametro], material, ...mas });

/** Las demás máquinas del grupo, al fondo, y los cables por los que se oyen. */
const VECINAS = [
  [-4.3, -2.9],
  [-0.6, -4.3],
  [3.4, -3.6],
] as const;
const LA_COPIA = { x: 0.6, z: -0.9, ancho: 4.4, disco: 0.62, hueco: 0.12 } as const;
const ALTO_DE_LA_COPIA = 3 * (LA_COPIA.disco + LA_COPIA.hueco);
/** El sitio que hay en el norte para la del sur que se queda con ellas cuando son cuatro. */
const LA_CUARTA = [4.9, -1.9] as const;

/** Donde manda la mayoría, cada una lleva encima el número que hace en su lado, y si llegan a cuatro se encienden. */
const vecinas = (lado: Lado, mayoria: Estado['mayoria']): readonly Solido[] =>
  VECINAS.flatMap((sitio, i): readonly Solido[] => {
    const cruza = mayoria === 'cuatro y dos' && lado === 'sur' && i === 2;
    const [suyo, [x, z]] = cruza ? (['norte', LA_CUARTA] as const) : ([lado, sitio] as const);
    const llegan = mayoria === 'cuatro y dos' && suyo === 'norte';
    return [
      ...[0, 1, 2].map((piso) =>
        caja(
          `${lado}-maquina-${String(i)}-${String(piso)}`,
          suyo,
          enLaIsla(suyo, x, piso * 0.78, z),
          [1.9, 0.7, 1.6],
          'aluminio',
          {
            tono: piso === 2 ? 0.1 : -0.35,
            luz: llegan ? 1 : 0,
            aparte: [0, 0.35 * piso, 0],
            turno: 0.3,
            ...(piso === 2 && mayoria !== undefined && { impresos: [letra(String(cruza ? 4 : i + 1), 1.2)] }),
          },
        ),
      ),
      {
        id: `${lado}-cable-${String(i)}`,
        pieza: suyo,
        forma: 'hilo',
        en: enLaIsla(suyo, x, 0.25, z + 0.7),
        hasta: enLaIsla(suyo, LA_COPIA.x + (x - LA_COPIA.x) * 0.36, 0.25, LA_COPIA.z - 1.4),
        radio: 0.08,
        material: 'cobre',
        turno: 0.3,
      },
    ];
  });

/** Lo que pone en la ficha de una copia: el nombre del dato en la esquina y lo que vale, o que está parada. */
const rotulo = (guarda: Guarda): readonly Impreso[] =>
  guarda === 'parada'
    ? [letra(guarda, 1.1, [0, 0], { letra: 'interfaz' })]
    : [
        letra('x', 1.2, [guarda.length > 1 ? -1.35 : -1, -0.75]),
        letra(guarda, guarda.length > 1 ? 1.35 : 2.4, [
          guarda.length > 1 ? 0.25 : 0.35,
          guarda.length > 1 ? 0.35 : 0,
        ]),
      ];

/** El dato: tres discos, como se dibuja siempre lo que guarda datos, y encima lo que vale. En el norte, debajo está lo de antes. */
function copia(lado: Lado, guarda: Guarda, luz: number): readonly Solido[] {
  const { x, z, ancho, disco, hueco } = LA_COPIA;
  const pieza = `${lado}/copia`;
  const parada = guarda === 'parada';
  const ficha = (
    cual: string,
    valor: Guarda,
    y: number,
    { material = 'papel', ...mas }: Mas & { material?: Material },
  ) =>
    caja(
      `${lado}-${cual}`,
      pieza,
      enLaIsla(lado, x, ALTO_DE_LA_COPIA - hueco + y, z),
      [valor.length > 1 ? 4 : 3.4, cual === 'antes' ? 0.12 : 0.3, 2.9],
      material,
      { ...mas, turno: 0.5, impresos: rotulo(valor) },
    );
  return [
    ...[0, 1, 2].map((i) =>
      redondo(
        `${lado}-disco-${String(i)}`,
        pieza,
        enLaIsla(lado, x, i * (disco + hueco), z),
        [ancho, disco],
        // Parada, los tres discos se quedan sin color.
        parada ? 'carton' : 'laca',
        { tono: 0.1 * i, aparte: [0, 0.4 * i, 0], turno: 0.5 },
      ),
    ),
    ...[0, 1].map((i) =>
      redondo(
        `${lado}-junta-${String(i)}`,
        pieza,
        enLaIsla(lado, x, disco + i * (disco + hueco), z),
        [ancho * 0.9, hueco],
        'laca',
        { tono: -0.5, aparte: [0, 0.4 * i, 0], turno: 0.5 },
      ),
    ),
    ...(lado === 'norte' ? [ficha('antes', '0', 0, { material: 'carton', aparte: [0, 0.8, 0] })] : []),
    ficha('valor', guarda, 0.12, {
      luz: parada ? 0 : luz,
      aparte: [0, 3.4, 0],
      ...(parada && { material: 'carton' as const }),
    }),
  ];
}

/** Lo que se inclina hacia quien mira la esfera de un reloj, en radianes. */
const VUELCO = 1.05;

/** El reloj de la pared de cada orilla. El de Ana va por delante: su escritura acabó antes de que Bea preguntara. */
function reloj(lado: Lado, pieza: IdPieza, horario: number): readonly Solido[] {
  const pie = enLaIsla(lado, -6.1, 0, -1.7);
  const [ancho, grosor] = [2.5, 0.3];
  const esfera: V3 = [pie[0], pie[1] + 2.7, pie[2]];
  /** Un punto de la cara, con la x hacia la derecha y la y hacia las doce. */
  const enLaCara = (x: number, y: number): V3 => {
    const fuera = grosor + 0.05;
    return [
      esfera[0] + x,
      esfera[1] + Math.cos(VUELCO) * fuera + Math.sin(VUELCO) * y,
      esfera[2] + Math.sin(VUELCO) * fuera - Math.cos(VUELCO) * y,
    ];
  };
  const aguja = (cual: string, hora: number, largo: number, radio: number): Solido => {
    const angulo = (hora / 12) * 2 * Math.PI;
    return {
      id: `${pieza}-${cual}`,
      pieza,
      forma: 'hilo',
      en: enLaCara(0, 0),
      hasta: enLaCara(Math.sin(angulo) * largo, Math.cos(angulo) * largo),
      radio,
      material: 'resina',
    };
  };
  return [
    redondo(`${pieza}-poste`, pieza, pie, [0.35, 2.9], 'tungsteno'),
    redondo(`${pieza}-esfera`, pieza, esfera, [ancho, grosor], 'papel', {
      tono: 0.5,
      giro: [(VUELCO * 180) / Math.PI, 0, 0],
    }),
    aguja('horario', horario, 0.6, 0.11),
    aguja('minutero', 12, 0.95, 0.07),
  ];
}

/** Una persona es un peón, con su nombre delante. */
function persona(lado: Lado, nombre: 'Ana' | 'Bea', horario: number): readonly Solido[] {
  const pieza = nombre.toLowerCase();
  const [x, z] = [-4.85, 0.4];
  const en = (y: number): V3 => enLaIsla(lado, x, y, z);
  return [
    redondo(`${pieza}-pie`, pieza, en(0), [2, 0.4], 'cobre'),
    redondo(`${pieza}-cuerpo`, pieza, en(0.4), [1.1, 1.3], 'cobre'),
    {
      id: `${pieza}-cabeza`,
      pieza,
      forma: 'esfera',
      en: en(1.5),
      mide: [1.3, 1.3, 1.3],
      material: 'cobre',
      tono: 0.15,
    },
    caja(`${pieza}-nombre`, pieza, enLaIsla(lado, x + 0.1, 0, 2.35), [2.9, 0.15, 1.7], 'carton', {
      impresos: [letra(nombre, 1.25, [0, 0], { letra: 'interfaz' })],
    }),
    ...reloj(lado, pieza, horario),
  ];
}

/** Lo que pide una persona va hasta la copia, y lo que le contestan vuelve a su lado. Si aún no, la tarjeta no está. */
function charla(
  lado: Lado,
  pieza: 'ana' | 'bea',
  { pide, contesta }: Charla,
  luz: number,
): readonly Solido[] {
  const alLado: V3 = enLaIsla(lado, -0.7, 0, 2.4);
  const enLaCopia: V3 = enLaIsla(lado, 3.55, 0, 2.4);
  const una = (cual: string, texto: string | null, en: V3): Solido =>
    tarjeta(
      `${pieza}-${cual}`,
      pieza,
      en,
      {
        renglones: [texto ?? ''],
        cuerpo: 1.06,
        ancho: 2.7,
        fondo: 1.7,
        grosor: texto === null ? 0.05 : 0.25,
        material: texto === null ? 'carton' : 'papel',
      },
      { luz: texto === null ? 0 : luz, aparte: [0, texto === null ? 0 : 1, 0], turno: 0.7 },
    );
  return [una('pide', pide, enLaCopia), una('contesta', contesta, alLado)];
}

/** Donde se juntan los dos cabos si el cable está entero. */
const EN_MEDIO: V3 = [0, MAR + 1, 0.1];

/** Un cabo del cable, desde la copia hasta donde se partió, con los hilos de dentro abiertos. Entero, los dos se juntan. */
function cabo(lado: Lado, red: Estado['red'], luz: number): readonly Solido[] {
  const { mar } = ISLA[lado];
  const roto = red === 'cortada';
  const punta: V3 = roto ? [-mar * 2.1, MAR + 0.5, lado === 'norte' ? 0.7 : -0.5] : EN_MEDIO;
  const abre = [
    [1.5, 0.5, 0.1],
    [1.3, 0.9, -0.7],
    [1.2, 0.1, 0.8],
    [0.9, 1.2, 0.4],
    [1, 0, -0.9],
  ] as const;
  return [
    {
      id: `cable-${lado}`,
      pieza: 'red',
      forma: 'hilo',
      en: enLaIsla(lado, LA_COPIA.x + LA_COPIA.ancho / 2, 0.8, LA_COPIA.z),
      hasta: punta,
      radio: 0.42,
      arco: 0.9,
      material: 'resina',
      tono: 0.4,
    },
    ...abre.map(([x, y, z], i): Solido => ({
      id: `cable-${lado}-hebra-${String(i)}`,
      pieza: 'red',
      forma: 'hilo',
      en: punta,
      hasta: roto
        ? [punta[0] + mar * x, Math.max(MAR + 0.1, punta[1] + y - 0.1), punta[2] + z]
        : [punta[0] + mar * 0.05, punta[1], punta[2]],
      radio: 0.09,
      arco: roto ? 0.15 : 0,
      material: 'cobre',
      luz,
    })),
  ];
}

/** La funda que cubre la junta cuando el cable está entero. */
const empalme = (red: Estado['red'], luz: number): readonly Solido[] =>
  red === 'cortada'
    ? []
    : [
        caja('empalme', 'red', [EN_MEDIO[0], EN_MEDIO[1] - 0.65, EN_MEDIO[2]], [2.4, 1.3, 1.3], 'cobre', {
          luz,
        }),
      ];

/** Dónde cae cada sobre que se pierde: delante de su cabo, y no todos encima. */
const EN_EL_AGUA = [
  [2.2, 3.2, 12],
  [3.7, 6, -18],
  [0.4, 6, 20],
] as const;

/** Los sobres de un lado. El que no se ha mandado, o ya ha llegado, está dentro de una copia, donde no se ve. */
function sobres(lado: Lado, { perdidos, enCamino = false }: Avisos, luz: number): readonly Solido[] {
  const { mar } = ISLA[lado];
  return EN_EL_AGUA.flatMap(([x, z, giro], i): readonly Solido[] => {
    const vuela = enCamino && i === 0;
    const flota = i < perdidos;
    const seVe = vuela || flota;
    const en: V3 = vuela
      ? [-mar * 1.6, EN_MEDIO[1] + 1.15, EN_MEDIO[2]]
      : flota
        ? [-mar * x, MAR, z]
        : enLaIsla(lado, LA_COPIA.x, 0.2, LA_COPIA.z);
    const [ancho, fondo] = vuela ? [2.6, 1.7] : flota ? [2, 1.3] : [0.2, 0.13];
    const gira: V3 = [vuela ? 20 : 0, vuela ? 0 : giro, 0];
    return [
      caja(`sobre-${lado}-${String(i)}`, 'red/aviso', en, [ancho, 0.16, fondo], 'papel', {
        luz: seVe ? luz : 0,
        giro: gira,
      }),
      {
        id: `solapa-${lado}-${String(i)}`,
        pieza: 'red/aviso',
        forma: 'hoja',
        en: [en[0], en[1] + 0.16, en[2]],
        giro: gira,
        grosor: 0.06,
        material: 'carton',
        tono: 0.2,
        luz: seVe ? luz : 0,
        hoja: {
          contorno: [
            [-ancho / 2, -fondo / 2],
            [ancho / 2, -fondo / 2],
            [0, fondo / 6],
          ],
        },
      },
    ];
  });
}

function solidosDe({ red, copias, ana, bea, avisos: mandados, mayoria, luz }: Estado): readonly Solido[] {
  const si = (cual: Estado['luz']): number => (luz === cual ? 1 : 0);
  const leyendo = bea.contesta === null ? 0 : si('bea');
  return [
    caja('mar', null, [0, 0, 0], [41, MAR, 16.4], 'laca', { tono: 0.8, turno: 0 }),
    ...isla('norte'),
    ...isla('sur'),
    ...vecinas('norte', mayoria),
    ...vecinas('sur', mayoria),
    ...copia('norte', copias.norte, Math.max(si('norte'), si('ana'))),
    ...copia('sur', copias.sur, Math.max(si('sur'), leyendo)),
    ...persona('norte', 'Ana', 3),
    ...persona('sur', 'Bea', 4),
    ...charla('norte', 'ana', ana, si('ana')),
    ...charla('sur', 'bea', bea, si('bea')),
    ...cabo('norte', red, si('red')),
    ...cabo('sur', red, si('red')),
    ...empalme(red, si('red')),
    ...sobres('norte', mandados.norte, Math.max(si('norte'), si('red'), si('ana'))),
    ...sobres('sur', mandados.sur, Math.max(si('sur'), si('red'))),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -6, altura: 44 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
