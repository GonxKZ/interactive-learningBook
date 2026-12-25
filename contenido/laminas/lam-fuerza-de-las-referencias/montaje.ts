/**
 * Una foto colgada de una viga por cuatro sitios. La fuerte es un cable, la blanda es una goma y la débil es un hilo de
 * coser, que está atado y no aguanta nada. La fantasma apunta a la foto sin tocarla. Debajo espera el recolector. Al
 * soltarlas por orden, la foto baja un poco, se cae y se la lleva, y la fantasma va por la cola hasta quien limpia.
 *
 * En cada ficha está lo que contesta `get()`, con las palabras de `Fuerzas.java`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PASOS = ['fuerte', 'blanda', 'debil', 'fantasma', 'cola', 'cleaner'] as const;
type Paso = (typeof PASOS)[number];
export interface Estado {
  /** Lo que sujeta todavía la foto. */
  readonly sujeta: 'el cable' | 'la goma' | 'nada';
  readonly foto: 'colgada' | 'cae' | 'recogida';
  readonly fantasma: 'apunta' | 'en la cola' | 'con quien limpia';
  readonly toca: Paso | null;
}
export const REPOSO: Estado = { sujeta: 'el cable', foto: 'colgada', fantasma: 'apunta', toca: null };
export const estadoDelPaso = pasosDe<Estado>({
  'de-mas-a-menos': [
    { ...REPOSO, toca: 'fuerte' },
    { ...REPOSO, toca: 'blanda', sujeta: 'la goma' },
    { ...REPOSO, toca: 'debil', sujeta: 'nada', foto: 'cae' },
    { toca: 'fantasma', sujeta: 'nada', foto: 'recogida', fantasma: 'apunta' },
    { toca: 'cola', sujeta: 'nada', foto: 'recogida', fantasma: 'en la cola' },
    { toca: 'cleaner', sujeta: 'nada', foto: 'recogida', fantasma: 'con quien limpia' },
  ],
}) satisfies EstadoDelPaso<Estado>;
const luzDe = ({ toca }: Estado, paso: Paso): number => (toca === paso ? 1 : 0);

/* ---- La viga ---- */

const MESA = 0.4;
/** Está detrás de todo lo demás, y así su sombra no cae encima de nada que se lea. */
const VIGA = { y: 13, z: -2.8, media: 11.2 } as const;
const portico: readonly Solido[] = [
  caja('viga', 'flechas', [0, VIGA.y, VIGA.z], [2 * VIGA.media + 0.8, 0.8, 0.9], 'tungsteno'),
  ...[-1, 1].map((lado) =>
    caja(
      `poste/${String(lado)}`,
      'flechas',
      [lado * VIGA.media, MESA, VIGA.z],
      [0.8, VIGA.y - MESA, 0.8],
      'tungsteno',
    ),
  ),
];

const FICHA = { ancho: 4.6, alto: 2.7 } as const;
/** Casi de pie, para leerlas de frente. */
const COLGADA = 72;
const POR_DONDE = { fuerte: -8.1, blanda: -2.7, debil: 2.7, fantasma: 8.1 } as const;
type Cual = keyof typeof POR_DONDE;
const NOMBRES: Readonly<Record<Cual, string>> = {
  fuerte: 'fuerte',
  blanda: 'blanda',
  debil: 'débil',
  fantasma: 'fantasma',
};
const enLaViga = (cual: Cual): V3 => [POR_DONDE[cual], VIGA.y - 2.2, VIGA.z + 1.3];

/** Lo que contesta `get()`. La fantasma, `null` desde el primer momento. */
function contesta(cual: Cual, { sujeta }: Estado): 'está' | 'null' {
  if (cual === 'fantasma' || sujeta === 'nada') return 'null';
  return cual === 'fuerte' && sujeta !== 'el cable' ? 'null' : 'está';
}
const ficha = (cual: Cual, en: V3, grados: number, estado: Estado, mas: Mas): Solido =>
  enCuesta(
    caja(cual, cual, en, [FICHA.ancho, 0.25, FICHA.alto], 'papel', {
      impresos: [
        letra(NOMBRES[cual], 0.95, [0, -0.62], { letra: 'interfaz' }),
        letra(contesta(cual, estado), 1, [0, 0.66]),
      ],
      ...mas,
    }),
    grados,
  );

