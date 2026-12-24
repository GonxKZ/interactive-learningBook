/**
 * Una escalera que baja hacia la derecha, con un escalón para cada espacio de diseño. En los dos últimos los ocho hilos
 * van en columna, y cada uno tiene detrás su ficha, delante su lista y, más abajo, su carrete.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** La luz de cada pieza de la que se habla. */
  readonly luces: Readonly<Record<string, number>>;
}

export const REPOSO: Estado = { luces: {} };
const luciendo = (...piezas: readonly string[]): Estado => ({
  luces: Object.fromEntries(piezas.map((pieza) => [pieza, 1])),
});

export const estadoDelPaso = pasosDe<Estado>({
  'bajar-los-cuatro': [
    luciendo('encontrar/cortes'),
    luciendo('encontrar/quien-toca-que'),
    luciendo('algoritmo/franjas'),
    luciendo('algoritmo/halo'),
    luciendo('apoyo/ocho-iguales'),
    luciendo('apoyo/listas'),
    luciendo('mecanismos/barrera'),
  ],
}) satisfies EstadoDelPaso<Estado>;

const CUERPO = 1.45;
const HILOS = 8;
const ESCALON = { ancho: 10.8, paso: 11, fondo: 14.4, alto: 2.1 } as const;
const UTIL = 10;
const PISOS = [
  { id: 'encontrar', tono: 0.15 },
  { id: 'algoritmo', tono: 0 },
  { id: 'apoyo', tono: -0.15 },
  { id: 'mecanismos', tono: -0.3 },
] as const;

const xDe = (piso: number): number => (piso - 1.5) * ESCALON.paso;
const altoDe = (piso: number): number => 0.6 + (PISOS.length - 1 - piso) * ESCALON.alto;
/** La columna de cada hilo dentro de su escalón. */
const columna = (piso: number, hilo: number): number => xDe(piso) + ((hilo - (HILOS - 1) / 2) * UTIL) / HILOS;
const luzDe = ({ luces }: Estado, pieza: string): number => luces[pieza] ?? 0;
const deInterfaz = (texto: string, en: Impreso['en'] = [0, 0]): Impreso =>
  letra(texto, CUERPO, en, { letra: 'interfaz' });

const EN_EL_AIRE = { aparte: [0, 1.4, 0], turno: 0.4 } as const;
const MAS_ARRIBA = { aparte: [0, 2.4, 0], turno: 0.6 } as const;

const escalera = (estado: Estado): readonly Solido[] =>
  PISOS.flatMap(({ id, tono }, piso) => {
    const [x, alto] = [xDe(piso), altoDe(piso)];
    return [
      caja(`escalon-${id}`, id, [x, 0, 0], [ESCALON.ancho, alto, ESCALON.fondo], 'carton', { tono }),
      caja(`nombre-${id}`, id, [x, alto, 6.1], [UTIL, 0.25, 1.8], 'papel', {
        luz: luzDe(estado, id),
        impresos: [deInterfaz(id)],
      }),
    ];
  });

/** Las tres maneras de cortar, cada una con su nombre: tres fotos enteras, tres fases seguidas o una foto en franjas. */
function cortes(estado: Estado): readonly Solido[] {
  const [x, y] = [xDe(0), altoDe(0)];
  const luz = luzDe(estado, 'encontrar/cortes');
  const pieza = 'encontrar/cortes';
  const filas = [-6.4, -4.85, -3.3] as const;
  const dibujo = x + 2.5;
  const comun = { ...EN_EL_AIRE, luz: 0 } as const;
  return [
    ...(['fotos', 'fases', 'franjas'] as const).map((nombre, i) =>
      caja(`corte-${nombre}`, pieza, [x - 2.4, y, filas[i] ?? 0], [5.2, 0.3, 1.42], 'papel', {
        ...EN_EL_AIRE,
        // De los tres se sigue el último.
        luz: nombre === 'franjas' ? luz : luz * 0.25,
        impresos: [deInterfaz(nombre)],
      }),
    ),
    ...[-1, 0, 1].map((i) =>
      caja(`una-foto-${String(i)}`, pieza, [dibujo + i * 1.6, y, filas[0]], [1.4, 0.5, 1.4], 'resina', {
        ...comun,
        tono: 0.1 + i * 0.1,
      }),
    ),
    ...[-1, 0, 1].flatMap((i) => [
      caja(`una-fase-${String(i)}`, pieza, [dibujo + i * 1.6, y, filas[1]], [1, 0.8, 1.4], 'aluminio', comun),
      ...(i < 1
        ? [
            caja(
              `paso-de-fase-${String(i)}`,
              pieza,
              [dibujo + (i + 0.5) * 1.6, y, filas[1]],
              [0.6, 0.3, 0.4],
              'cobre',
              comun,
            ),
          ]
        : []),
    ]),
    ...[0, 1, 2, 3].map((i) =>
      caja(
        `una-franja-${String(i)}`,
        pieza,
        [dibujo, y, filas[2] + (i - 1.5) * 0.4],
        [4.6, 0.5, 0.32],
        'resina',
        {
          ...comun,
          luz,
          tono: i % 2 === 0 ? 0 : 0.3,
        },
      ),
    ),
  ];
}

