/**
 * Todo contado y a la misma escala: un taco de cobre multiplica y suma un número de 32 bits en cada ciclo, y una ficha
 * dorada es alguien a quien darle instrucciones, un hilo de la CPU o un warp. Detrás están los SM, con 4608 tacos entre
 * todos. Delante, la CPU entera y uno de los SM, fuera de su sitio: los dos tienen los mismos tacos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Lo que se cuenta, o lo que hace algo ahora. */
  readonly luces: readonly string[];
  /** Lo que pone en el cartel de cada una: un número y qué son. */
  readonly cpu: readonly [cuantos: string, que: string];
  readonly gpu: readonly [cuantos: string, que: string];
  /** Si el sistema ya le ha buscado sitio al hilo. */
  readonly puesto: boolean;
  /** Los 32 hilos de CUDA, en la rejilla que se pidió o en su warp. */
  readonly rejilla: boolean;
  /** El planificador de una partición ha elegido un warp. */
  readonly elige: boolean;
}

const NUCLEOS: Pick<Estado, 'cpu' | 'gpu'> = { cpu: ['8', 'núcleos'], gpu: ['4608', 'núcleos CUDA'] };
const HILOS: Pick<Estado, 'cpu' | 'gpu'> = { cpu: ['16', 'hilos'], gpu: ['1728', 'warps'] };
export const REPOSO: Estado = { ...NUCLEOS, luces: [], puesto: false, rejilla: false, elige: false };

/** Las unidades del SM que está fuera, todas a la vez. */
const EN_UN_SM = 'nucleo-cuda/en-un-sm';

