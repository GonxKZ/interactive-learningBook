/**
 * La misma historia, contada cuatro veces. Al fondo está lo que hacen los dos programas, paso a paso. Delante hay una
 * columna por nivel: primero las dos filas que se leen, después lo que pone de su parte la base de datos y al final
 * quién queda. Cada figura es una persona de guardia. Lo claro es de Alba y lo oscuro, de Bruno.
 *
 * En un caso, la tira del fondo se va llenando y su columna cuenta por dónde va. Las demás siguen enteras, para que se
 * puedan comparar.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Historia = 'confirmada' | 'repetible' | 'instantanea' | 'serializable';
type Quien = 'alba' | 'bruno';
type PorQuien<T> = Partial<Readonly<Record<Quien, T>>>;
const LOS_DOS = ['alba', 'bruno'] as const satisfies readonly Quien[];

/** Por dónde va una historia. */
interface Momento {
  /** Lo que ha dejado cada una al leer: sus cerrojos, su foto o su apunte. Y si ya lo ha soltado. */
  readonly leido: PorQuien<'puesto' | 'suelto'>;
  /** Quién ha confirmado que libra. Su figura ya no está en la fila. */
  readonly libran: readonly Quien[];
  /** Quién falta en la foto de Bruno, cuando empieza después de que ella confirme. */
  readonly faltaEnLaFoto?: 'alba';
  /** De quién sale una flecha hacia la otra: la que espera, o la que tendría que ir antes. */
  readonly flechas: readonly Quien[];
  /** Con instantáneas, la fila que ha cambiado cada una. No la ve nadie más hasta que confirma. */
  readonly escrito: PorQuien<string>;
  /** Lo que sale al comparar esas dos filas. */
  readonly comparadas?: 'la misma' | 'distintas';
  /** Cuántas personas quedan, en el caso que lo guarda en una fila. */
  readonly cuenta?: 1 | 2;
  /** La que se aborta. */
  readonly cae?: Quien;
  /** Quién queda, cuando ha acabado. */
  readonly quedan?: readonly Quien[];
  /** Lo que se está contando. */
  readonly luz?: 'leido' | 'choque' | 'final';
}

/** Lo que puede hacer un programa en un paso, con lo que ocupa a lo ancho en la tira y la pieza de la que es. */
const ACCIONES = {
  'lee las dos filas': { ancho: 9.6, pieza: 'programas/lecturas' },
  'lee las dos': { ancho: 7.1, pieza: 'programas/lecturas' },
  'reserva las dos': { ancho: 9.5, pieza: 'programas/lecturas' },
  'mira las dos': { ancho: 7.9, pieza: 'programas/lecturas' },
  'lee otra vez': { ancho: 7.5, pieza: 'programas/lecturas' },
  'se pone libre': { ancho: 8.3, pieza: 'programas/escrituras' },
  espera: { ancho: 5.2, pieza: 'programas' },
  aborta: { ancho: 5, pieza: 'programas' },
  acaba: { ancho: 4.8, pieza: 'programas' },
  'se queda': { ancho: 6.4, pieza: 'programas' },
} as const;
type Accion = keyof typeof ACCIONES;

interface Paso {
  readonly quien: Quien;
  readonly hace: Accion;
}
const alba = (hace: Accion): Paso => ({ quien: 'alba', hace });
const bruno = (hace: Accion): Paso => ({ quien: 'bruno', hace });

export interface Estado {
  /** Lo que llevan hecho los dos programas. */
  readonly tira: readonly Paso[];
  readonly luz?: 'lecturas' | 'escrituras';
  /** Las que van por uno de sus pasos. Las demás se ven enteras. */
  readonly historias: Partial<Readonly<Record<Historia, Momento>>>;
}

/** La mezcla de la que habla toda la lámina: las cuatro lecturas y después las dos escrituras. */
const LEEN = [alba('lee las dos filas'), bruno('lee las dos filas')] as const;
const ENTERA = [...LEEN, alba('se pone libre'), bruno('se pone libre')] as const;
export const REPOSO: Estado = { tira: ENTERA, historias: {} };

/* — Los casos ——————————————————————————————————————————————————————————————— */

