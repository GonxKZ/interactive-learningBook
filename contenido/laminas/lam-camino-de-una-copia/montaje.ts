/**
 * Dos placas y ocho carriles entre ellas. En la de la izquierda, la RAM tiene tres búferes, y los fijados llevan un clavo
 * dorado en cada esquina. Lo que sale del de malloc baja antes por la CPU, y lo del fijado va derecho al bus.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, enFila, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Bufer = 'paginable' | 'intermedio' | 'fijada';
type Origen = Exclude<Bufer, 'intermedio'>;
type Donde = 'origen' | 'intermedio' | 'bus' | 'motor' | 'memoria';

export interface Estado {
  /** De qué búfer sale la copia. `null` antes de pedirla: los dos tienen sus datos y no se mueve nada. */
  readonly desde: Origen | null;
  readonly van: Donde;
}

export const REPOSO: Estado = { desde: null, van: 'origen' };

export const estadoDelPaso = pasosDe<Estado>({
  'con-rodeo': (['origen', 'intermedio', 'bus', 'motor', 'memoria'] as const).map((van) => ({
    desde: 'paginable',
    van,
  })),
  'sin-rodeo': (['origen', 'bus', 'motor', 'memoria'] as const).map((van) => ({ desde: 'fijada', van })),
}) satisfies EstadoDelPaso<Estado>;

const BLOQUES = 8;
const LADO = 1.1;
const GRUESO = 0.36;
/** La cara de arriba de los chips, que es donde se apoyan los datos. */
const CHIP = 0.5;

const BUFER: Readonly<Record<Bufer, { readonly en: V3; readonly nombre: string }>> = {
  paginable: { en: [-15.2, CHIP, -2.3], nombre: 'malloc' },
  intermedio: { en: [-8.4, CHIP, 3], nombre: 'intermedio' },
  fijada: { en: [-8.4, CHIP, -2.3], nombre: 'cudaMallocHost' },
};
const CPU: V3 = [-15.2, 0, 3.2];
/** Dónde empieza y dónde acaba el bus. */
const [BUS_DE, BUS_A] = [-4, 4.4];
const MOTORES = [-1.5, 1.5] as const;
const MOTOR_X = 7;
const MEMORIA_X = 14.2;
const enLaMemoria = (chip: number): number => -4.2 + chip * 2.3;

/** El sitio de cada bloque en un búfer: dos filas de cuatro. */
const enElBufer = (cual: Bufer, i: number): V3 => {
  const [x, y, z] = BUFER[cual].en;
  return [x + ((i % 4) - 1.5) * (LADO + 0.2), y, z + (i < 4 ? -0.65 : 0.65)];
};

/** Lo que suben los datos al separarse, para que se vea en qué chip estaban. */
const SUBE: V3 = [0, 1.6, 0];

/** Un clavo en cada esquina. Lo que no los tiene, el sistema operativo lo puede cambiar de sitio. */
const clavos = (cual: Bufer): readonly Solido[] => {
  const [x, y, z] = BUFER[cual].en;
  return ([-1, 1] as const).flatMap((a) =>
    ([-1, 1] as const).map((b): Solido => ({
      id: `clavo-${cual}/${String(a)}/${String(b)}`,
      pieza: `cpu/${cual}`,
      forma: 'cilindro',
      en: [x + a * 2.7, y, z + b * 1.35],
      mide: [0.42, 0.55, 0.42],
      material: 'oro',
    })),
  );
};

function bufer(cual: Bufer, lleno: boolean): readonly Solido[] {
  const { en, nombre } = BUFER[cual];
  const pieza = `cpu/${cual}`;
  return [
    caja(`chip-${cual}`, pieza, [en[0], 0, en[2]], [5.8, CHIP, 3], 'plastico'),
    ...cartela(
      `nombre-${cual}`,
      pieza,
      [en[0], 0, en[2] + (cual === 'intermedio' ? 2.6 : -2.1)],
      { renglones: [nombre], cuerpo: 0.86, ancho: 4.6, alza: cual === 'intermedio' ? 0 : 0.6 },
      // Con los datos, que si suben ellos solos lo tapan.
      { luz: lleno ? 0.35 : 0, aparte: SUBE, turno: 0 },
    ),
    ...(cual === 'paginable' ? [] : clavos(cual)),
  ];
}