export const estadoDelPaso = pasosDe<Estado>({
  'contar-lo-mismo': [
    { ...REPOSO, luces: ['nucleo-cuda'] },
    {
      ...REPOSO,
      cpu: ['128', 'cuentas'],
      gpu: ['4608', 'cuentas'],
      luces: ['carril-cpu'],
    },
    {
      ...REPOSO,
      cpu: ['128', 'cuentas'],
      gpu: ['128', 'en un SM'],
      luces: ['carril-cpu', EN_UN_SM],
    },
    { ...REPOSO, luces: ['nucleo-cpu'] },
    { ...REPOSO, gpu: ['36', 'SM'], luces: ['sm'] },
  ],
  'del-hilo-a-la-unidad': [
    { ...REPOSO, ...HILOS, luces: ['hilo-so'] },
    { ...REPOSO, ...HILOS, puesto: true, luces: ['hilo-cpu'] },
    { ...REPOSO, ...HILOS, puesto: true, rejilla: true, luces: ['hilo-cuda'] },
    { ...REPOSO, ...HILOS, puesto: true, luces: ['warp'] },
    { ...REPOSO, ...HILOS, puesto: true, elige: true, luces: ['particion'] },
    { ...REPOSO, ...HILOS, puesto: true, elige: true, luces: ['nucleo-cuda'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const luzDe = ({ luces }: Estado, pieza: string, cuanta = 1): number => (luces.includes(pieza) ? cuanta : 0);
/** Lo que se cuenta por piezas enteras se separa de su placa, y así se cuenta. */
const alzaDe = ({ luces }: Estado, pieza: string): number => (luces.includes(pieza) ? 1.6 : 0);

const SUELO = 0.4;
/** Lo que se cuenta: un taco es una cuenta por ciclo; una ficha, un hilo de la CPU o un warp. */
const TACO: V3 = [0.4, 0.5, 0.4];
const FICHA: V3 = [0.2, 1, 0.66];
const PASO = 0.52;

/** Muchos iguales en filas y columnas, con el centro donde se diga. */
const varios = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  mide: V3,
  [columnas, filas]: readonly [number, number],
  [pasoX, pasoZ]: readonly [number, number],
  material: Material,
  mas: Mas = {},
): Solido => ({
  ...caja(
    id,
    pieza,
    [x - ((columnas - 1) * pasoX) / 2, y, z - ((filas - 1) * pasoZ) / 2],
    mide,
    material,
    mas,
  ),
  copias: { cuantas: [columnas, 1, filas], paso: [pasoX, 1, pasoZ] },
});

const tacos = (id: string, pieza: string, en: V3, cuantos: readonly [number, number], mas: Mas): Solido =>
  varios(id, pieza, en, TACO, cuantos, [PASO, PASO], 'cobre', mas);

const fichas = (id: string, pieza: string, en: V3, cuantas: readonly [number, number], mas: Mas): Solido =>
  varios(id, pieza, en, FICHA, cuantas, [0.36, 0.9], 'oro', mas);

/* — La GPU, al fondo ————————————————————————————————————————————————————————————————— */

const SM = { ancho: 9.6, fondo: 8.2, columnas: 9, filas: 4 } as const;
/** El que está fuera: el penúltimo de la fila de delante. */
const EL_DE_FUERA = { columna: 7, fila: 3 } as const;
const sitioDe = (columna: number, fila: number): V3 => [
  (columna - (SM.columnas - 1) / 2) * SM.ancho,
  SUELO,
  (fila - (SM.filas - 0.5)) * SM.fondo,
];
const DELANTE = 7.2;
const [X_DEL_SM] = sitioDe(EL_DE_FUERA.columna, EL_DE_FUERA.fila);

function gpu(estado: Estado): readonly Solido[] {
  const [x0, , z0] = sitioDe(0, 0);
  const todos = estado.elige ? 0 : 0.45;
  const deTodos: Mas = { luz: luzDe(estado, 'nucleo-cuda', todos) };
  const placa: V3 = [SM.ancho - 0.5, 0.3, SM.fondo - 0.5];
  const alza = alzaDe(estado, 'sm');
  return [
    caja(
      'gpu',
      'gpu',
      [0, 0, (-SM.filas * SM.fondo) / 2],
      [SM.columnas * SM.ancho + 1, SUELO, SM.filas * SM.fondo + 1],
      'resina',
    ),
    {
      ...caja('sm/placas', 'sm', [x0, SUELO + alza, z0], placa, 'ceramica', {
        luz: luzDe(estado, 'sm', 0.3),
      }),
      copias: {
        cuantas: [SM.columnas, 1, SM.filas],
        paso: [SM.ancho, 1, SM.fondo],
        menos: [EL_DE_FUERA.columna, 0, EL_DE_FUERA.fila],
      },
    },
    ...Array.from({ length: SM.filas }, (_, fila) => fila).flatMap((fila) =>
      Array.from({ length: SM.columnas }, (_, columna) => columna).flatMap((columna): readonly Solido[] => {
        if (columna === EL_DE_FUERA.columna && fila === EL_DE_FUERA.fila) return [];
        const [x, suelo, z] = sitioDe(columna, fila);
        const y = suelo + alza;
        const cual = `${String(fila)}-${String(columna)}`;
        return [
          tacos(`sm/${cual}/tacos`, 'nucleo-cuda', [x, y + 0.3, z + 1.4], [16, 8], deTodos),
          fichas(`sm/${cual}/fichas`, 'warp', [x, y + 0.3, z - 2.4], [24, 2], {}),
        ];
      }),
    ),
  ];
}

/* — El SM que se ha sacado —————————————————————————————————————————————————————————— */

/** Las cuatro particiones, dos y dos. Cada una con su planificador, sus doce warps y sus 32 tacos. */
function smDeFuera(estado: Estado): readonly Solido[] {
  const { elige } = estado;
  return [
    caja('fuera', 'sm', [X_DEL_SM, 0, DELANTE], [11.6, SUELO, 10], 'ceramica', {
      luz: luzDe(estado, 'sm', 0.5),
    }),
    ...[0, 1, 2, 3].flatMap((cual): readonly Solido[] => {
      const x = X_DEL_SM + (cual % 2 === 0 ? -2.85 : 2.85);
      const z = DELANTE + (cual < 2 ? -2.45 : 2.45);
      const suya = elige && cual === 2;
      const alzadas = suya ? estado.luces.includes('nucleo-cuda') : estado.luces.includes(EN_UN_SM);
      const y = SUELO + 0.3;
      const mas: Mas = { ejemplar: String(cual) };
      return [
        caja(`fuera/${String(cual)}`, 'particion', [x, SUELO, z], [5.4, 0.3, 4.6], 'silicio', {
          ...mas,
          luz: suya ? luzDe(estado, 'particion', 0.6) : 0,
        }),
        caja(`fuera/${String(cual)}/planificador`, 'particion', [x, y, z - 1.95], [4.4, 0.5, 0.4], 'laca', {
          ...mas,
          luz: suya ? luzDe(estado, 'particion') : 0,
        }),
        fichas(`fuera/${String(cual)}/fichas`, 'warp', [x, y, z - 1.1], [12, 1], {
          ...mas,
          luz: cual === 2 ? luzDe(estado, 'warp', 0.5) : 0,
        }),
        // Las que se cuentan se levantan de su placa.
        tacos(
          `fuera/${String(cual)}/tacos`,
          alzadas ? 'particion' : 'nucleo-cuda',
          [x, y + (alzadas ? 0.9 : 0), z + 0.95],
          [8, 4],
          { ...mas, luz: alzadas ? 1 : elige ? 0 : luzDe(estado, 'nucleo-cuda', 0.6) },
        ),
      ];
    }),
  ];
}

/* — Los treinta y dos hilos de un warp —————————————————————————————————————————————— */

const HILOS_DEL_WARP = { x: 13.6, z: DELANTE + 0.4 } as const;

function hilosDeCuda(estado: Estado): readonly Solido[] {
  const { rejilla } = estado;
  const { x, z } = HILOS_DEL_WARP;
  const [columnas, paso] = rejilla ? [8, 1.25] : [16, 0.76];
  const luz = luzDe(estado, 'hilo-cuda');
  // Su número solo se lee de cerca: en los demás pasos obligaría a acercarse.
  const deCerca = rejilla || estado.luces.includes('warp');
  const deLaFicha: V3 = [X_DEL_SM - 2.85 - 5.5 * 0.36, SUELO + 1.3, DELANTE + 1.35];
  return [
    ...Array.from({ length: 32 }, (_, hilo) =>
      caja(
        `hilo/${String(hilo)}`,
        'hilo-cuda',
        [
          x + ((hilo % columnas) - (columnas - 1) / 2) * paso,
          rejilla ? 1 : 0.24,
          z + (Math.floor(hilo / columnas) - (32 / columnas - 1) / 2) * paso,
        ],
        [0.7, 0.24, 0.7],
        'papel',
        {
          luz,
          tono: Math.floor(hilo / columnas) % 2 === 0 ? 0 : -0.12,
          impresos: deCerca ? [letra(String(hilo), 0.54)] : [],
        },
      ),
    ),
    caja('hilo/fondo', 'hilo-cuda', [x, 0.2, z], [12.5, 0.04, rejilla ? 5.2 : 1.8], 'carton', { luz: 0 }),
    caja('hilo/base', 'warp', [x, 0, z], [13, 0.2, rejilla ? 5.6 : 2.2], 'oro', {
      luz: luzDe(estado, 'warp'),
    }),
    ...flecha(
      'hilo/a-su-warp',
      'warp',
      [x + 6.3, 0.2, z - 0.4],
      deLaFicha,
      { arco: 1.6, radio: 0.12, tendida: !rejilla },
      { luz: luzDe(estado, 'warp') },
    ),
  ];
}

/* — La CPU, delante ————————————————————————————————————————————————————————————————— */

const CPU = { x: -33.4, ancho: 5.2, fondo: 5.4 } as const;
const sitioDelNucleo = (cual: number): readonly [x: number, z: number] => [
  CPU.x + ((cual % 4) - 1.5) * CPU.ancho,
  DELANTE + (cual < 4 ? -0.5 : 0.5) * CPU.fondo,
];

function cpu(estado: Estado): readonly Solido[] {
  return [
    caja('cpu', 'cpu', [CPU.x, 0, DELANTE], [4 * CPU.ancho + 0.8, SUELO, 2 * CPU.fondo + 0.8], 'resina'),
    ...Array.from({ length: 8 }, (_, cual) => cual).flatMap((cual): readonly Solido[] => {
      const [x, z] = sitioDelNucleo(cual);
      const mas: Mas = { ejemplar: String(cual) };
      const luz = luzDe(estado, 'nucleo-cpu', 0.6);
      const suelo = SUELO + alzaDe(estado, 'nucleo-cpu');
      const y = suelo + 0.3;
      return [
        caja(`nucleo/${String(cual)}`, 'nucleo-cpu', [x, suelo, z], [4.8, 0.3, 5], 'ceramica', {
          ...mas,
          luz,
        }),
        // Lo que busca, reordena y adivina ocupa más que las unidades que hacen la cuenta.
        caja(`nucleo/${String(cual)}/lo-demas`, 'nucleo-cpu', [x - 0.6, y, z - 1], [3.3, 0.6, 2.5], 'laca', {
          ...mas,
          luz: luz / 2,
        }),
        fichas(`nucleo/${String(cual)}/hilos`, 'hilo-cpu', [x + 1.72, y, z - 1], [2, 1], {
          ...mas,
          luz: luzDe(estado, 'hilo-cpu'),
        }),
        tacos(`nucleo/${String(cual)}/tacos`, 'carril-cpu', [x, y, z + 1.4], [8, 2], {
          ...mas,
          luz: luzDe(estado, 'carril-cpu', 0.8),
        }),
      ];
    }),
  ];
}

/** Tres hilos del sistema. El primero se sube a uno de los de la CPU, y los otros siguen esperando. */
function hilosDelSistema(estado: Estado): readonly Solido[] {
  const [x, z] = sitioDelNucleo(4);
  const encima: V3 = [x + 1.72 - 0.18, SUELO + 1.3, z - 1];
  return [0, 1, 2].flatMap((cual): readonly Solido[] => {
    const espera: V3 = [CPU.x - 13.2, 0, DELANTE + (cual - 1) * 2.6];
    const [px, py, pz] = cual === 0 && estado.puesto ? encima : espera;
    const comun = {
      pieza: 'hilo-so',
      ejemplar: String(cual),
      material: 'papel',
      luz: luzDe(estado, 'hilo-so'),
    } as const;
    return [
      { ...comun, id: `so/${String(cual)}/cuerpo`, forma: 'cilindro', en: [px, py, pz], mide: [1, 1.3, 1] },
      {
        ...comun,
        id: `so/${String(cual)}/cabeza`,
        forma: 'esfera',
        en: [px, py + 1.2, pz],
        mide: [1.1, 1.1, 1.1],
      },
    ];
  });
}

const carteles = (estado: Estado): readonly Solido[] => [
  ...cartela('cpu/dice', 'cpu', [CPU.x + 18.2, 0, DELANTE + 1.6], {
    renglones: ['CPU', ...estado.cpu],
    cuerpo: 1.7,
    ancho: 11.6,
    letra: 'interfaz',
  }),
  ...cartela('gpu/dice', 'gpu', [-1.2, 0, DELANTE + 1.6], {
    renglones: ['GPU', ...estado.gpu],
    cuerpo: 1.7,
    ancho: 14.6,
    letra: 'interfaz',
  }),
];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...gpu(estado),
  ...smDeFuera(estado),
  ...hilosDeCuda(estado),
  ...cpu(estado),
  ...hilosDelSistema(estado),
  ...carteles(estado),
];

const MIRAR = { grados: -8, altura: 50 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