const NADA: Momento = { leido: {}, libran: [], flechas: [], escrito: {} };
const PUESTO = { alba: 'puesto', bruno: 'puesto' } as const;
const SUELTO = { alba: 'suelto', bruno: 'suelto' } as const;
/** El final bueno, se llegue como se llegue. */
const QUEDA_BRUNO = { libran: ['alba'], quedan: ['bruno'], luz: 'final' } as const;
const NO_QUEDA_NADIE = { libran: LOS_DOS, quedan: [], luz: 'final' } as const;
const LAS_SUYAS = { alba: 'Alba', bruno: 'Bruno' } as const;
const LA_CUENTA = { alba: 'cuántos', bruno: 'cuántos' } as const;

/** Un paso en el que las columnas nombradas van todas por el mismo momento. */
const en = (
  cuales: readonly Historia[],
  tira: readonly Paso[],
  momento: Partial<Momento>,
  luz?: Estado['luz'],
): Estado => ({
  tira,
  ...(luz !== undefined && { luz }),
  historias: Object.fromEntries(cuales.map((cual) => [cual, { ...NADA, ...momento }])),
});
const TODAS = [
  'confirmada',
  'repetible',
  'instantanea',
  'serializable',
] as const satisfies readonly Historia[];
/**
 * Un paso de un programa que no es el de la lámina. Solo se cuenta en una columna, y las demás se quedan con sus dos filas
 * y sin final, porque el que enseñan enteras es el del otro programa.
 */
const conOtro = (cual: Historia, tira: readonly Paso[], momento: Partial<Momento>): Estado => ({
  tira,
  historias: { ...en(TODAS, tira, {}).historias, ...en([cual], tira, momento).historias },
});

const DE_UNA_EN_UNA = [alba('lee las dos filas'), alba('se pone libre'), bruno('lee las dos filas')] as const;
const RESERVANDO = [
  alba('reserva las dos'),
  bruno('espera'),
  alba('se pone libre'),
  bruno('lee las dos'),
] as const;
const ESPERANDO = [alba('lee las dos'), bruno('lee las dos'), alba('espera'), bruno('espera')] as const;
const OTRA_VEZ = [alba('se pone libre'), bruno('aborta'), bruno('lee otra vez')] as const;
const ABORTANDO = [
  alba('lee las dos'),
  bruno('lee las dos'),
  alba('se pone libre'),
  bruno('se pone libre'),
  bruno('aborta'),
] as const;
const MIRANDO = [bruno('mira las dos'), alba('lee las dos'), alba('se pone libre'), bruno('acaba')] as const;
const CON_CERROJOS = { leido: PUESTO } as const;
const CON_FOTOS = { leido: PUESTO, escrito: LAS_SUYAS } as const;
const CON_LA_CUENTA = { leido: PUESTO, escrito: LA_CUENTA } as const;