/* ---- La foto ---- */

const FOTO = { ancho: 5.8, alto: 4.5, z: -0.5, colgada: 3.9 } as const;
/** Casi de pie también, y todo lo que lleva pintado va en ese plano. */
const GRADOS = 80;
const DE_PIE = (GRADOS * Math.PI) / 180;
const alturaDeLaFoto = ({ sujeta, foto }: Estado): number =>
  foto === 'cae' ? MESA + 0.3 : sujeta === 'el cable' ? FOTO.colgada : FOTO.colgada - 0.8;
/** Un punto de la foto: cuánto a la derecha de su centro, cuánto por encima de su borde de abajo y cuánto sobresale. */
const enLaFoto = (estado: Estado, dx: number, sube: number, sale = 0): V3 => [
  dx,
  alturaDeLaFoto(estado) + sube * Math.sin(DE_PIE) + sale * Math.cos(DE_PIE),
  FOTO.z - sube * Math.cos(DE_PIE) + sale * Math.sin(DE_PIE),
];
const MONTES: readonly (readonly [number, number])[] = [
  [-2.4, 0],
  [-2.4, -0.9],
  [-1.1, -1.9],
  [0, -0.9],
  [1.1, -1.5],
  [2.4, -0.5],
  [2.4, 0],
];

function laFoto(estado: Estado): readonly Solido[] {
  if (estado.foto === 'recogida')
    return [caja('foto', 'foto', [0, MESA + 0.1, FOTO.z], [0.5, 0.1, 0.5], 'papel')];
  return [
    enCuesta(
      caja('foto', 'foto', enLaFoto(estado, 0, 0), [FOTO.ancho, 0.3, FOTO.alto], 'papel', {
        // Al caer dentro del recolector, el borde lo dejaría a medias.
        impresos: estado.foto === 'cae' ? [] : [letra('1 MiB', 1, [0, FOTO.alto / 2 - 0.62])],
      }),
      GRADOS,
    ),
    caja('foto/cielo', 'foto', enLaFoto(estado, 0, 2.75, 0.32), [4.8, 0.06, 2.9], 'electrodo', {
      giro: [GRADOS, 0, 0],
    }),
    {
      id: 'foto/montes',
      pieza: 'foto',
      forma: 'hoja',
      en: enLaFoto(estado, 0, 1.32, 0.42),
      giro: [GRADOS, 0, 0],
      hoja: { contorno: MONTES },
      grosor: 0.08,
      material: 'laca',
    },
    {
      id: 'foto/sol',
      pieza: 'foto',
      forma: 'cilindro',
      en: enLaFoto(estado, 1.5, 3.4, 0.4),
      mide: [0.9, 0.08, 0.9],
      giro: [GRADOS, 0, 0],
      material: 'oro',
      tono: 0.6,
    },
  ];
}

/* ---- Lo que la sujeta ---- */