/** Quién lee y quién escribe cada dato. Lo que no pide nada va en gris, y lo que obliga a esperar o a juntar, en color. */
const QUIEN_TOCA = [
  ['foto', 'LLL'],
  ['bordes', 'EL'],
  ['brillo', 'EEE'],
  ['lista', 'EEE'],
] as const;

function quienTocaQue(estado: Estado): readonly Solido[] {
  const [x, y] = [xDe(0), altoDe(0)];
  const pieza = 'encontrar/quien-toca-que';
  const luz = luzDe(estado, pieza);
  const filas = QUIEN_TOCA.flatMap(([dato, quienes], i) => {
    const z = -0.85 + i * 1.55;
    const pideAlgo = quienes.includes('E');
    return [
      caja(`dato-${dato}`, pieza, [x - 2.5, y, z], [5, 0.3, 1.42], 'papel', {
        ...EN_EL_AIRE,
        luz: pideAlgo ? luz : 0,
        impresos: [deInterfaz(dato)],
      }),
      ...Array.from(quienes, (que, hilo) =>
        caja(
          `${dato}-${String(hilo)}`,
          pieza,
          [x + 1.1 + hilo * 1.65, y, z],
          [1.45, 0.6, 1.42],
          que === 'E' ? 'cobre' : 'papel',
          {
            ...EN_EL_AIRE,
            tono: que === 'E' ? 0.3 : -0.1,
            luz: pideAlgo ? luz * 0.5 : 0,
            impresos: [letra(que, CUERPO)],
          },
        ),
      ),
    ];
  });
  return [
    caja('fondo-de-la-cuenta', pieza, [x, y, 1.5], [UTIL + 0.4, 0.12, 6.4], 'oxido', { tono: -0.7 }),
    ...filas,
  ];
}

/** Dónde se pinta cada estrella de una franja, en partes de su ancho. Las posiciones no son de ninguna foto de verdad. */
const ESTRELLAS: readonly (readonly number[])[] = [
  [0.12, 0.47, 0.81],
  [0.3, 0.66],
  [0.08, 0.38, 0.59, 0.93],
  [0.22, 0.74],
  [0.05, 0.44, 0.87],
  [0.33, 0.55, 0.7],
  [0.17, 0.91],
  [0.27, 0.49, 0.78],
];

const cielo = (hilo: number): { readonly material: Material; readonly tono: number } => ({
  material: 'resina',
  tono: hilo % 2 === 0 ? 0 : 0.35,
});

const estrellasDe = (
  id: string,
  pieza: string,
  hilo: number,
  [x, y, z]: V3,
  ancho: number,
  grande: number,
  mas: object,
): readonly Solido[] =>
  (ESTRELLAS[hilo] ?? []).map((parte, i): Solido => ({
    id: `${id}-estrella-${String(i)}`,
    pieza,
    forma: 'esfera',
    en: [x + (parte - 0.5) * ancho, y - grande * 0.3, z + ((i % 3) - 1) * grande * 0.5],
    mide: [grande, grande, grande],
    material: 'papel',
    ...mas,
  }));

/** La foto entera, cortada en ocho, y debajo una franja con las dos filas que le prestan. */
function franjas(estado: Estado): readonly Solido[] {
  const [x, y] = [xDe(1), altoDe(1)];
  const luz = luzDe(estado, 'algoritmo/franjas');
  const luzDelHalo = luzDe(estado, 'algoritmo/halo');
  const fondo = 0.78;
  const deLaFoto = (hilo: number): number => -6.55 + hilo * 0.86;
  const LA_DEL_HALO = 3;
  const ampliada = 2.6;
  return [
    ...Array.from({ length: HILOS }, (_, hilo) => {
      const z = deLaFoto(hilo);
      const id = `franja-${String(hilo)}`;
      return [
        caja(id, 'algoritmo/franjas', [x, y, z], [UTIL, 0.5, fondo], cielo(hilo).material, {
          ...EN_EL_AIRE,
          tono: cielo(hilo).tono,
          luz: luz * (hilo % 2 === 0 ? 1 : 0.7),
        }),
        ...estrellasDe(id, 'algoritmo/franjas', hilo, [x, y + 0.5, z], UTIL - 0.6, 0.26, EN_EL_AIRE),
      ];
    }).flat(),
    caja('la-franja', 'algoritmo/halo', [x, y, ampliada], [UTIL, 0.5, 1.5], 'resina', {
      ...EN_EL_AIRE,
      tono: cielo(LA_DEL_HALO).tono,
      luz: luzDelHalo * 0.3,
    }),
    ...estrellasDe(
      'la-franja',
      'algoritmo/halo',
      LA_DEL_HALO,
      [x, y + 0.5, ampliada],
      UTIL - 0.6,
      0.4,
      EN_EL_AIRE,
    ),
    ...(
      [
        ['encima', -1, LA_DEL_HALO - 1],
        ['debajo', 1, LA_DEL_HALO + 1],
      ] as const
    ).map(([cual, lado, deQuien]) =>
      caja(`fila-de-${cual}`, 'algoritmo/halo', [x, y, ampliada + lado * 1.65], [UTIL, 0.35, 1.6], 'oro', {
        ...EN_EL_AIRE,
        tono: 0.25,
        luz: luzDelHalo,
        impresos: [deInterfaz(`fila de la ${String(deQuien)}`)],
      }),
    ),
  ];
}