export const estadoDelPaso = pasosDe<Estado>({
  'una-detras-de-otra': [
    en(TODAS, DE_UNA_EN_UNA.slice(0, 1), { leido: { alba: 'puesto' } }, 'lecturas'),
    en(TODAS, DE_UNA_EN_UNA.slice(0, 2), { leido: { alba: 'suelto' }, libran: ['alba'] }, 'escrituras'),
    en(
      TODAS,
      DE_UNA_EN_UNA,
      { leido: { alba: 'suelto', bruno: 'puesto' }, libran: ['alba'], faltaEnLaFoto: 'alba' },
      'lecturas',
    ),
    en(TODAS, [...DE_UNA_EN_UNA, bruno('se queda')], { leido: SUELTO, ...QUEDA_BRUNO }),
  ],
  'la-que-suelta': [
    en(['confirmada'], ENTERA.slice(0, 1), { leido: { alba: 'puesto' }, luz: 'leido' }),
    en(['confirmada'], LEEN, { leido: { alba: 'suelto', bruno: 'puesto' }, luz: 'leido' }),
    en(['confirmada'], ENTERA.slice(0, 3), { leido: SUELTO, libran: ['alba'] }),
    en(['confirmada'], ENTERA, { leido: SUELTO, ...NO_QUEDA_NADIE }),
  ],
  'reservar-las-filas': [
    conOtro('confirmada', RESERVANDO.slice(0, 1), { leido: { alba: 'puesto' }, luz: 'leido' }),
    conOtro('confirmada', RESERVANDO.slice(0, 2), {
      leido: { alba: 'puesto' },
      flechas: ['bruno'],
      luz: 'choque',
    }),
    conOtro('confirmada', RESERVANDO.slice(0, 3), { leido: { alba: 'suelto' }, libran: ['alba'] }),
    conOtro('confirmada', RESERVANDO, {
      leido: { alba: 'suelto', bruno: 'puesto' },
      libran: ['alba'],
      luz: 'leido',
    }),
    conOtro('confirmada', [...RESERVANDO, bruno('se queda')], { leido: SUELTO, ...QUEDA_BRUNO }),
  ],
  'la-que-espera': [
    en(['repetible'], ESPERANDO.slice(0, 1), { leido: { alba: 'puesto' }, luz: 'leido' }),
    en(['repetible'], ESPERANDO.slice(0, 2), { ...CON_CERROJOS, luz: 'leido' }),
    en(['repetible'], ESPERANDO.slice(0, 3), { ...CON_CERROJOS, flechas: ['alba'], luz: 'choque' }),
    en(['repetible'], ESPERANDO, { ...CON_CERROJOS, flechas: LOS_DOS, luz: 'choque' }),
    // Al deshacer a Bruno se sueltan sus cerrojos, y ya nadie espera a nadie.
    en(['repetible'], [...ESPERANDO, bruno('aborta'), alba('se pone libre')], {
      leido: SUELTO,
      cae: 'bruno',
      ...QUEDA_BRUNO,
    }),
  ],
  'bruno-otra-vez': [
    en(['repetible', 'serializable'], OTRA_VEZ.slice(0, 2), { libran: ['alba'], cae: 'bruno' }),
    en(['repetible', 'serializable'], OTRA_VEZ, { leido: { bruno: 'puesto' }, libran: ['alba'] }, 'lecturas'),
    en(['repetible', 'serializable'], [...OTRA_VEZ, bruno('se queda')], {
      leido: { bruno: 'suelto' },
      ...QUEDA_BRUNO,
    }),
  ],
  'la-que-no-se-entera': [
    en(['instantanea'], LEEN, { leido: PUESTO, luz: 'leido' }),
    en(['instantanea'], ENTERA, { ...CON_FOTOS, luz: 'choque' }),
    en(['instantanea'], ENTERA, { ...CON_FOTOS, comparadas: 'distintas', luz: 'choque' }),
    en(['instantanea'], ENTERA, { ...CON_FOTOS, comparadas: 'distintas', ...NO_QUEDA_NADIE }),
  ],
  'la-misma-fila': [
    conOtro('instantanea', ABORTANDO.slice(0, 2), { leido: PUESTO, cuenta: 2, luz: 'leido' }),
    conOtro('instantanea', ABORTANDO.slice(0, 4), { ...CON_LA_CUENTA, cuenta: 2, luz: 'choque' }),
    conOtro('instantanea', ABORTANDO.slice(0, 4), {
      ...CON_LA_CUENTA,
      libran: ['alba'],
      cuenta: 1,
      comparadas: 'la misma',
      luz: 'choque',
    }),
    conOtro('instantanea', ABORTANDO, {
      ...CON_LA_CUENTA,
      cuenta: 1,
      comparadas: 'la misma',
      cae: 'bruno',
      ...QUEDA_BRUNO,
    }),
  ],
  'la-que-apunta': [
    en(['serializable'], ABORTANDO.slice(0, 2), { leido: PUESTO, luz: 'leido' }),
    en(['serializable'], ABORTANDO.slice(0, 3), { leido: PUESTO, flechas: ['bruno'], luz: 'choque' }),
    en(['serializable'], ABORTANDO.slice(0, 4), { leido: PUESTO, flechas: LOS_DOS, luz: 'choque' }),
    en(['serializable'], ABORTANDO, { leido: PUESTO, flechas: LOS_DOS, cae: 'bruno', ...QUEDA_BRUNO }),
  ],
  // Las cuatro a la vez: con cerrojos hasta el final hay que esperar a quien mira, y en las otras tres, no.
  'bruno-solo-mira': [
    en(TODAS, MIRANDO.slice(0, 1), { leido: { bruno: 'puesto' } }, 'lecturas'),
    {
      tira: MIRANDO.slice(0, 3),
      historias: {
        confirmada: { ...NADA, leido: SUELTO },
        repetible: { ...NADA, leido: PUESTO, flechas: ['alba'], luz: 'choque' },
        instantanea: { ...NADA, leido: PUESTO },
        serializable: { ...NADA, leido: PUESTO },
      },
    },
    {
      tira: MIRANDO.slice(0, 3),
      historias: {
        confirmada: { ...NADA, leido: SUELTO, libran: ['alba'] },
        repetible: { ...NADA, leido: PUESTO, flechas: ['alba'] },
        instantanea: { ...NADA, leido: PUESTO, escrito: { alba: 'Alba' }, libran: ['alba'] },
        serializable: { ...NADA, leido: PUESTO, libran: ['alba'], flechas: ['bruno'], luz: 'choque' },
      },
    },
    {
      tira: MIRANDO,
      historias: {
        confirmada: { ...NADA, leido: SUELTO, ...QUEDA_BRUNO },
        repetible: { ...NADA, leido: SUELTO, ...QUEDA_BRUNO },
        instantanea: { ...NADA, leido: PUESTO, escrito: { alba: 'Alba' }, ...QUEDA_BRUNO },
        serializable: { ...NADA, leido: PUESTO, flechas: ['bruno'], ...QUEDA_BRUNO },
      },
    },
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
const tintaDe = (quien: Quien): Parameters<typeof letra>[3] => (quien === 'bruno' ? { tinta: 'claro' } : {});
const deRotulo = { letra: 'interfaz' } as const;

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

/** Lo que dicen las flechas entre las dos transacciones, y de quién sale cada una. */
interface Flechas {
  readonly pieza: string;
  readonly dice: 'espera' | 'va antes';
  readonly de: readonly Quien[];
}

/** La de Alba va recta. La de Bruno vuelve por delante, y con las dos se cierra el círculo. */
function flechas(id: string, x: number, { pieza, dice, de: quienes }: Flechas, mas: Mas): readonly Solido[] {
  if (quienes.length === 0) return [];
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
  const recta = { radio: 0.14, arco: 0 };
  return [
    ...(quienes.includes('alba')
      ? flecha(`${id}-ida`, pieza, [x - 2.95, y, EN_MEDIO], [x + 2.75, y, EN_MEDIO], recta, mas)
      : []),
    ...(quienes.includes('bruno')
      ? [
          tubo('baja', de(1, EN_MEDIO + 1.1), vuelta),
          codo('codo-1', vuelta),
          tubo('cruza', vuelta, esquina),
          codo('codo-2', esquina),
          ...flecha(`${id}-vuelta`, pieza, esquina, de(-1, EN_MEDIO + 1.45), recta, mas),
        ]
      : []),
    caja(`${id}-dice`, pieza, [x, SUELO, EN_MEDIO + 1.5], [5.4, 0.12, 1.6], 'papel', {
      ...mas,
      impresos: [letra(dice, 1.35, [0, 0], deRotulo)],
    }),
  ];
}

/* — Los dos programas ——————————————————————————————————————————————————————————— */

function programas({ tira, luz }: Estado): readonly Solido[] {
  const { medio, fondo } = PROGRAMAS;
  const mas: Mas = { aparte: [0, 0, -2], turno: 0.1 };
  const calle = (quien: Quien): number => medio + DE[quien].lado * 1.38;
  const izquierda = -ANCHO / 2 + 0.4;
  const antesDe = (i: number): number =>
    tira.slice(0, i).reduce((va, { hace }) => va + ACCIONES[hace].ancho, 0);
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
    ...tira.map(({ quien, hace }, i) => {
      const { ancho, pieza } = ACCIONES[hace];
      const suya = luz !== undefined && pieza === `programas/${luz}`;
      return caja(
        `paso-${String(i)}`,
        pieza,
        [izquierda + 6 + antesDe(i) + ancho / 2, SUELO, calle(quien)],
        [ancho - 0.2, 0.5, 2.45],
        // Lo que hace el programa, en gris. Lo que le ocurre, en papel.
        pieza === 'programas' ? 'papel' : 'oxido',
        { ...mas, luz: suya ? 1 : 0, impresos: [letra(hace, 1.5, [0, 0], deRotulo)] },
      );
    }),
  ];
}

/* — Las cuatro columnas ————————————————————————————————————————————————————————— */

/** Cada nivel, con su nombre y cómo se ve su historia entera. Las filas se quedan como se leyeron. */
const COLUMNAS: readonly { readonly id: Historia; readonly nombre: string; readonly entera: Momento }[] = [
  { id: 'confirmada', nombre: 'lectura confirmada', entera: { ...NADA, leido: SUELTO, quedan: [] } },
  {
    id: 'repetible',
    nombre: 'lectura repetible',
    entera: { ...NADA, leido: PUESTO, flechas: LOS_DOS, quedan: ['bruno'] },
  },
  {
    id: 'instantanea',
    nombre: 'instantánea',
    entera: { ...NADA, ...CON_FOTOS, comparadas: 'distintas', quedan: [] },
  },
  {
    id: 'serializable',
    nombre: 'serializable',
    entera: { ...NADA, leido: PUESTO, flechas: LOS_DOS, quedan: ['bruno'] },
  },
];

/** Los sitios de los cerrojos, uno de cada persona a los lados de cada fila. */
const alLado = (x: number, de: Quien, fila: Quien): V3 => [x + DE[de].lado * 4.55, SUELO, FILAS[fila]];

function cerrojos(
  id: 'confirmada' | 'repetible',
  x: number,
  leido: Momento['leido'],
  mas: Mas,
): readonly Solido[] {
  const pieza = `${id}/cerrojos`;
  return LOS_DOS.flatMap((de) =>
    LOS_DOS.flatMap((fila, k): readonly Solido[] => {
      const suyo = `${id}-cerrojo-${de}-${fila}`;
      const sitio = alLado(x, de, fila);
      const suelto: V3 = [x + DE[de].lado * (1.55 + 2.2 * k), SUELO, DELANTE];
      const como = leido[de];
      return [
        caja(`${suyo}-sitio`, pieza, sitio, [1.75, 0.07, 1.75], 'plastico', { ...mas, luz: 0 }),
        ...(como === undefined
          ? []
          : candado(
              suyo,
              pieza,
              como === 'puesto' ? sitio : suelto,
              { quien: de, abierto: como === 'suelto' },
              mas,
            )),
      ];
    }),
  );
}

function fotos(x: number, { leido, faltaEnLaFoto }: Momento, mas: Mas): readonly Solido[] {
  const pieza = 'instantanea/fotos';
  return LOS_DOS.filter((de) => leido[de] === 'puesto').flatMap((de) => {
    const centro = x + DE[de].lado * 1.45;
    const salen = LOS_DOS.filter((quien) => de !== 'bruno' || quien !== faltaEnLaFoto);
    return [
      caja(`foto-${de}`, pieza, [centro, SUELO, EN_MEDIO], [2.7, 0.14, 2.3], 'papel', mas),
      ...salen.flatMap((quien) =>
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

/** Lo que ha cambiado cada una, y en medio si es la misma fila. */
function comprobacion(x: number, { escrito, comparadas }: Momento, mas: Mas): readonly Solido[] {
  const pieza = 'instantanea/comprobacion';
  const suyas = LOS_DOS.flatMap((de) => {
    const fila = escrito[de];
    return fila === undefined ? [] : [{ de, fila }];
  });
  if (suyas.length === 0) return [];
  return [
    caja('comprobacion', pieza, [x, SUELO, DELANTE], [10.7, 0.3, 2.1], 'oxido', mas),
    ...suyas.map(({ de, fila }) =>
      caja(
        `escrito-${de}`,
        pieza,
        [x + DE[de].lado * 3.15, SUELO + 0.3, DELANTE],
        [4, 0.25, 1.65],
        DE[de].material,
        { ...mas, impresos: [letra(fila, 1.2, [0, 0], { ...deRotulo, ...tintaDe(de) })] },
      ),
    ),
    ...(comparadas === undefined
      ? []
      : [
          caja('comparadas', pieza, [x, SUELO + 0.3, DELANTE], [1.7, 0.25, 1.65], 'papel', {
            ...mas,
            impresos: [letra('=', 1.8)],
          }),
          // Si son distintas, el signo sale tachado.
          ...(comparadas === 'distintas'
            ? [
                caja('tachado', pieza, [x, SUELO + 0.55, DELANTE], [1.35, 0.1, 0.16], 'cobre', {
                  ...mas,
                  giro: [0, 50, 0],
                }),
              ]
            : []),
        ]),
  ];
}

/** La fila que se añade para que las dos tengan que escribir en ella. */
const cuenta = (x: number, cuantos: number, mas: Mas): Solido =>
  caja('cuenta', 'instantanea/comprobacion', [x + 4.55, SUELO, -1.55], [1.9, 0.5, 2.35], 'oxido', {
    ...mas,
    impresos: [letra(String(cuantos), 1.6)],
  });

/** Cada una ha leído la fila de la otra, y ahí queda dicho. */
const apuntes = (x: number, leido: Momento['leido'], mas: Mas): readonly Solido[] =>
  LOS_DOS.filter((de) => leido[de] === 'puesto').map((de) =>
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
  const { leido, luz, flechas: de } = momento;
  const con = (cual: Momento['luz']): Mas => ({ ...mas, luz: luz === cual ? 1 : 0 });
  switch (id) {
    case 'confirmada':
      return [
        ...cerrojos(id, x, leido, con('leido')),
        ...flechas('turno', x, { pieza: 'confirmada/cerrojos', dice: 'espera', de }, con('choque')),
      ];
    case 'repetible':
      return [
        ...cerrojos(id, x, leido, con('leido')),
        ...flechas('espera', x, { pieza: 'repetible/espera', dice: 'espera', de }, con('choque')),
      ];
    case 'instantanea':
      return [
        ...fotos(x, momento, con('leido')),
        ...comprobacion(x, momento, con('choque')),
        ...(momento.cuenta === undefined ? [] : [cuenta(x, momento.cuenta, con('choque'))]),
      ];
    case 'serializable':
      return [
        ...apuntes(x, leido, con('leido')),
        ...flechas('antes', x, { pieza: 'serializable/flechas', dice: 'va antes', de }, con('choque')),
      ];
  }
}

function final(id: Historia, x: number, { quedan, luz }: Momento, mas: Mas): readonly Solido[] {
  const pieza = `${id}/final`;
  const enSuSitio = (quien: Quien): V3 => [x + (quien === 'alba' ? 3.1 : 4.5), SUELO + 0.5, FINAL];
  const texto =
    quedan?.length === 0
      ? 'no queda nadie'
      : `queda ${LOS_DOS.filter((quien) => quedan?.includes(quien) === true)
          .map((quien) => DE[quien].nombre)
          .join(' y ')}`;
  return [
    caja(`${id}-final`, pieza, [x, SUELO, FINAL], [10.7, 0.5, 2.4], 'papel', {
      ...mas,
      luz: luz === 'final' && quedan?.length === 0 ? 1 : 0,
      impresos: quedan === undefined ? [] : [letra(texto, 1.25, [-1.45, 0], deRotulo)],
    }),
    ...LOS_DOS.map((quien) => hueco(`${id}-final-hueco-${quien}`, pieza, enSuSitio(quien), mas)),
    ...(quedan ?? []).flatMap((quien) =>
      figura(`${id}-final-${quien}`, pieza, enSuSitio(quien), quien, { ...mas, luz: 1 }),
    ),
  ];
}

function columna(
  { id, nombre, entera }: (typeof COLUMNAS)[number],
  i: number,
  { historias }: Estado,
): readonly Solido[] {
  const x = enColumna(i);
  const mas: Mas = { aparte: [(i - 1.5) * 1.8, 0, 1], turno: 0.3 };
  const momento = historias[id] ?? entera;
  return [
    caja(`columna-${id}`, id, [x, 0, NIVELES.medio], [COLUMNA, SUELO, NIVELES.fondo], 'carton', {
      ...mas,
      impresos: [letra(nombre, 1.35, [0, NOMBRE - NIVELES.medio], deRotulo)],
    }),
    ...LOS_DOS.flatMap((quien): readonly Solido[] => {
      const z = FILAS[quien];
      const { inicial, lado, material, nombre: suyo } = DE[quien];
      const sitio: V3 = [x + 2.5, SUELO + 0.5, z];
      const cae = momento.cae === quien;
      return [
        caja(`${id}-fila-${quien}`, id, [x, SUELO, z], [6.9, 0.5, 2.35], 'oxido', {
          ...mas,
          impresos: [letra(suyo, 1.4, [-0.95, 0])],
        }),
        hueco(`${id}-hueco-${quien}`, id, sitio, mas),
        ...(momento.libran.includes(quien) ? [] : figura(`${id}-${quien}`, id, sitio, quien, mas)),
        // A la que se aborta la vuelcan.
        caja(
          `${id}-${inicial}`,
          id,
          [x + lado * 4.15, SUELO + (cae ? 0.55 : 0), EN_MEDIO],
          [2.3, 0.8, 2.3],
          material,
          {
            ...mas,
            ...(cae && { giro: [0, 0, 24] }),
            impresos: [letra(inicial, 1.5, [0, 0], tintaDe(quien))],
          },
        ),
      ];
    }),
    ...mecanismo(id, x, momento, mas),
    ...final(id, x, momento, mas),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...programas(estado),
  ...COLUMNAS.flatMap((una, i) => columna(una, i, estado)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