/** Lo que se tuerce cada uno de los de malloc, en grados. */
const TORCIDOS = [5, -7, 4, -3, -6, 6, -4, 8] as const;

/** Los datos que ya estaban. Se quedan donde están, y cuando la copia ya va por otro lado se apagan un poco. */
const originales = (cual: Origen, { desde, van }: Estado): readonly Solido[] =>
  Array.from({ length: BLOQUES }, (_, i) =>
    caja(`dato-${cual}/${String(i)}`, `cpu/${cual}`, enElBufer(cual, i), [LADO, GRUESO, LADO], 'papel', {
      luz: desde !== null && desde !== cual ? 0 : van === 'origen' || van === 'intermedio' ? 1 : 0.45,
      aparte: SUBE,
      turno: 0,
      ...(cual === 'paginable' && { giro: [0, TORCIDOS[i] ?? 0, 0] }),
    }),
  );

/** Dónde está cada bloque de la copia, qué pieza es allí y cuánto mide. */
function bloque(van: Donde, i: number, desde: Origen): readonly [pieza: string, en: V3, mide: V3] {
  const [columna, fila] = [i % 2, Math.floor(i / 2)];
  switch (van) {
    case 'origen': {
      // Dentro del original, del que saldrá.
      const [x, y, z] = enElBufer(desde, i);
      return [`cpu/${desde}`, [x, y + 0.04, z], [LADO * 0.9, GRUESO * 0.7, LADO * 0.9]];
    }
    case 'intermedio':
      return ['cpu/intermedio', enElBufer('intermedio', i), [LADO, GRUESO, LADO]];
    case 'bus':
      return ['bus', [BUS_DE + 1 + i * 0.92, 0.28, (i - 3.5) * 0.78], [1.1, 0.34, 0.5]];
    case 'motor':
      return [
        'gpu/motor',
        [MOTOR_X + (columna - 0.5) * 0.7, 1.12 + fila * 0.27, MOTORES[0]],
        [0.62, 0.26, 1.2],
      ];
    case 'memoria':
      return [
        'gpu/memoria',
        [MEMORIA_X + (columna - 0.5) * 1.7, CHIP, enLaMemoria(fila)],
        [1.4, GRUESO, 1.4],
      ];
  }
}

const copia = ({ desde, van }: Estado): readonly Solido[] =>
  desde === null
    ? []
    : Array.from({ length: BLOQUES }, (_, i) => {
        const [pieza, en, mide] = bloque(van, i, desde);
        return caja(`copia/${String(i)}`, pieza, en, mide, 'dato', { luz: 1 });
      });

function placaDeLaCpu(estado: Estado): readonly Solido[] {
  const { desde, van } = estado;
  const copiando = desde === 'paginable' && van === 'intermedio';
  const cable = (id: string, pieza: string, de: V3, a: V3, lleva: boolean): readonly Solido[] =>
    flecha(id, pieza, de, a, { arco: 0.6, radio: 0.13 }, { luz: lleva ? 1 : 0 });
  return [
    caja('placa-cpu', 'cpu', [-11.4, -0.5, 0.1], [14.6, 0.5, 12.6], 'laca', { tono: 0.1 }),
    ...bufer('paginable', desde !== 'fijada'),
    ...bufer('intermedio', copiando),
    ...bufer('fijada', desde !== 'paginable'),
    ...originales('paginable', estado),
    ...originales('fijada', estado),
    // El procesador, por el que pasa lo que no está fijado.
    caja('cpu-zocalo', null, CPU, [4.6, 0.4, 3.8], 'ceramica'),
    caja('cpu-tapa', null, [CPU[0], 0.4, CPU[2]], [3.4, 0.45, 2.8], 'aluminio', {
      luz: copiando ? 1 : 0,
      impresos: [letra('CPU', 1.3)],
    }),
    ...cable('baja', 'cpu/intermedio', [-15, 0.5, -0.7], [-15, 0.85, 1.7], copiando),
    ...cable('pasa', 'cpu/intermedio', [-13.2, 0.6, 3.1], [-11.2, 0.7, 3.1], copiando),
    ...cable(
      'al-bus',
      'cpu/intermedio',
      [-5.2, 0.5, 3],
      [BUS_DE + 0.2, 0.6, 1.9],
      desde === 'paginable' && van === 'bus',
    ),
    ...cable(
      'derecho',
      'cpu/fijada',
      [-5.2, 0.5, -2.3],
      [BUS_DE + 0.2, 0.6, -1.4],
      desde === 'fijada' && van === 'bus',
    ),
  ];
}