/** Ocho fichas iguales, que solo se distinguen en el número, y delante lo que ha apuntado cada uno. */
const APUNTADAS = ESTRELLAS.map((suyas) => suyas.length);

function apoyo(estado: Estado): readonly Solido[] {
  const y = altoDe(2);
  const [luzDeLasFichas, luzDeLasListas] = [
    luzDe(estado, 'apoyo/ocho-iguales'),
    luzDe(estado, 'apoyo/listas'),
  ];
  const ancho = UTIL / HILOS - 0.12;
  return [
    caja('fondo-de-las-listas', 'apoyo/listas', [xDe(2), y, 2.2], [UTIL, 0.1, 5.2], 'papel', { tono: -0.2 }),
    ...Array.from({ length: HILOS }, (_, hilo) => {
      const x = columna(2, hilo);
      return [
        caja(`ficha-${String(hilo)}`, 'apoyo/ocho-iguales', [x, y, -3.8], [ancho, 0.3, 6.4], 'papel', {
          ...EN_EL_AIRE,
          luz: luzDeLasFichas,
          impresos: [letra(String(hilo), CUERPO, [0, -2.2])],
        }),
        // El mismo código en las ocho.
        ...[0.8, 0.55, 0.7, 0.4].map((parte, renglon) =>
          caja(
            `codigo-${String(hilo)}-${String(renglon)}`,
            'apoyo/ocho-iguales',
            [x - (ancho * (0.85 - parte)) / 2, y + 0.3, -4.3 + renglon * 0.85],
            [ancho * parte, 0.12, 0.3],
            'resina',
            EN_EL_AIRE,
          ),
        ),
        ...Array.from({ length: APUNTADAS[hilo] ?? 0 }, (__, i) =>
          caja(
            `apuntada-${String(hilo)}-${String(i)}`,
            'apoyo/listas',
            [x, y + 0.1, 0.4 + i * 1.15],
            [ancho, 0.5, 1],
            'cobre',
            {
              ...MAS_ARRIBA,
              tono: 0.3,
              luz: luzDeLasListas,
            },
          ),
        ),
      ];
    }).flat(),
  ];
}

/** Ocho carretes. El hilo de cada uno baja hasta la valla y se queda ahí parado. */
function mecanismos(estado: Estado): readonly Solido[] {
  const [x, y] = [xDe(3), altoDe(3)];
  const [luzDeLosHilos, luzDeLaBarrera] = [
    luzDe(estado, 'mecanismos/jthread'),
    luzDe(estado, 'mecanismos/barrera'),
  ];
  const valla = 2.3;
  return [
    caja('nombre-de-jthread', 'mecanismos/jthread', [x, y, -6.1], [UTIL, 1.3, 1.8], 'papel', {
      ...EN_EL_AIRE,
      luz: luzDeLosHilos,
      impresos: [letra('std::jthread', CUERPO)],
    }),
    ...Array.from({ length: HILOS }, (_, hilo) => {
      const enX = columna(3, hilo);
      const comun = { pieza: 'mecanismos/jthread', ...EN_EL_AIRE } as const;
      return [
        {
          ...comun,
          id: `carrete-${String(hilo)}`,
          forma: 'cilindro',
          en: [enX, y, -4],
          mide: [0.7, 1.1, 0.7],
          material: 'cobre',
          tono: 0.3,
          luz: luzDeLosHilos,
        } as const,
        {
          ...comun,
          id: `tapa-${String(hilo)}`,
          forma: 'cilindro',
          en: [enX, y + 1.1, -4],
          mide: [1.05, 0.2, 1.05],
          material: 'papel',
        } as const,
        {
          ...comun,
          id: `hilo-${String(hilo)}`,
          forma: 'hilo',
          en: [enX, y + 0.6, -3.6],
          hasta: [enX, y + 0.6, valla - 0.4],
          radio: 0.12,
          arco: 0,
          material: 'cobre',
          luz: Math.max(luzDeLosHilos, luzDeLaBarrera * 0.6),
        } as const,
      ];
    }).flat(),
    caja('valla', 'mecanismos/barrera', [x, y, valla], [UTIL, 1.6, 0.5], 'oro', {
      ...MAS_ARRIBA,
      tono: 0.25,
      luz: luzDeLaBarrera,
    }),
    caja('nombre-de-barrier', 'mecanismos/barrera', [x, y, valla + 1.5], [UTIL, 0.35, 1.8], 'papel', {
      ...MAS_ARRIBA,
      luz: luzDeLaBarrera,
      impresos: [letra('std::barrier', CUERPO)],
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...escalera(estado),
  ...cortes(estado),
  ...quienTocaQue(estado),
  ...franjas(estado),
  ...apoyo(estado),
  ...mecanismos(estado),
];

const MIRAR = { grados: -8, altura: 50 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
