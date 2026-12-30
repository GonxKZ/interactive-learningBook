/**
 * Una foto colgada de una viga por cuatro sitios. La fuerte es un cable, la blanda es una goma y la débil es un hilo de
 * coser, que está atado y no aguanta nada. La fantasma apunta a la foto sin tocarla. Debajo espera el recolector. A su
 * izquierda está el montón, en ocho bloques, porque la goma aguanta más cuanto más sitio queda. A su derecha, la cola a la
 * que va a parar la fantasma y el hilo que limpia, con el archivo que hay que cerrar cuando la foto no esté.
 *
 * En cada ficha está lo que contesta `get()`, con las palabras de `Fuerzas.java`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Atada = 'fuerte' | 'blanda' | 'debil';
type Cual = Atada | 'fantasma';
export interface Estado {
  /** Las que siguen puestas. Es lo que contesta cada `get()`. */
  readonly atadas: readonly Atada[];
  /** Si no la sujeta nada, sigue en su sitio hasta que pasa el recolector. */
  readonly foto: 'en su sitio' | 'cae' | 'recogida';
  /** Otro camino hasta ella: un álbum que cuelga de la goma y puede caerse también, o la acción que guarda quien limpia. */
  readonly otro?: 'el álbum' | 'el álbum cae' | 'quien limpia';
  /** `suelta`, cuando ya se ha limpiado a mano. `perdida`, cuando nadie la guarda a ella. */
  readonly fantasma: 'apunta' | 'suelta' | 'en la cola' | 'con quien limpia' | 'perdida';
  readonly archivo: 'abierto' | 'cerrado';
  /** Quien limpia está con la acción de otra foto. */
  readonly conOtra?: true;
  /** Los MiB que quedan libres de los 256 del montón. */
  readonly libres: 192 | 0;
  /** El recolector se levanta a mirar quién la sujeta. */
  readonly pasa?: true;
  /** La pieza de la que se habla. */
  readonly toca?: string;
}
export const REPOSO: Estado = {
  atadas: ['fuerte', 'blanda', 'debil'],
  foto: 'en su sitio',
  fantasma: 'apunta',
  archivo: 'abierto',
  libres: 192,
};

const SIN_CABLE: Estado = { ...REPOSO, atadas: ['blanda', 'debil'] };
const SOLO_EL_HILO: Estado = { ...REPOSO, atadas: ['debil'] };
const CAE: Estado = { ...REPOSO, atadas: [], foto: 'cae', pasa: true };
const SIN_FOTO: Estado = { ...REPOSO, atadas: [], foto: 'recogida' };
const EN_LA_COLA: Estado = { ...SIN_FOTO, fantasma: 'en la cola' };
const CERRADO: Estado = { ...REPOSO, archivo: 'cerrado', fantasma: 'suelta' };
const CON_ALBUM: Estado = { ...SIN_CABLE, otro: 'el álbum' };
const LA_TIENE_EL_CLEANER: Estado = { ...REPOSO, otro: 'quien limpia' };