interface Hilo {
  readonly radio: number;
  readonly material: Material;
  /** Dónde está atado en la foto, contando desde el centro. */
  readonly atado: number;
}
const HILOS: Readonly<Record<'fuerte' | 'blanda' | 'debil', Hilo>> = {
  fuerte: { radio: 0.17, material: 'aluminio', atado: -2 },
  blanda: { radio: 0.12, material: 'cobre', atado: -0.4 },
  debil: { radio: 0.05, material: 'papel', atado: 1.2 },
};
/** Un hilo atado cuelga más o menos. Al soltarlo se queda un cabo en su ficha, menos el de coser, que se va con la foto. */
function hilo(cual: 'fuerte' | 'blanda' | 'debil', estado: Estado): Solido {
  const { radio, material, atado } = HILOS[cual];
  const [x, y, z] = enLaViga(cual);
  const puesto = contesta(cual, estado) === 'está';
  // Se mete en el canto de la foto, a mitad de su grosor, y no asoma por delante.
  const enSuFoto = enLaFoto(estado, atado, FOTO.alto - 0.25, 0.1);
  if (cual === 'debil' && estado.foto === 'cae') {
    const suelto: V3 = [enSuFoto[0] + 2.6, enSuFoto[1] - 1.6, enSuFoto[2] + 0.3];
    return {
      id: 'hilo/debil',
      pieza: cual,
      forma: 'hilo',
      en: suelto,
      hasta: enSuFoto,
      radio,
      arco: 1.1,
      material,
      luz: 1,
    };
  }
  // La goma se tensa cuando la foto cuelga de ella. El de coser no se tensa nunca.
  const cae = cual === 'fuerte' ? 0 : cual === 'debil' ? -0.9 : estado.sujeta === 'la goma' ? 0 : -0.7;
  return {
    id: `hilo/${cual}`,
    pieza: cual,
    forma: 'hilo',
    en: [x, y + 0.1, z],
    hasta: puesto ? enSuFoto : [x, y - 1.3, z],
    radio,
    arco: puesto ? cae : 0,
    material,
    luz: luzDe(estado, cual),
  };
}

const PUNTOS = 5;
/** La fantasma señala la foto con una fila de puntos que se queda corta. */
function losPuntos(estado: Estado): readonly Solido[] {
  const { fantasma } = estado;
  const [x, y, z] = enLaViga('fantasma');
  const hacia: V3 = [4.3, FOTO.colgada + 2.6, FOTO.z];
  return Array.from({ length: PUNTOS }, (_, i): Solido => {
    const t = fantasma === 'apunta' ? (i + 0.6) / PUNTOS : 0;
    const mide = fantasma === 'apunta' ? 0.42 - i * 0.05 : 0.05;
    return {
      id: `fantasma/punto-${String(i)}`,
      pieza: 'fantasma',
      forma: 'esfera',
      en: [x + (hacia[0] - x) * t, y + (hacia[1] - y) * t - 0.2, z + (hacia[2] - z) * t],
      mide: [mide, mide, mide],
      material: 'aluminio',
      luz: luzDe(estado, 'fantasma'),
    };
  });
}

/* ---- Debajo y a la derecha ---- */

