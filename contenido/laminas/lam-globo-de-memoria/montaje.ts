/**
 * Tres pisos, cada uno apoyado en el de debajo: la máquina, el hipervisor y el invitado. Una losa es un gigabyte, arriba
 * y abajo, así que se pueden contar: lo que mide el globo es lo que sale por delante de la memoria de la máquina.
 *
 * El hipervisor es una bomba con su manguera. No elige las páginas. Quien las elige es la grúa que hay detrás, el
 * núcleo invitado, y está siempre encima de la que daría a continuación.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Los gigabytes de cada cosa. Los del invitado suman siempre 8. */
export interface Estado {
  readonly globo: number;
  readonly libres: number;
  readonly cache: number;
  /** Las páginas del globo a las que el hipervisor les ha quitado ya el marco. */
  readonly sinMarco: number;
  /** Los marcos que se han apartado para otro. */
  readonly apartados: number;
  /** Lo que el hipervisor quiere que mida el globo. */
  readonly quiere: number;
  readonly quien?: 'hipervisor' | 'globo' | 'nucleo' | 'libres' | 'cache' | 'pmap' | 'recuperados';
}

const PROGRAMAS = 5;
const AL_EMPEZAR: Estado = { globo: 0, libres: 1, cache: 2, sinMarco: 0, apartados: 0, quiere: 0 };
const HINCHADO: Estado = { globo: 3, libres: 0, cache: 0, sinMarco: 3, apartados: 3, quiere: 3 };
/** En el papel, a medio hinchar: así está todo a la vista. */
export const REPOSO: Estado = { globo: 1, libres: 0, cache: 2, sinMarco: 1, apartados: 1, quiere: 1 };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  hinchar: [
    { ...AL_EMPEZAR, quiere: 3, quien: 'hipervisor' },
    { ...AL_EMPEZAR, quiere: 3, quien: 'globo' },
    { ...AL_EMPEZAR, quiere: 3, quien: 'nucleo' },
    { ...AL_EMPEZAR, quiere: 3, globo: 1, libres: 0, quien: 'libres' },
    { ...AL_EMPEZAR, quiere: 3, globo: 3, libres: 0, cache: 0, quien: 'cache' },
    { ...HINCHADO, apartados: 0, quien: 'pmap' },
    { ...HINCHADO, quien: 'recuperados' },
  ],
  deshinchar: [
    { ...HINCHADO, quiere: 0, quien: 'hipervisor' },
    { ...HINCHADO, quiere: 0, sinMarco: 0, apartados: 0, quien: 'pmap' },
    { ...AL_EMPEZAR, libres: 3, cache: 0, quien: 'globo' },
    { ...AL_EMPEZAR, libres: 3, cache: 0, quien: 'libres' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

const LOSA = { ancho: 3.05, fondo: 2.5 } as const;
const PASO = 3.3;
const LOSAS = 8;
/** El centro de cada puesto. El −1 es el de la bomba, y el 8, el de los nombres. */
const x = (puesto: number): number => (puesto - (LOSAS - 1) / 2) * PASO;

const BASE = 0.4;
const PISO = 1.3;
/** Lo alto a lo que se apoya lo de cada piso. */
const Y = { maquina: BASE, hipervisor: BASE + PISO, invitado: BASE + 2 * PISO } as const;
const Z = { atras: -6.5, losas: -4.75, rotulos: -2.15, pmap: -0.35, marcos: 2.6, adelantados: 3.9 } as const;
const LARGO = (LOSAS + 2) * PASO + 0.4;

/** Los marcos de verdad no están en orden: cada página cae donde había sitio. */
const MARCOS = [12, 3, 9, 6, 15, 1, 8, 4] as const;

/** El pmap, sus cables y los marcos suben juntos: si no, los cables se quedarían colgando. */
const SUBE = {
  globo: { aparte: [0, 3.4, 0], turno: 0 },
  nucleo: { aparte: [0, 2.6, -0.6], turno: 0.3 },
  losas: { aparte: [0, 1.5, 0], turno: 0.6 },
  marcos: { aparte: [0, 0.7, 0], turno: 1 },
} as const;

/** Un rótulo de estantería: inclinado hacia quien lee, con el canto de abajo apoyado. */
function rotulo(
  id: string,
  pieza: string,
  [enX, y, z]: V3,
  renglones: readonly [string, string],
  { ancho = LOSA.ancho, ...mas }: Mas & { readonly ancho?: number } = {},
): Solido {
  const [fondo, grados] = [2.15, 36];
  const media = Math.sin((grados * Math.PI) / 180) * (fondo / 2);
  return caja(id, pieza, [enX, y + media, z], [ancho, 0.12, fondo], 'papel', {
    giro: [grados, 0, 0],
    impresos: enDosRenglones(renglones),
    ...mas,
  });
}
const enDosRenglones = ([uno, otro]: readonly [string, string], cuerpo = 0.95): readonly Impreso[] => [
  letra(uno, cuerpo, [0, -0.5], { letra: 'interfaz' }),
  letra(otro, cuerpo, [0, 0.52], { letra: 'interfaz' }),
];
const enGigas = (cuantos: number): string => `${String(cuantos)} GiB`;

/* ---- La máquina ---- */

function maquina({ sinMarco, apartados, quien }: Estado): readonly Solido[] {
  const frente = Z.adelantados + LOSA.fondo / 2 + 0.35;
  return [
    caja('maquina', 'anfitrion', [0, 0, (Z.atras + frente) / 2], [LARGO, BASE, frente - Z.atras], 'laca'),
    ...MARCOS.map((numero, i): Solido => {
      const fuera = i < apartados;
      const suelto = i < sinMarco;
      return caja(
        `marco-${String(i)}`,
        fuera ? 'anfitrion/recuperados' : 'anfitrion/del-invitado',
        [x(i), Y.maquina, fuera ? Z.adelantados : Z.marcos],
        [LOSA.ancho, 0.7, LOSA.fondo],
        'resina',
        {
          luz: (suelto && quien === 'pmap') || (fuera && quien === 'recuperados') ? 1 : 0,
          // Antes de que lo reciba otro hay que borrarlo.
          impresos: fuera
            ? [letra(String(numero), 1.2, [0, -0.5]), letra('a cero', 0.86, [0, 0.6], { letra: 'interfaz' })]
            : [letra(String(numero), 1.2)],
          ...SUBE.marcos,
        },
      );
    }),
    rotulo(
      'rotulo-recuperados',
      'anfitrion/recuperados',
      [x(-1), Y.maquina, Z.adelantados],
      ['para otro', enGigas(apartados)],
      { ancho: 3.3, luz: quien === 'recuperados' ? 1 : 0, ...SUBE.marcos },
    ),
    rotulo(
      'rotulo-marcos',
      'anfitrion/del-invitado',
      [x(8) + 0.1, Y.maquina, Z.marcos + 0.5],
      ['marcos', enGigas(LOSAS - sinMarco)],
      SUBE.marcos,
    ),
  ];
}

/* ---- El hipervisor ---- */

function hipervisor({ sinMarco, quiere, globo, quien }: Estado): readonly Solido[] {
  const frente = Z.pmap + 1.4;
  const manda = quien === 'hipervisor' ? 1 : 0;
  const cambia = (i: number): number => (quien === 'pmap' && i < HINCHADO.sinMarco ? 1 : 0);
  /** Cuanto más ha empujado, más abajo está el mango. */
  const vastago = 2.1 - 0.5 * globo;
  const [bx, by, bz]: V3 = [x(-1), Y.hipervisor, Z.pmap];
  const cilindro = (id: string, y: number, mide: V3, material: Material): Solido => ({
    id,
    pieza: 'hipervisor',
    forma: 'cilindro',
    en: [bx, y, bz],
    mide,
    material,
    luz: manda,
  });
  return [
    caja(
      'hipervisor',
      'hipervisor',
      [0, BASE, (Z.atras + frente) / 2],
      [LARGO - 0.2, PISO, frente - Z.atras],
      'aluminio',
    ),
    rotulo(
      'rotulo-hipervisor',
      'hipervisor',
      [x(8), Y.hipervisor, Z.pmap - 0.1],
      ['quitar', enGigas(quiere)],
      { luz: manda },
    ),
    cilindro('bomba', by, [1.6, 1.6, 1.6], 'cobre'),
    cilindro('bomba/vastago', by + 1.6, [0.3, vastago, 0.3], 'plastico'),
    caja('bomba/mango', 'hipervisor', [bx, by + 1.6 + vastago, bz], [2, 0.34, 0.45], 'plastico', {
      luz: manda,
    }),
    ...MARCOS.flatMap((numero, i): readonly Solido[] => {
      const quitado = i < sinMarco;
      return [
        caja(
          `pmap-${String(i)}`,
          'hipervisor/pmap',
          [x(i), Y.hipervisor, Z.pmap],
          [LOSA.ancho, 0.25, 1.8],
          quitado ? 'carton' : 'papel',
          {
            impresos: [
              quitado ? letra('nada', 1.12, [0, 0], { letra: 'interfaz' }) : letra(String(numero), 1.2),
            ],
            luz: cambia(i),
            ...SUBE.marcos,
          },
        ),
        ...flecha(
          `apunta-${String(i)}`,
          'hipervisor/pmap',
          [x(i), Y.hipervisor + 0.25, Z.pmap + 0.8],
          [x(i), Y.maquina + 0.7, Z.marcos - 0.75],
          { tendida: !quitado, radio: 0.1, arco: 0.5 },
          { luz: quitado ? 0 : cambia(i), ...SUBE.marcos },
        ),
      ];
    }),
  ];
}

/* ---- El invitado ---- */

type Uso = 'globo' | 'libres' | 'cache' | 'programas';
const COMO_ES: Readonly<Record<Uso, readonly [material: Material, alto: number]>> = {
  // Debajo del globo la página sigue estando, y no la usa nadie.
  globo: ['carton', 0.08],
  libres: ['papel', 0.35],
  cache: ['carton', 0.9],
  programas: ['cobre', 1.25],
};

function memoriaDelInvitado({ globo, libres, cache, quien }: Estado): readonly Solido[] {
  const usoDe = (i: number): Uso =>
    i < globo ? 'globo' : i < globo + libres ? 'libres' : i < globo + libres + cache ? 'cache' : 'programas';
  const rotulos = [
    ['libres', 'libres', libres, x(libres > 1 ? 1 : 0)],
    // Si no queda, el rótulo se queda en el sitio en que estaba.
    ['cache', 'caché', cache, (x(1) + x(2)) / 2 + (libres > 1 ? PASO : 0)],
    ['programas', 'programas', PROGRAMAS, x(5)],
  ] as const;
  return [
    ...Array.from({ length: LOSAS }, (_, i): Solido => {
      const uso = usoDe(i);
      const [material, alto] = COMO_ES[uso];
      return caja(
        `losa-${String(i)}`,
        `invitado/${uso}`,
        [x(i), Y.invitado, Z.losas],
        [LOSA.ancho, alto, LOSA.fondo],
        material,
        { luz: quien === uso ? 1 : 0, ...SUBE.losas },
      );
    }),
    ...rotulos.map(([cual, nombre, cuantos, enX]) =>
      rotulo(
        `rotulo-${cual}`,
        `invitado/${cual}`,
        [enX, Y.hipervisor + 0.35, Z.rotulos],
        [nombre, enGigas(cuantos)],
        { ancho: cual === 'programas' ? 4.8 : LOSA.ancho, luz: quien === cual ? 1 : 0, ...SUBE.losas },
      ),
    ),
  ];
}

/** Lo más que llega a hincharse. */
const BULTOS = HINCHADO.globo;

/** El globo tiene un bulto por gigabyte. Los que están sin hinchar esperan dentro del último. */
function bulto(i: number, globo: number): Solido {
  const mide: V3 = globo === 0 ? [0.7, 0.7, 0.7] : i < globo ? [3.8, 2.6, 2.5] : [1.4, 1.4, 1.4];
  const enX = globo === 0 ? x(-1) + 1.8 : x(Math.min(i, globo - 1)) + 0.4;
  return {
    id: `globo-${String(i)}`,
    pieza: 'invitado/globo',
    forma: 'esfera',
    en: [enX, Y.invitado + 0.1 + (globo > i || globo === 0 ? 0 : 0.6), Z.losas],
    mide,
    material: 'dato',
    ...SUBE.globo,
  };
}

/** El controlador, que es quien pide, el globo que sale de él y la manguera que viene de la bomba. */
function elGlobo({ globo, quiere, quien }: Estado): readonly Solido[] {
  const pide = quien === 'globo' || quien === 'nucleo';
  // Hasta que el hipervisor no ha acabado de decirlo, el controlador no lo sabe.
  const leFalta = globo < quiere && quien !== 'hipervisor';
  return [
    caja('controlador', 'invitado/globo', [x(-1), Y.invitado, Z.losas], [2.9, 0.9, LOSA.fondo], 'resina', {
      luz: pide ? 1 : 0,
      impresos: enDosRenglones(['globo', leFalta ? `pide ${String(quiere)}` : enGigas(globo)], 1.06),
    }),
    ...Array.from({ length: BULTOS }, (_, i) => bulto(i, globo)),
    ...flecha(
      'manguera',
      'hipervisor',
      [x(-1) - 0.7, Y.hipervisor + 0.6, Z.pmap - 0.4],
      [x(-1) - 0.9, Y.invitado + 0.5, Z.losas + LOSA.fondo / 2 + 0.1],
      { radio: 0.18, arco: 1.1 },
      { luz: quien === 'hipervisor' || quien === 'globo' ? 1 : 0 },
    ),
  ];
}

/** La grúa: el carril, el carro y el brazo, que baja hasta la losa que daría ahora. */
function grua({ globo, quien }: Estado): readonly Solido[] {
  const pieza = 'invitado/nucleo';
  const enX = x(globo);
  const alto = Y.invitado + 2.7;
  const carril = Z.atras + 0.35;
  const mas = { luz: quien === 'nucleo' ? 1 : 0, ...SUBE.nucleo } as const;
  return [
    caja('carril', pieza, [0, alto, carril], [LARGO - 3, 0.3, 0.5], 'plastico', SUBE.nucleo),
    ...(['izquierdo', 'derecho'] as const).map((lado) =>
      caja(
        `carril/pie-${lado}`,
        pieza,
        [((lado === 'izquierdo' ? -1 : 1) * (LARGO - 3.6)) / 2, Y.invitado, carril],
        [0.35, 2.7, 0.35],
        'plastico',
        SUBE.nucleo,
      ),
    ),
    caja('carro', pieza, [enX, alto + 0.3, carril + 0.1], [1.8, 0.4, 0.9], 'oro', mas),
    // El letrero, inclinado como los rótulos: tumbado, de lejos no se leía.
    caja('carro/letrero', pieza, [enX, alto + 1.15, carril + 0.35], [4.2, 0.14, 1.6], 'oro', {
      giro: [36, 0, 0],
      impresos: [letra('núcleo', 1.15, [0, 0], { letra: 'interfaz' })],
      ...mas,
    }),
    caja(
      'brazo/viga',
      pieza,
      [enX, alto, (Z.losas + carril) / 2],
      [0.35, 0.28, Z.losas - carril + 0.35],
      'oro',
      mas,
    ),
    caja('brazo', pieza, [enX, alto - 1.3, Z.losas], [0.35, 1.3, 0.35], 'oro', mas),
  ];
}

const invitado = (estado: Estado): readonly Solido[] => {
  const frente = Z.losas + 1.75;
  return [
    caja(
      'invitado',
      'invitado',
      [0, Y.hipervisor, (Z.atras + frente) / 2],
      [LARGO - 0.2, PISO, frente - Z.atras],
      'carton',
      { tono: -0.25 },
    ),
    rotulo(
      'rotulo-invitado',
      'invitado',
      [x(8) + 0.9, Y.invitado, Z.losas + 0.8],
      ['invitado', enGigas(LOSAS)],
      SUBE.losas,
    ),
    ...memoriaDelInvitado(estado),
    ...elGlobo(estado),
    ...grua(estado),
  ];
};

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...maquina(estado),
  ...hipervisor(estado),
  ...invitado(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -14, altura: 40 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