export const estadoDelPaso = pasosDe<Estado>({
  'de-mas-a-menos': [
    { ...REPOSO, toca: 'fuerte' },
    { ...SIN_CABLE, toca: 'blanda' },
    { ...CAE, libres: 0, toca: 'debil' },
    { ...SIN_FOTO, toca: 'fantasma' },
    { ...EN_LA_COLA, toca: 'cola' },
    { ...EN_LA_COLA, fantasma: 'con quien limpia', archivo: 'cerrado', toca: 'cleaner' },
  ],
  'llena-con-el-cable': [
    { ...REPOSO, pasa: true, toca: 'recolector' },
    { ...REPOSO, libres: 0, toca: 'memoria' },
    { ...REPOSO, libres: 0, pasa: true, toca: 'fuerte' },
  ],
  'sobra-sitio': [
    { ...SIN_CABLE, toca: 'fuerte' },
    { ...SIN_CABLE, pasa: true, toca: 'recolector' },
    { ...SIN_CABLE, toca: 'blanda' },
  ],
  'falta-sitio': [
    { ...SIN_CABLE, libres: 0, toca: 'memoria' },
    { ...CAE, libres: 0, toca: 'blanda' },
    { ...SIN_FOTO, toca: 'recolector' },
  ],
  'un-album': [
    { ...CON_ALBUM, toca: 'blanda' },
    { ...CON_ALBUM, pasa: true, toca: 'recolector' },
    { ...CAE, otro: 'el álbum cae', libres: 0, toca: 'foto' },
  ],
  'todavia-la-da': [
    { ...SOLO_EL_HILO, toca: 'debil' },
    { ...REPOSO, atadas: ['fuerte', 'debil'], toca: 'fuerte' },
    { ...REPOSO, atadas: ['fuerte', 'debil'], pasa: true, toca: 'recolector' },
  ],
  'entre-dos-preguntas': [
    { ...SOLO_EL_HILO, toca: 'debil' },
    { ...CAE, toca: 'recolector' },
    { ...SIN_FOTO, toca: 'debil' },
  ],
  vuelve: [
    { ...CAE, toca: 'foto' },
    { ...REPOSO, atadas: ['fuerte'], toca: 'fuerte' },
    { ...REPOSO, atadas: ['fuerte'], pasa: true, toca: 'fantasma' },
    { ...EN_LA_COLA, toca: 'cola' },
  ],
  'cerrar-antes': [
    { ...CERRADO, toca: 'cleaner' },
    { ...CERRADO, atadas: ['debil'], toca: 'fantasma' },
    { ...SIN_FOTO, fantasma: 'suelta', archivo: 'cerrado', pasa: true, toca: 'recolector' },
    { ...SIN_FOTO, fantasma: 'suelta', archivo: 'cerrado', toca: 'cola' },
  ],
  'la-accion-la-tiene': [
    { ...LA_TIENE_EL_CLEANER, toca: 'cleaner' },
    { ...LA_TIENE_EL_CLEANER, atadas: ['debil'], toca: 'fuerte' },
    { ...LA_TIENE_EL_CLEANER, atadas: ['debil'], pasa: true, toca: 'recolector' },
    { ...LA_TIENE_EL_CLEANER, atadas: ['debil'], libres: 0, toca: 'cola' },
  ],
  'nadie-guarda-la-fantasma': [
    { ...SOLO_EL_HILO, toca: 'fantasma' },
    { ...CAE, fantasma: 'perdida', toca: 'recolector' },
    { ...SIN_FOTO, fantasma: 'perdida', toca: 'cola' },
    { ...SIN_FOTO, fantasma: 'perdida', libres: 0, toca: 'cleaner' },
  ],
  'el-hilo-esta-con-otra': [
    { ...SOLO_EL_HILO, conOtra: true, toca: 'cleaner' },
    { ...EN_LA_COLA, conOtra: true, toca: 'cola' },
    { ...EN_LA_COLA, fantasma: 'con quien limpia', archivo: 'cerrado', toca: 'cleaner' },
  ],
}) satisfies EstadoDelPaso<Estado>;
const luzDe = ({ toca }: Estado, pieza: string): number => (toca === pieza ? 1 : 0);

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
const NOMBRES: Readonly<Record<Cual, string>> = {
  fuerte: 'fuerte',
  blanda: 'blanda',
  debil: 'débil',
  fantasma: 'fantasma',
};
const enLaViga = (cual: Cual): V3 => [POR_DONDE[cual], VIGA.y - 2.2, VIGA.z + 1.3];

/** Lo que contesta `get()`. La fantasma, `null` desde el primer momento. */
const contesta = (cual: Cual, { atadas }: Estado): 'está' | 'null' =>
  cual !== 'fantasma' && atadas.includes(cual) ? 'está' : 'null';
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

