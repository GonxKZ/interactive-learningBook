/**
 * Todo está a la misma escala y el tiempo va de izquierda a derecha. Al fondo, seis monitores de 35 de ancho. Cada uno
 * deja delante una tira de cinta igual de larga que él. En cuanto hay 60 de cinta se corta, y con ese trozo se paga una
 * losa del pasillo, que mide 60: es un tic. Lo que sobra espera al lado de la regla.
 *
 * Para dibujar se copia ese sobrante y se pone delante, desde el estado previo. Donde acaba está la bola. Como el
 * sobrante empezaba en el último tic y ahora empieza en el anterior, la bola sale siempre 60 a la izquierda del borde de
 * su monitor.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { escritor } from '#dominio/texto/numeros.ts';

/** En 1/2100 de segundo: lo que dura una imagen, y lo que dura un tic. */
export const IMAGEN = 35;
export const TIC = 60;
/** Lo que avanza la bola en un tic. */
export const AVANCE = 10;
const TODO = 6 * IMAGEN;

interface Cuenta {
  readonly imagen: number;
  readonly habia: number;
  readonly queda: number;
  /** El último tic dado, y si se ha dado en esta imagen. */
  readonly tic: number;
  readonly estrena: boolean;
  /** Dónde se dibuja la bola: entre los dos últimos estados. */
  readonly bola: number;
}

export const CUENTAS = Array.from({ length: 6 }).reduce<readonly Cuenta[]>((hechas, _, i) => {
  const habia = hechas.at(-1)?.queda ?? 0;
  const hay = habia + IMAGEN;
  const estrena = hay >= TIC;
  const tic = (hechas.at(-1)?.tic ?? 0) + (estrena ? 1 : 0);
  const queda = estrena ? hay - TIC : hay;
  const bola = tic === 0 ? 0 : (tic - 1 + queda / TIC) * AVANCE;
  return [...hechas, { imagen: i + 1, habia, queda, tic, estrena, bola }];
}, []);

type Fase = 'llega' | 'cuenta' | 'previo' | 'nuevo' | 'se-ve';
export interface Estado {
  /** La imagen que se cuenta, y por dónde se va. Sin ella, está todo hecho. */
  readonly imagen: number | null;
  readonly fase: Fase;
}
export const REPOSO: Estado = { imagen: null, fase: 'se-ve' };