/** Una caja abierta por arriba, con su nombre delante. */
const RECOGE = { ancho: 8.6, alto: 2.1, fondo: 3.4, pared: 0.25 } as const;
const recolector: readonly Solido[] = [
  ...[-1, 1].flatMap((lado) => [
    caja(
      `recolector/lado/${String(lado)}`,
      null,
      [lado * (RECOGE.ancho / 2 - RECOGE.pared / 2), MESA, FOTO.z - 0.3],
      [RECOGE.pared, RECOGE.alto, RECOGE.fondo],
      'plastico',
    ),
    caja(
      `recolector/frente/${String(lado)}`,
      null,
      [0, MESA, FOTO.z - 0.3 + lado * (RECOGE.fondo / 2)],
      [RECOGE.ancho, RECOGE.alto, RECOGE.pared],
      'plastico',
    ),
  ]),
  caja(
    'recolector/nombre',
    null,
    [0, MESA + RECOGE.alto / 2, FOTO.z - 0.3 + RECOGE.fondo / 2 + 0.2],
    [7.6, 0.1, 1.5],
    'resina',
    {
      giro: [90, 0, 0],
      impresos: [letra('recolector', 1.05, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
    },
  ),
];

const COLA = { x: 17.4, z: 1, ancho: 10, alto: 1.5, fondo: 3.4 } as const;
const enLaCola = (sitio: 0 | 1): V3 => [COLA.x + (sitio - 0.5) * 4.9, MESA + COLA.alto + 0.1, COLA.z + 1.35];
function laCola(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'cola');
  return [
    caja('cola', 'cola', [COLA.x, MESA, COLA.z], [COLA.ancho, COLA.alto, COLA.fondo], 'plastico', {
      luz: luz * 0.4,
    }),
    ...([0, 1] as const).map((sitio) =>
      caja(
        `cola/sitio/${String(sitio)}`,
        'cola',
        [enLaCola(sitio)[0], MESA + COLA.alto, COLA.z],
        [4.6, 0.1, 2.9],
        'carton',
        { luz },
      ),
    ),
    caja(
      'cola/nombre',
      'cola',
      [COLA.x, MESA + COLA.alto / 2, COLA.z + COLA.fondo / 2 + 0.08],
      [5, 0.1, 1.25],
      'resina',
      {
        giro: [90, 0, 0],
        luz,
        impresos: [letra('la cola', 1.05, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
      },
    ),
  ];
}

/** Detrás de la cola y más alto, quien limpia, y el archivo que tenía que cerrar cuando la foto no estuviera. */
const DETRAS = { alto: 2.7, z: -1.15 } as const;
function elCleaner(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'cleaner');
  const cerrado = estado.fantasma === 'con quien limpia';
  const [x, y, z] = [enLaCola(1)[0], MESA + DETRAS.alto, DETRAS.z];
  const [ancho, fondo, cuesta] = [4.2, 2.6, 40];
  // El lomo es el borde de arriba, y por él gira la tapa.
  const lomo: V3 = [
    x,
    y + fondo * Math.sin((cuesta * Math.PI) / 180) + 0.1,
    z - fondo * Math.cos((cuesta * Math.PI) / 180),
  ];
  return [
    caja('escalon', null, [COLA.x, MESA, z - 1.15], [COLA.ancho, DETRAS.alto, 2.5], 'carton'),
    enCuesta(
      tarjeta(
        'cleaner',
        'cleaner',
        [enLaCola(0)[0], y, z],
        { renglones: ['Cleaner'], cuerpo: 1, grosor: 0.3, fondo: 2.2 },
        { luz },
      ),
      60,
    ),
    enCuesta(
      caja('archivo', 'cleaner', [x, y, z], [ancho, 0.2, fondo], 'electrodo', { luz: luz * 0.5 }),
      cuesta,
    ),
    enCuesta(
      caja('archivo/hoja', 'cleaner', [x, y + 0.24, z - 0.05], [ancho - 0.6, 0.08, fondo - 0.4], 'papel', {
        luz: luz * 0.5,
      }),
      cuesta,
    ),
    enCuesta(
      caja(
        'archivo/tapa',
        'cleaner',
        cerrado ? [x, y + 0.4, z + 0.12] : lomo,
        [ancho, 0.14, fondo],
        'electrodo',
        {
          luz,
          tono: -0.1,
          impresos: cerrado ? [letra('cerrado', 0.9)] : [],
        },
      ),
      cerrado ? cuesta : 85,
    ),
  ];
}

function lasFichas(estado: Estado): readonly Solido[] {
  const luz = (cual: Cual): number => luzDe(estado, cual);
  const donde: Readonly<Record<Estado['fantasma'], readonly [V3, number]>> = {
    apunta: [enLaViga('fantasma'), COLGADA],
    'en la cola': [enLaCola(0), 40],
    'con quien limpia': [enLaCola(1), 40],
  };
  const [en, grados] = donde[estado.fantasma];
  return [
    ...(['fuerte', 'blanda', 'debil'] as const).flatMap((cual) => [
      ficha(cual, enLaViga(cual), COLGADA, estado, { luz: luz(cual) }),
      hilo(cual, estado),
    ]),
    ficha('fantasma', en, grados, estado, { luz: luz('fantasma') }),
    ...losPuntos(estado),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [5.3, 0, -0.4], [35.4, MESA, 7.4], 'carton', { canto: 0.12 }),
  ...portico,
  ...lasFichas(estado),
  ...laFoto(estado),
  ...recolector,
  ...laCola(estado),
  ...elCleaner(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 26 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
