/**
 * Dos cintas. Por la del fondo va la mitad de la GPU, oscura, y por la de delante la de la CPU, clara. Cada programa es una
 * máquina, y lo que deja sale de ella y se queda en la cinta. El archivo entra con sus dos mitades una al lado de otra, y el
 * ejecutable sale con la oscura metida dentro de la clara.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Hasta dónde ha llegado el kernel: 0 en el archivo, y después PTX, cubin, paquete, archivo objeto y ejecutable. */
  readonly kernel: number;
  /** Lo mismo con el `main`: 0 en el archivo, 1 con las cabeceras dentro y 2 sin nada de CUDA. */
  readonly main: number;
  readonly enciende: string | null;
}

const TODO: Estado = { kernel: 5, main: 2, enciende: null };
export const REPOSO: Estado = TODO;

export const estadoDelPaso = pasosDe<Estado>({
  'el-kernel': [
    { kernel: 0, main: 0, enciende: 'fuente' },
    { kernel: 1, main: 0, enciende: 'dispositivo/cicc' },
    { kernel: 2, main: 0, enciende: 'dispositivo/ptxas' },
    { kernel: 3, main: 0, enciende: 'dispositivo/fatbinary' },
    { kernel: 4, main: 2, enciende: 'anfitrion/compilar' },
    { ...TODO, enciende: 'ejecutable' },
  ],
  'el-main': [
    { kernel: 3, main: 1, enciende: 'anfitrion/preprocesar' },
    { kernel: 3, main: 2, enciende: 'anfitrion/separar' },
    { kernel: 4, main: 2, enciende: 'anfitrion/compilar' },
    { ...TODO, enciende: 'enlazar' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Las tres filas, de atrás adelante, y las cuatro máquinas de cada cinta. */
const [GPU, CPU, FINAL] = [-7.8, 0, 6.8];
const [UNA, DOS, TRES, CUATRO] = [-6.9, 0, 6.9, 13.8];
const SUELO = 0.25;
/** Donde queda el paquete, entre las dos cintas. */
const PAQUETE = -3.1;

const luzDe = ({ enciende }: Estado, pieza: string, cuanta = 0.8): number =>
  enciende === pieza ? cuanta : 0;

/** Un programa: la máquina por la que pasa el papel y, delante, cómo se llama. */
const maquina = (estado: Estado, pieza: string, x: number, z: number, nombre: string): readonly Solido[] => [
  caja(`${pieza}/cuerpo`, pieza, [x, SUELO, z], [2.3, 1.3, 2.7], 'aluminio', {
    luz: luzDe(estado, pieza, 0.5),
  }),
  // Las dos bocas por las que entra y sale el papel.
  caja(`${pieza}/boca`, pieza, [x, SUELO + 0.3, z], [2.5, 0.35, 2.2], 'resina'),
  ...cartela(
    `${pieza}/nombre`,
    pieza,
    [x, 0, z + 2.45],
    { renglones: [nombre], cuerpo: 1.15 },
    { luz: luzDe(estado, pieza) },
  ),
];

/** Lo que deja una máquina. Mientras no ha salido, está dentro de la que lo hace. */
const sale = (
  id: string,
  pieza: string,
  dentro: V3,
  fuera: V3,
  mide: V3,
  material: Material,
  esta: boolean,
  mas: Mas = {},
): Solido =>
  esta
    ? caja(id, pieza, fuera, mide, material, { aparte: [0, 0.8, 0], turno: 0.3, ...mas })
    : caja(id, pieza, dentro, [0.4, 0.1, 0.4], material);

const oscuro = (texto: string, cuerpo = 0.85): Mas => ({
  impresos: [letra(texto, cuerpo, [0, 0], { tinta: 'claro' })],
});

/** El archivo, con las dos mitades a la vista. */
const fuente = (estado: Estado): readonly Solido[] => {
  const luz = luzDe(estado, 'fuente', 0.5);
  return [
    caja('fuente/kernel', 'fuente', [-14, 0, GPU + 1.7], [5.4, 0.3, 3.2], 'resina', {
      ...oscuro('kernel', 1.1),
      luz,
    }),
    caja('fuente/main', 'fuente', [-14, 0, GPU + 4.95], [5.4, 0.3, 3.2], 'papel', {
      impresos: [letra('main', 1.1)],
      luz,
    }),
    ...cartela(
      'fuente/nombre',
      'fuente',
      [-14, 0, CPU + 1.1],
      { renglones: ['avanza.cu'], cuerpo: 1.15 },
      { luz: luzDe(estado, 'fuente') },
    ),
    ...flecha(
      'fuente/a-la-gpu',
      'fuente',
      [-11.2, 0.4, GPU + 1.2],
      [UNA - 1.4, 0.7, GPU],
      { arco: 0.5 },
      { luz },
    ),
    ...flecha(
      'fuente/a-la-cpu',
      'fuente',
      [-11.2, 0.4, GPU + 5.4],
      [UNA - 1.4, 0.7, CPU],
      { arco: 0.5 },
      { luz },
    ),
  ];
};

function gpu(estado: Estado): readonly Solido[] {
  const { kernel } = estado;
  const [cicc, ptxas, paquete] = ['dispositivo/cicc', 'dispositivo/ptxas', 'dispositivo/fatbinary'];
  const [enPtx, enCubin]: readonly [V3, V3] = [
    [(DOS + TRES) / 2, SUELO, GPU],
    [(TRES + CUATRO) / 2, SUELO, GPU],
  ];
  const suelta = kernel >= 3;
  return [
    caja('cinta/gpu', 'dispositivo', [(UNA + CUATRO) / 2, 0, GPU], [24.5, SUELO, 3], 'oxido'),
    ...maquina(estado, 'dispositivo/preprocesar', UNA, GPU, 'gcc -E'),
    ...maquina(estado, cicc, DOS, GPU, 'cicc'),
    ...maquina(estado, ptxas, TRES, GPU, 'ptxas'),
    ...maquina(estado, paquete, CUATRO, GPU, 'fatbinary'),
    sale('ptx', cicc, [DOS, 0.6, GPU], enPtx, [2.9, 0.2, 2.3], 'resina', kernel >= 1, {
      ...oscuro('PTX', 1.2),
      luz: luzDe(estado, cicc, 0.6),
    }),
    sale('cubin', ptxas, [TRES, 0.6, GPU], enCubin, [3.2, 0.7, 2.3], 'resina', kernel >= 2, {
      ...oscuro('cubin', 1),
      luz: luzDe(estado, ptxas, 0.6),
    }),
    // El PTX no se gasta al traducirlo: también va al paquete.
    ...flecha(
      'ptx-al-paquete',
      cicc,
      [enPtx[0], 0.6, GPU - 0.9],
      [CUATRO, 1.7, GPU - 0.7],
      { arco: 1.5, tendida: suelta },
      { luz: luzDe(estado, paquete) },
    ),
    // El paquete, ya fuera de la cinta y camino del compilador de la CPU.
    sale('paquete', paquete, [CUATRO, 0.6, GPU], [CUATRO, 0, PAQUETE], [5.4, 0.3, 1.9], 'carton', suelta, {
      aparte: [0, 0, 0],
      luz: luzDe(estado, paquete, 0.5),
    }),
    caja(
      'paquete/ptx',
      paquete,
      suelta ? [CUATRO - 1.4, 0.3, PAQUETE] : [enPtx[0], 0.3, GPU],
      suelta ? [2.2, 0.3, 1.6] : [0.3, 0.1, 0.3],
      'resina',
      { ...(suelta && oscuro('PTX', 0.95)), turno: 0.3, luz: luzDe(estado, paquete, 0.5) },
    ),
    caja(
      'paquete/cubin',
      paquete,
      suelta ? [CUATRO + 1.1, 0.3, PAQUETE] : [enCubin[0], 0.3, GPU],
      suelta ? [2.8, 0.6, 1.6] : [0.3, 0.1, 0.3],
      'resina',
      { ...(suelta && oscuro('cubin', 0.8)), turno: 0.3, luz: luzDe(estado, paquete, 0.5) },
    ),
  ];
}

function cpu(estado: Estado): readonly Solido[] {
  const { kernel, main } = estado;
  const [preprocesar, separar, compilar] = [
    'anfitrion/preprocesar',
    'anfitrion/separar',
    'anfitrion/compilar',
  ];
  const objeto: V3 = [CUATRO + 4.2, 0, CPU];
  const hay = kernel >= 4;
  return [
    caja('cinta/cpu', 'anfitrion', [(UNA + CUATRO) / 2, 0, CPU], [24.5, SUELO, 3], 'carton'),
    ...maquina(estado, preprocesar, UNA, CPU, 'gcc -E'),
    ...maquina(estado, separar, DOS, CPU, 'cudafe++'),
    ...maquina(estado, compilar, CUATRO, CPU, 'gcc -c'),
    // Con las cabeceras dentro abulta mucho más, y el kernel sigue ahí.
    sale(
      'con-cabeceras',
      preprocesar,
      [UNA, 0.6, CPU],
      [(UNA + DOS) / 2, SUELO, CPU],
      [2.7, 0.9, 1.25],
      'papel',
      main >= 1,
      {
        luz: luzDe(estado, preprocesar, 0.6),
      },
    ),
    sale(
      'con-cabeceras/kernel',
      preprocesar,
      [UNA, 0.6, CPU],
      [(UNA + DOS) / 2, SUELO, CPU - 1],
      [2.7, 0.9, 0.7],
      'resina',
      main >= 1,
      { luz: luzDe(estado, preprocesar, 0.6) },
    ),
    // Ya sin el kernel, C++ corriente.
    sale('sin-kernel', separar, [DOS, 0.6, CPU], [TRES, SUELO, CPU], [4.4, 0.7, 2.2], 'papel', main >= 2, {
      impresos: [letra('C++', 1)],
      luz: luzDe(estado, separar, 0.6),
    }),
    sale('objeto', compilar, [CUATRO, 0.6, CPU], objeto, [3.6, 0.5, 3], 'papel', hay, {
      luz: luzDe(estado, compilar, 0.5),
    }),
    // El paquete, dentro del archivo objeto como un dato más.
    sale(
      'objeto/kernel',
      compilar,
      [CUATRO, 0.6, CPU],
      [objeto[0], 0.5, CPU - 0.5],
      [2.5, 0.5, 1.3],
      'resina',
      hay,
      {
        luz: luzDe(estado, compilar, 0.7),
      },
    ),
    ...flecha(
      'el-paquete-entra',
      'dispositivo/fatbinary',
      [CUATRO, 0.9, PAQUETE + 0.6],
      [CUATRO, 1.6, CPU - 0.6],
      { arco: 0.5, tendida: kernel >= 3, radio: 0.12 },
      { luz: luzDe(estado, compilar) },
    ),
  ];
}

function final(estado: Estado): readonly Solido[] {
  const hay = estado.kernel >= 5;
  const X = -6.6;
  const [enlazar, ejecutable] = ['enlazar', 'ejecutable'];
  return [
    ...maquina(estado, 'nvlink', CUATRO, FINAL, 'nvlink'),
    ...maquina(estado, enlazar, 4.2, FINAL, 'g++'),
    ...flecha(
      'objeto-a-nvlink',
      'anfitrion/compilar',
      [CUATRO + 4.2, 0.6, CPU + 1.6],
      [CUATRO + 1.3, 1.1, FINAL - 0.4],
      { arco: 0.5, tendida: estado.kernel >= 4 },
      { luz: luzDe(estado, 'anfitrion/compilar') },
    ),
    ...flecha(
      'nvlink-a-enlazar',
      'nvlink',
      [CUATRO - 1.3, 0.8, FINAL],
      [4.2 + 1.4, 0.9, FINAL],
      { arco: 0.4, tendida: hay },
      { luz: luzDe(estado, enlazar) },
    ),
    ...flecha(
      'enlazar-a-ejecutable',
      enlazar,
      [4.2 - 1.3, 0.8, FINAL],
      [X + 4.9, 0.8, FINAL],
      { arco: 0.3, tendida: hay, radio: 0.12 },
      { luz: luzDe(estado, enlazar) },
    ),
    // El programa: por fuera es de la CPU, y dentro lleva el código de la GPU.
    caja('programa/hueco', ejecutable, [X, 0, FINAL], [9.4, 0.05, 3.2], 'carton', { tono: -0.2 }),
    sale('programa', ejecutable, [4.2, 0.6, FINAL], [X, 0.05, FINAL], [9.2, 0.7, 3], 'papel', hay, {
      luz: luzDe(estado, ejecutable, 0.5),
    }),
    sale(
      'programa/kernel',
      ejecutable,
      [4.2, 0.6, FINAL],
      [X + 1.7, 0.75, FINAL - 0.1],
      [4.6, 0.35, 1.9],
      'resina',
      hay,
      {
        ...oscuro('kernel', 1.1),
        luz: luzDe(estado, ejecutable, 0.8),
      },
    ),
    sale(
      'programa/main',
      ejecutable,
      [4.2, 0.6, FINAL],
      [X - 2.7, 0.75, FINAL - 0.1],
      [3.2, 0.12, 1.9],
      'papel',
      hay,
      {
        impresos: [letra('main', 1.1)],
        tono: -0.1,
      },
    ),
    ...cartela(
      'programa/nombre',
      ejecutable,
      [X, 0, FINAL + 2.6],
      { renglones: ['avanza'], cuerpo: 1.15 },
      { luz: luzDe(estado, ejecutable) },
    ),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...fuente(estado), ...gpu(estado), ...cpu(estado), ...final(estado)], {
    grados: -7,
    altura: 46,
  });