export const estadoDelPaso = pasosDe<Estado>({
  'imagen-sin-tic': [
    { imagen: 2, fase: 'se-ve' },
    { imagen: 3, fase: 'llega' },
    { imagen: 3, fase: 'cuenta' },
    { imagen: 3, fase: 'nuevo' },
    { imagen: 3, fase: 'se-ve' },
  ],
  'imagen-con-tic': [
    { imagen: 4, fase: 'llega' },
    { imagen: 4, fase: 'cuenta' },
    { imagen: 4, fase: 'previo' },
    { imagen: 4, fase: 'nuevo' },
    { imagen: 4, fase: 'se-ve' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const FASES = ['llega', 'cuenta', 'previo', 'nuevo', 'se-ve'] as const satisfies readonly Fase[];
const vaPor = ({ fase }: Estado, cual: Fase): boolean => FASES.indexOf(fase) >= FASES.indexOf(cual);
/** Si una imagen ya ha llegado a esa fase. */
const hecha = (estado: Estado, imagen: number, fase: Fase): boolean =>
  estado.imagen === null
    ? imagen <= CUENTAS.length
    : imagen < estado.imagen || (imagen === estado.imagen && vaPor(estado, fase));
/** En qué imagen se da cada tic. El 0 es el mundo como empezó. */
const enLaQueSeDa = (tic: number): number =>
  tic === 0 ? 0 : (CUENTAS.find((una) => una.tic === tic && una.estrena)?.imagen ?? CUENTAS.length + 1);
const TICS = [0, 1, 2, 3] as const;

/** Centímetros por cada 1/2100 de segundo. */
const E = 0.25;
const enElTiempo = (cuando: number): number => (cuando - TODO / 2) * E;
const SUELO = 0.4;
/** A qué distancia de quien mira va cada cosa. */
const Z = {
  monitores: -8.9,
  imagenes: -5.2,
  cinta: -2.7,
  tics: -0.6,
  banderas: 1.6,
  losas: 5.3,
  seVe: [9.1, 11.4],
  donde: 13.7,
} as const;
const [IZQUIERDA, DERECHA] = [enElTiempo(0) - 3.9, enElTiempo(TODO) + 0.7];

const PAPEL = { material: 'papel', tono: 0.1 } as const;
const CUERPO = 1.65;
/** Un tablero de lado a lado. Lo que lleva impreso se da en su sitio de la mesa. */
function tablero(
  id: string,
  pieza: string | null,
  [desde, hasta]: readonly [number, number],
  letras: readonly (readonly [texto: string, x: number, z: number])[] = [],
): Solido {
  const [x, z] = [(IZQUIERDA + DERECHA) / 2, (desde + hasta) / 2];
  return caja(id, pieza, [x, 0, z], [DERECHA - IZQUIERDA, SUELO, hasta - desde], PAPEL.material, {
    tono: PAPEL.tono,
    impresos: letras.map(([texto, suX, suZ]): Impreso => letra(texto, CUERPO, [suX - x, suZ - z])),
  });
}
const raya = (id: string, pieza: string | null, en: V3, fondo = 1.9): Solido =>
  caja(id, pieza, en, [0.14, 0.03, fondo], 'papel', { tono: -0.35 });

/** Un papelito con un número o una palabra. */
const letrero = (id: string, pieza: string, en: V3, texto: string, mas: Mas = {}): Solido =>
  caja(id, pieza, en, [(texto.length * 0.6 + 0.3) * CUERPO, 0.04, 1.15 * CUERPO], PAPEL.material, {
    tono: 0.4,
    impresos: [letra(texto, CUERPO)],
    ...mas,
  });
/** Una bola, dada por su centro. */
const bola = (id: string, pieza: string, [x, y, z]: V3, mide: number, mas: Mas = {}): Solido => ({
  id,
  pieza,
  forma: 'esfera',
  en: [x, y - mide / 2, z],
  mide: [mide, mide, mide],
  material: 'cobre',
  ...mas,
});

/** Encendida, la bola que se acaba de dibujar: la del pasillo y la de su pantalla. */
const LUZ = { ahora: 1, todas: 0.6, antes: 0.15 } as const;

const MONITOR = { ancho: 8.3, alto: 6.7, fondo: 1.7, barbilla: 1.75, inclina: 20 } as const;
const CRISTAL = { ancho: 7.3, alto: 4.4 } as const;
const [SENO, COSENO] = [
  Math.sin((MONITOR.inclina * Math.PI) / 180),
  Math.cos((MONITOR.inclina * Math.PI) / 180),
];

/** Un punto de la cara de un monitor: hacia la derecha, hacia arriba y hacia fuera. */
const enSuCara = (imagen: number, derecha: number, arriba: number, fuera: number): V3 => [
  enElTiempo((imagen - 0.5) * IMAGEN) + derecha,
  SUELO + 0.8 + arriba * COSENO + fuera * SENO,
  Z.monitores - arriba * SENO + fuera * COSENO,
];
const EN_EL_CRISTAL = MONITOR.barbilla + CRISTAL.alto / 2;
/** Dónde sale la bola en la pantalla: el ancho del cristal es el pasillo entero. */
const enSuPantalla = ({ imagen, bola: donde }: Cuenta): V3 =>
  enSuCara(imagen, (donde / (3 * AVANCE) - 0.5) * (CRISTAL.ancho - 2), EN_EL_CRISTAL + 0.1, 0.5);

/** Un tubo de los de entonces, echado un poco hacia atrás. La bola sale donde el juego la ha dibujado. */
function monitor(estado: Estado, cuenta: Cuenta): readonly Solido[] {
  const { imagen } = cuenta;
  const pieza = `imagen-${String(imagen)}`;
  const vista = hecha(estado, imagen, 'se-ve');
  const mas = { aparte: [0, 3.4, -1.5], turno: 0 } as const;
  const en = (derecha: number, arriba: number, fuera: number): V3 => enSuCara(imagen, derecha, arriba, fuera);
  const echado = { ...mas, giro: [-MONITOR.inclina, 0, 0] } as const;
  const deCara = { ...mas, giro: [90 - MONITOR.inclina, 0, 0] } as const;
  const [x, , z] = en(0, 0, -MONITOR.fondo / 2);
  return [
    caja(`${pieza}/pie`, pieza, [x, SUELO, z - 0.6], [4.2, 0.9, 3.6], 'ceramica', { ...mas, tono: -0.3 }),
    caja(
      pieza,
      pieza,
      en(0, 0, -MONITOR.fondo / 2),
      [MONITOR.ancho, MONITOR.alto, MONITOR.fondo],
      'ceramica',
      echado,
    ),
    caja(`${pieza}/tubo`, pieza, en(0, 1.3, -MONITOR.fondo - 1.3), [6.4, 4.8, 2.6], 'ceramica', {
      ...echado,
      tono: -0.25,
    }),
    caja(
      `${pieza}/cristal`,
      pieza,
      en(0, EN_EL_CRISTAL, 0),
      [CRISTAL.ancho, 0.1, CRISTAL.alto],
      'resina',
      deCara,
    ),
    caja(`${pieza}/numero`, pieza, en(-2.6, MONITOR.barbilla / 2, 0), [1.9, 0.1, 1.45], 'papel', {
      ...deCara,
      impresos: [letra(String(imagen), 1.5)],
    }),
    ...(vista
      ? [
          caja(
            `${pieza}/suelo`,
            pieza,
            en(0, MONITOR.barbilla + 0.7, 0.1),
            [CRISTAL.ancho - 0.3, 0.05, 1.1],
            'tungsteno',
            deCara,
          ),
          bola(`${pieza}/bola`, pieza, enSuPantalla(cuenta), 1, {
            ...mas,
            luz: LUZ[estado.imagen === imagen ? 'ahora' : estado.imagen === null ? 'todas' : 'antes'],
          }),
        ]
      : []),
  ];
}

const pantallas = (estado: Estado): readonly Solido[] => [
  tablero('mesa-de-los-monitores', 'pantalla', [-13.6, -6.7]),
  ...CUENTAS.flatMap((una) => monitor(estado, una)),
];

const CINTA = { alto: 0.45, fondo: 2 } as const;
/** Una tira de cinta, puesta de un momento a otro. */
const tira = (
  id: string,
  pieza: string,
  [desde, hasta]: readonly [number, number],
  [y, z]: readonly [number, number],
  {
    alto = CINTA.alto,
    fondo = CINTA.fondo,
    ...mas
  }: Mas & { readonly alto?: number; readonly fondo?: number } = {},
): Solido =>
  caja(
    id,
    pieza,
    [(enElTiempo(desde) + enElTiempo(hasta)) / 2, y, z],
    [(hasta - desde) * E - 0.08, alto, fondo],
    'oro',
    mas,
  );

/** Las seis tiras, cortadas por donde acaba cada tic. */
const TROZOS = CUENTAS.flatMap(({ imagen }) => {
  const [desde, hasta] = [(imagen - 1) * IMAGEN, imagen * IMAGEN];
  const corte = Math.floor(hasta / TIC) * TIC;
  const partes =
    corte > desde
      ? ([
          [desde, corte],
          [corte, hasta],
        ] as const)
      : ([[desde, hasta]] as const);
  return partes.map((tramo) => ({ imagen, tramo, tic: Math.floor(tramo[0] / TIC) + 1 }));
});

/** Un momento, escrito a la izquierda de su raya. */
const marca = (cuando: number, z: number): readonly [string, number, number] => [
  String(cuando),
  enElTiempo(cuando) - 0.4 - String(cuando).length * 0.3 * CUERPO,
  z,
];

function acumulador(estado: Estado): readonly Solido[] {
  const ahora = CUENTAS[(estado.imagen ?? CUENTAS.length) - 1];
  if (ahora === undefined) return [];
  const { imagen, habia, queda, tic: dados, estrena } = ahora;
  const [antes, fin] = [(imagen - 1) * IMAGEN, imagen * IMAGEN];
  const llega = estado.fase === 'llega';
  const pagando = estrena && (estado.fase === 'cuenta' || estado.fase === 'previo');
  // Más estrecho que los demás: la tira más corta mide 10, y tiene que asomar por los lados.
  const cartel = (id: string, pieza: string, medio: number, z: number, cuanto: number): Solido => {
    const [texto, en] = [String(cuanto), [enElTiempo(medio), SUELO + CINTA.alto, z] as const];
    return caja(id, pieza, en, [(texto.length * 0.6 + 0.05) * CUERPO, 0.04, 0.95 * CUERPO], PAPEL.material, {
      tono: 0.4,
      impresos: [letra(texto, CUERPO)],
    });
  };
  // Mientras llega, la tira todavía es de su imagen, y cuando ha pagado un tic, del tic.
  const trae = `imagen-${String(imagen)}`;
  const deQuien = ({ imagen: una, tic }: (typeof TROZOS)[number]): string => {
    if (hecha(estado, enLaQueSeDa(tic), 'nuevo')) return `tic-${String(tic)}`;
    return llega && una === imagen ? trae : 'acumulador';
  };
  return [
    // La regla no es de nadie: si fuera del acumulador, al hablar de él habría que encuadrarla entera.
    tablero(
      'regla',
      null,
      [-6.4, 0.4],
      [
        ...CUENTAS.map((una) => marca(una.imagen * IMAGEN, Z.imagenes)),
        ...TICS.slice(1).map((uno) => marca(uno * TIC, Z.tics)),
      ],
    ),
    ...CUENTAS.map((una) =>
      raya(`acaba-la-imagen-${String(una.imagen)}`, null, [
        enElTiempo(una.imagen * IMAGEN),
        SUELO,
        Z.imagenes,
      ]),
    ),
    ...TICS.slice(1).map((uno) =>
      raya(`toca-el-tic-${String(uno)}`, null, [enElTiempo(uno * TIC), SUELO, Z.tics]),
    ),
    ...TROZOS.filter((uno) => hecha(estado, uno.imagen, 'llega')).map((uno) =>
      tira(`trozo-${String(uno.tramo[0])}`, deQuien(uno), uno.tramo, [
        SUELO + 0.01,
        hecha(estado, enLaQueSeDa(uno.tic), 'cuenta') ? Z.losas : Z.cinta,
      ]),
    ),
    ...(llega
      ? [
          ...(habia > 0 ? [cartel('cuanto-hay', 'acumulador', antes - habia / 2, Z.cinta, habia)] : []),
          cartel('cuanto-trae', trae, antes + IMAGEN / 2, Z.cinta, IMAGEN),
          ...flecha(
            'trae',
            trae,
            [enElTiempo(antes + IMAGEN / 2), SUELO + 0.6, Z.monitores + 1.2],
            [enElTiempo(antes + IMAGEN / 2), SUELO + CINTA.alto, Z.cinta - 0.9],
            { arco: 0.8, radio: 0.13 },
          ),
        ]
      : [cartel('cuanto-hay', 'acumulador', fin - queda / 2, Z.cinta, queda)]),
    ...(pagando ? [cartel('cuanto-cuesta', 'acumulador', (dados - 0.5) * TIC, Z.losas, TIC)] : []),
  ];
}

const LOSA = { alto: 0.75, fondo: 4 } as const;
/** Las losas salen de su hueco, y queda a la vista la cinta que han costado. Lo de delante les hace sitio. */
const SE_ADELANTA = { aparte: [0, 0, 5.6], turno: 0.4 } as const;
function mundo(estado: Estado): readonly Solido[] {
  const dados = TICS.filter((tic) => tic === 0 || hecha(estado, enLaQueSeDa(tic), 'nuevo'));
  const ultimo = Math.max(...dados);
  const cuenta = CUENTAS.find(({ imagen }) => imagen === estado.imagen);
  // Al dar un tic, el que era el último pasa primero a ser el previo.
  const guardando = estado.fase === 'previo' && cuenta?.estrena === true;
  const previo = guardando ? ultimo : Math.max(0, ultimo - 1);
  const seMezclan = estado.fase === 'nuevo' || estado.fase === 'se-ve';
  const bandera = (id: string, texto: string, tic: number, corre: number): Solido =>
    letrero(id, 'mundo', [enElTiempo(tic * TIC) + corre, SUELO + 0.02, Z.banderas], texto, {
      ...SE_ADELANTA,
      aparte: [0, 0, 5.72],
    });
  return [
    tablero('pasillo', 'mundo', [0.6, 7.6]),
    ...TICS.slice(1).map((tic) =>
      caja(
        `hueco-${String(tic)}`,
        'mundo',
        [enElTiempo((tic - 0.5) * TIC), SUELO, Z.losas],
        [TIC * E - 0.3, 0.02, LOSA.fondo],
        'papel',
        { tono: -0.25 },
      ),
    ),
    ...dados.flatMap((tic): readonly Solido[] => {
      const pieza = `tic-${String(tic)}`;
      const fin = enElTiempo(tic * TIC);
      const ancho = tic === 0 ? 3.4 : TIC * E - 0.12;
      const enLaLosa = (id: string, x: number, texto: string): Solido =>
        letrero(`${pieza}/${id}`, pieza, [x, SUELO + LOSA.alto, Z.losas], texto, SE_ADELANTA);
      return [
        caja(
          pieza,
          pieza,
          [fin - ancho / 2, SUELO + CINTA.alto + 0.05, Z.losas],
          [ancho, LOSA.alto - CINTA.alto - 0.05, LOSA.fondo],
          'laca',
          SE_ADELANTA,
        ),
        ...(tic === 0 ? [] : [enLaLosa('nombre', fin - ancho + 4.5, `tic ${String(tic)}`)]),
        enLaLosa('donde', fin - 2.3, String(tic * AVANCE)),
        bola(`${pieza}/bola`, pieza, [fin, SUELO + LOSA.alto + 0.85, Z.losas], 1.7, {
          ...SE_ADELANTA,
          luz: seMezclan && estado.imagen !== null && (tic === previo || tic === ultimo) ? 0.5 : 0,
        }),
      ];
    }),
    bandera('previo', 'previo', previo, ultimo === previo ? -3.3 : 0),
    bandera('ultimo', 'último', ultimo, ultimo === previo ? 3.3 : 0),
  ];
}

const decimal = escritor({ maximumFractionDigits: 2 });
/** El sobrante de cada imagen, copiado y puesto desde el estado previo, con la bola en la punta. */
function loQueSeVe(estado: Estado): readonly Solido[] {
  const vistas = CUENTAS.filter(({ tic, imagen }) => tic > 0 && hecha(estado, imagen, 'se-ve'));
  const suyos = [
    tablero(
      'lo-que-se-ve',
      'lo-que-se-ve',
      [8, 14.8],
      vistas.map(({ queda, tic, bola: donde }) => [
        decimal(donde),
        enElTiempo((tic - 1) * TIC + queda),
        Z.donde,
      ]),
    ),
    ...TICS.map((tic) =>
      raya(
        `desde-el-tic-${String(tic)}`,
        'lo-que-se-ve',
        [enElTiempo(tic * TIC), SUELO, (Z.seVe[0] + Z.seVe[1]) / 2],
        4.4,
      ),
    ),
    ...CUENTAS.filter(({ tic }) => tic > 0).flatMap((una, i): readonly Solido[] => {
      const { imagen, tic, queda } = una;
      if (!hecha(estado, imagen, 'cuenta')) return [];
      const id = String(imagen);
      const vista = hecha(estado, imagen, 'se-ve');
      const z = Z.seVe[i % 2 === 0 ? 0 : 1];
      const desde = (vista ? tic - 1 : tic) * TIC;
      // Hasta que se dibuja va escondida dentro del sobrante, un poco más estrecha para que no se vea.
      const copia = tira(
        `copia-${id}`,
        'lo-que-se-ve',
        [desde, desde + queda],
        [SUELO + 0.02, vista ? z : Z.cinta],
        vista ? { fondo: 1.3 } : { alto: CINTA.alto - 0.1, fondo: CINTA.fondo - 0.2 },
      );
      if (!vista) return estado.imagen === imagen ? [copia] : [];
      const fin = enElTiempo(desde + queda);
      return [
        copia,
        bola(`bola-${id}`, 'lo-que-se-ve', [fin, SUELO + 0.9, z], 1.7, {
          luz: LUZ[estado.imagen === imagen ? 'ahora' : estado.imagen === null ? 'todas' : 'antes'],
        }),
        raya(`donde-${id}`, 'lo-que-se-ve', [fin, SUELO, Z.donde - 1.15], 0.6),
      ];
    }),
  ];
  return suyos.map((uno) => ({ ...uno, aparte: [0, 0, 5.8], turno: 0 }));
}

const todo = (estado: Estado): readonly Solido[] => [
  ...pantallas(estado),
  ...acumulador(estado),
  ...mundo(estado),
  ...loQueSeVe(estado),
];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose } = conCamara(todo(REPOSO), { grados: 0, altura: 48 });

export const montaje = (estado: Estado): Montaje => ({ metros: 0.01, pose, solidos: todo(estado) });