function bus({ van }: Estado): readonly Solido[] {
  const largo = BUS_A - BUS_DE;
  const medio = (BUS_DE + BUS_A) / 2;
  return [
    caja('ranura', 'bus', [medio, -0.35, 0], [largo, 0.35, 7], 'plastico'),
    ...enFila(BLOQUES, 0.78, [medio, 0, 0], 'z').map((en, i) =>
      caja(`carril/${String(i)}`, 'bus', en, [largo - 0.3, 0.28, 0.46], 'cobre', {
        luz: van === 'bus' ? 0.7 : 0,
        aparte: [0, 1.5, 0],
        turno: 0.4,
      }),
    ),
    ...[BUS_DE + 0.3, BUS_A - 0.3].map((x, i) =>
      caja(`contactos/${String(i)}`, 'bus', [x, 0, 0], [0.5, 0.5, 6.6], 'oro'),
    ),
    ...cartela('caudal', 'bus', [medio, -0.35, 4.9], { renglones: ['13,4 GB/s'], cuerpo: 1.15 }),
  ];
}

function placaDeLaGpu({ van }: Estado): readonly Solido[] {
  return [
    caja('placa-gpu', 'gpu', [11, -0.5, 0.1], [13.2, 0.5, 12.6], 'laca', { tono: -0.35 }),
    caja('chip-gpu', 'gpu', [8, 0, 0], [5.6, 0.35, 6.4], 'silicio'),
    // Los núcleos, que siguen a lo suyo mientras el motor copia.
    {
      ...caja('nucleos', 'gpu', [8.7, 0.35, -2.4], [0.5, 0.2, 0.5], 'electrodo'),
      copias: { cuantas: [3, 1, 7], paso: [0.7, 1, 0.8] },
    },
    ...MOTORES.flatMap((z, i): readonly Solido[] => [
      caja(`motor/${String(i)}`, 'gpu/motor', [MOTOR_X, 0.35, z], [2, 0.5, 2], 'aluminio'),
      {
        id: `rueda/${String(i)}`,
        pieza: 'gpu/motor',
        forma: 'cilindro',
        en: [MOTOR_X, 0.85, z],
        mide: [1.7, 0.27, 1.7],
        material: 'cobre',
        luz: i === 0 && van === 'motor' ? 1 : 0,
      },
    ]),
    ...Array.from({ length: 4 }, (_, chip) =>
      caja(
        `gddr/${String(chip)}`,
        'gpu/memoria',
        [MEMORIA_X, 0, enLaMemoria(chip)],
        [3.8, CHIP, 2],
        'plastico',
        {
          tono: 0.15,
        },
      ),
    ),
    ...flecha(
      'escribe',
      'gpu/motor',
      [MOTOR_X + 0.9, 1, MOTORES[0]],
      [MEMORIA_X - 1.9, 0.6, enLaMemoria(1)],
      { arco: 0.8, radio: 0.13 },
      { luz: van === 'memoria' ? 1 : 0 },
    ),
    ...cartela(
      'caudal-de-la-memoria',
      'gpu/memoria',
      [MEMORIA_X, 0, 4.9],
      { renglones: ['250 GB/s'], cuerpo: 1.15 },
      { luz: van === 'memoria' ? 0.35 : 0 },
    ),
    ...cartela('letrero-gpu', 'gpu', [7.8, 0, 4.9], { renglones: ['GPU'], cuerpo: 1.15 }),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...placaDeLaCpu(estado), ...bus(estado), ...placaDeLaGpu(estado), ...copia(estado)], {
    grados: -16,
    altura: 40,
  });