const FOTO = { ancho: 5.8, alto: 4.5, z: -0.5 } as const;
/** Casi de pie también, y todo lo que lleva pintado va en ese plano. */
const GRADOS = 80;
const DE_PIE = (GRADOS * Math.PI) / 180;
/** Del cable cuelga tiesa. De la goma, un poco más abajo, y sin nada que la sujete, casi encima del recolector. */
function alturaDeLaFoto({ atadas, otro, foto }: Estado): number {
  if (foto === 'cae') return MESA + 0.3;
  if (atadas.includes('fuerte')) return 3.9;
  if (otro === 'quien limpia') return 3.6;
  return atadas.includes('blanda') ? 3.2 : 2.9;
}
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
  const luz = luzDe(estado, 'foto');
  if (estado.foto === 'recogida')
    return [caja('foto', 'foto', [0, MESA + 0.1, FOTO.z], [0.5, 0.1, 0.5], 'papel')];
  return [
    enCuesta(
      caja('foto', 'foto', enLaFoto(estado, 0, 0), [FOTO.ancho, 0.3, FOTO.alto], 'papel', {
        luz,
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
const HILOS: Readonly<Record<Atada, Hilo>> = {
  fuerte: { radio: 0.17, material: 'aluminio', atado: -2 },
  blanda: { radio: 0.12, material: 'cobre', atado: -0.4 },
  debil: { radio: 0.05, material: 'papel', atado: 1.2 },
};
/** El álbum cuelga a la izquierda de la foto, y guarda una referencia corriente a ella. */
const ALBUM = { x: -6.3, y: 5.4, z: -0.6, ancho: 3.6, alto: 2.5 } as const;

/** Un hilo que no se ve. Se guarda dentro de la mesa, para que salga de ahí cuando haga falta. */
const escondido = (id: string, pieza: string, x: number, material: Material): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en: [x, MESA / 2, FOTO.z],
  hasta: [x + 0.4, MESA / 2, FOTO.z],
  radio: 0.05,
  arco: 0,
  material,
});

/** Un hilo atado cuelga más o menos. Al soltarlo se queda un cabo en su ficha, menos el de coser, que se queda en la foto. */
function hilo(cual: Atada, estado: Estado): Solido {
  const { radio, material, atado } = HILOS[cual];
  const [x, y, z] = enLaViga(cual);
  const puesto = estado.atadas.includes(cual);
  const luz = luzDe(estado, cual);
  // Se mete en el canto de la foto, a mitad de su grosor, y no asoma por delante.
  const enSuFoto = enLaFoto(estado, atado, FOTO.alto - 0.25, 0.1);
  if (cual === 'debil' && !puesto) {
    if (estado.foto === 'recogida') return escondido('hilo/debil', cual, 0, material);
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
      luz,
    };
  }
  const enElAlbum = cual === 'blanda' && estado.otro === 'el álbum';
  const llega: V3 = enElAlbum ? [ALBUM.x + 1.2, ALBUM.y + ALBUM.alto - 0.2, ALBUM.z - 0.4] : enSuFoto;
  // La goma se tensa cuando algo cuelga de ella. El de coser no se tensa nunca.
  const tensa = cual === 'fuerte' || (cual === 'blanda' && !estado.atadas.includes('fuerte'));
  const arco = tensa ? 0 : cual === 'debil' ? -0.9 : -0.7;
  return {
    id: `hilo/${cual}`,
    pieza: cual,
    forma: 'hilo',
    en: [x, y + 0.1, z],
    hasta: puesto ? llega : [x, y - 1.3, z],
    radio,
    arco: puesto ? arco : 0,
    material,
    luz,
  };
}

/** Un cable de más, que solo está en su caso. */
function cableDeMas(
  id: string,
  pieza: string,
  puesto: boolean,
  en: V3,
  hasta: V3,
  mas: { arco?: number; luz: number },
): Solido {
  const { radio, material } = HILOS.fuerte;
  return puesto
    ? { id, pieza, forma: 'hilo', en, hasta, radio, material, ...mas }
    : escondido(id, pieza, en[0], material);
}

function elAlbum(estado: Estado): readonly Solido[] {
  const cae = estado.otro === 'el álbum cae';
  const esta = cae || estado.otro === 'el álbum';
  // Al caer se queda delante de la foto, para que se vean los dos.
  const [x, y, z]: V3 = cae ? [-2.2, MESA + 2, FOTO.z + 0.85] : [ALBUM.x, ALBUM.y, ALBUM.z];
  const luz = luzDe(estado, 'blanda') * 0.5;
  return [
    esta
      ? enCuesta(
          caja('album', 'blanda', [x, y, z], [ALBUM.ancho, 0.45, ALBUM.alto], 'laca', {
            luz,
            impresos: [letra('álbum', 0.95, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
          }),
          GRADOS,
        )
      : caja('album', 'blanda', [x, 0.05, z], [ALBUM.ancho, 0.2, ALBUM.alto], 'laca'),
    cableDeMas(
      'album/cable',
      'fuerte',
      esta,
      cae
        ? [x + 1.4, y + ALBUM.alto - 0.3, z - 0.3]
        : [x + ALBUM.ancho / 2 - 0.15, y + 0.9 * Math.sin(DE_PIE), z - 0.1],
      cae ? enLaFoto(estado, 0.9, FOTO.alto - 0.2, 0.2) : enLaFoto(estado, -FOTO.ancho / 2 + 0.2, 2.6, 0.1),
      { arco: cae ? 0.8 : -0.35, luz },
    ),
  ];
}

const PUNTOS = 5;
/** La fantasma señala la foto con una fila de puntos que se queda corta. Si ya no señala, se recogen dentro de la viga. */
function losPuntos(estado: Estado): readonly Solido[] {
  const [x, y, z] = enLaViga('fantasma');
  const hacia: V3 = [4.3, 6.5, FOTO.z];
  const apunta = estado.fantasma === 'apunta';
  return Array.from({ length: PUNTOS }, (_, i): Solido => {
    const t = (i + 0.6) / PUNTOS;
    const mide = apunta ? 0.42 - i * 0.05 : 0.05;
    return {
      id: `fantasma/punto-${String(i)}`,
      pieza: 'fantasma',
      forma: 'esfera',
      en: apunta
        ? [x + (hacia[0] - x) * t, y + (hacia[1] - y) * t - 0.2, z + (hacia[2] - z) * t]
        : [x, VIGA.y + 0.4, VIGA.z],
      mide: [mide, mide, mide],
      material: 'aluminio',
      luz: luzDe(estado, 'fantasma'),
    };
  });
}

/* ---- Debajo ---- */

/** Una caja abierta por arriba, con su nombre delante. Al pasar, se levanta hasta la foto. */
const RECOGE = { ancho: 8.6, alto: 2.1, fondo: 3.4, pared: 0.25, sube: 0.55 } as const;
function elRecolector(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'recolector');
  const y = MESA + (estado.pasa ? RECOGE.sube : 0);
  const pared = { luz: luz * 0.4 };
  return [
    ...[-1, 1].flatMap((lado) => [
      caja(
        `recolector/lado/${String(lado)}`,
        'recolector',
        [lado * (RECOGE.ancho / 2 - RECOGE.pared / 2), y, FOTO.z - 0.3],
        [RECOGE.pared, RECOGE.alto, RECOGE.fondo],
        'plastico',
        pared,
      ),
      caja(
        `recolector/frente/${String(lado)}`,
        'recolector',
        [0, y, FOTO.z - 0.3 + lado * (RECOGE.fondo / 2)],
        [RECOGE.ancho, RECOGE.alto, RECOGE.pared],
        'plastico',
        pared,
      ),
    ]),
    caja(
      'recolector/nombre',
      'recolector',
      [0, y + RECOGE.alto / 2, FOTO.z - 0.3 + RECOGE.fondo / 2 + 0.2],
      [7.6, 0.1, 1.5],
      'resina',
      {
        giro: [90, 0, 0],
        luz,
        impresos: [letra('recolector', 1.05, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
      },
    ),
  ];
}

/** El montón, de 256 MiB, en ocho bloques de 32. Los que están en uso asoman. */
const MONTON = { x: -8.1, z: -0.65, ancho: 6, alto: 2.5, fondo: 3.1, bloque: 32, cuantos: 8 } as const;
function laMemoria(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'memoria');
  const { x, z, ancho, alto, fondo, bloque, cuantos } = MONTON;
  const enUso = cuantos - estado.libres / bloque;
  return [
    caja('memoria', 'memoria', [x, MESA, z], [ancho, alto, fondo], 'plastico', { luz: luz * 0.4 }),
    ...Array.from({ length: cuantos }, (_, i): Solido => {
      const [columna, fila] = [i % 4, Math.floor(i / 4)];
      const usado = i < enUso;
      return caja(
        `memoria/bloque/${String(i)}`,
        'memoria',
        [x + (columna - 1.5) * 1.42, usado ? MESA + alto : MESA + alto - 1, z + (fila - 0.5) * 1.42],
        [1.22, 0.9, 1.22],
        'estaño',
        { luz: usado ? luz * 0.6 : 0 },
      );
    }),
    caja(
      'memoria/letrero',
      'memoria',
      [x, MESA + alto / 2, z + fondo / 2 + 0.08],
      [5.6, 0.1, 2.2],
      'resina',
      {
        giro: [90, 0, 0],
        luz,
        impresos: [
          letra('libres', 0.85, [0, -0.5], { letra: 'interfaz', tinta: 'claro' }),
          letra(`${String(estado.libres)} MiB`, 0.9, [0, 0.45], { tinta: 'claro' }),
        ],
      },
    ),
  ];
}

/* ---- A la derecha ---- */

/** La cola y la mesa del hilo están una al lado de la otra. Al sacar una referencia, pasa de la primera a la segunda. */
const MUEBLE = { ancho: 4.8, alto: 1.5, fondo: 3.4, z: 1 } as const;
const MUEBLES = {
  cola: { x: 14.8, material: 'plastico', nombre: 'la cola' },
  cleaner: { x: 20, material: 'carton', nombre: 'el hilo' },
} as const;
type Mueble = keyof typeof MUEBLES;
const encimaDe = (mueble: Mueble): V3 => [
  MUEBLES[mueble].x,
  MESA + MUEBLE.alto + 0.1,
  MUEBLE.z + MUEBLE.fondo / 2 - 0.35,
];

function elMueble(cual: Mueble, estado: Estado): readonly Solido[] {
  const { x, material, nombre } = MUEBLES[cual];
  const id = cual === 'cola' ? cual : 'cleaner/mesa';
  const luz = luzDe(estado, cual);
  return [
    caja(id, cual, [x, MESA, MUEBLE.z], [MUEBLE.ancho, MUEBLE.alto, MUEBLE.fondo], material, {
      luz: luz * 0.4,
    }),
    caja(
      `${id}/tablero`,
      cual,
      [x, MESA + MUEBLE.alto, MUEBLE.z],
      [MUEBLE.ancho - 0.3, 0.1, MUEBLE.fondo - 0.5],
      'carton',
      { luz },
    ),
    caja(
      `${id}/nombre`,
      cual,
      [x, MESA + MUEBLE.alto / 2, MUEBLE.z + MUEBLE.fondo / 2 + 0.08],
      [MUEBLE.ancho - 0.6, 0.1, 1.25],
      'resina',
      {
        giro: [90, 0, 0],
        luz,
        impresos: [letra(nombre, 1.05, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
      },
    ),
  ];
}

/** Detrás y más alto, quien limpia, y el archivo que hay que cerrar cuando la foto no esté. */
const DETRAS = { alto: 2.7, z: -1.15 } as const;
function elCleaner(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'cleaner');
  const cerrado = estado.archivo === 'cerrado';
  const [x, y, z] = [MUEBLES.cleaner.x, MESA + DETRAS.alto, DETRAS.z];
  const [ancho, fondo, cuesta] = [4.2, 2.6, 40];
  // El lomo es el borde de arriba, y por él gira la tapa.
  const lomo: V3 = [
    x,
    y + fondo * Math.sin((cuesta * Math.PI) / 180) + 0.1,
    z - fondo * Math.cos((cuesta * Math.PI) / 180),
  ];
  return [
    caja('escalon', null, [17.4, MESA, z - 1.15], [10, DETRAS.alto, 2.5], 'carton'),
    enCuesta(
      tarjeta(
        'cleaner',
        'cleaner',
        [MUEBLES.cola.x, y, z],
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
    cableDeMas(
      'cleaner/cable',
      'cleaner',
      estado.otro === 'quien limpia',
      [MUEBLES.cola.x - 2.2, y + 1.2, z - 0.75],
      enLaFoto(estado, FOTO.ancho / 2 - 0.2, 2.9, 0.1),
      { arco: -0.9, luz },
    ),
  ];
}

/** La fantasma de otra foto, que ha llegado antes y ya la tiene el hilo. Fuera de su caso está metida en el tablero. */
function laOtra(estado: Estado): Solido {
  const [x, y, z] = encimaDe('cleaner');
  return enCuesta(
    caja(
      'cleaner/otra',
      'cleaner',
      estado.conOtra ? [x, y, z] : [x, 0.05, MUEBLE.z + 1],
      [FICHA.ancho, 0.25, FICHA.alto],
      'papel',
      {
        impresos: [
          letra('fantasma', 0.95, [0, -0.62], { letra: 'interfaz' }),
          letra('de otra', 0.95, [0, 0.66], { letra: 'interfaz' }),
        ],
        luz: estado.conOtra ? luzDe(estado, 'cleaner') : 0,
      },
    ),
    estado.conOtra ? 40 : 0,
  );
}

function lasFichas(estado: Estado): readonly Solido[] {
  const luz = (cual: Cual): number => luzDe(estado, cual);
  const enSuSitio = [enLaViga('fantasma'), COLGADA] as const;
  const donde: Readonly<Record<Estado['fantasma'], readonly [V3, number]>> = {
    apunta: enSuSitio,
    suelta: enSuSitio,
    'en la cola': [encimaDe('cola'), 40],
    'con quien limpia': [encimaDe('cleaner'), 40],
    // Se la lleva el recolector, y no deja rastro.
    perdida: [[0, 0.05, 0.9], 0],
  };
  const [en, grados] = donde[estado.fantasma];
  return [
    ...(['fuerte', 'blanda', 'debil'] as const).flatMap((cual) => [
      ficha(cual, enLaViga(cual), COLGADA, estado, { luz: luz(cual) }),
      hilo(cual, estado),
    ]),
    ficha('fantasma', en, grados, estado, { luz: luz('fantasma') }),
    laOtra(estado),
    ...losPuntos(estado),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [5.3, 0, -0.4], [35.4, MESA, 7.4], 'carton', { canto: 0.12 }),
  ...portico,
  ...lasFichas(estado),
  ...laFoto(estado),
  ...elAlbum(estado),
  ...elRecolector(estado),
  ...laMemoria(estado),
  ...elMueble('cola', estado),
  ...elMueble('cleaner', estado),
  ...elCleaner(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 26 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
