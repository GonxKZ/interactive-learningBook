/**
 * Los cuadros de los que parte la mesa `fuera-de-orden`, copiados celda a celda de Mutlu, «Digital Design
 * and Computer Architecture», ETH Zürich, primavera de 2021, clase 15b.
 *
 * Sus instrucciones se traducen a RISC-V sin cambiar registros ni orden: `IMUL R3 ← R1, R2` es
 * `mul x3, x1, x2`. Solo se apuntan las celdas que la fuente dibuja.
 */
import { NUCLEO_PEQUENO } from '#dominio/laboratorios/lab02/fuera-de-orden/configuraciones.ts';
import { motorDeNucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/motor.ts';
import type {
  ConfiguracionDeNucleo,
  EstadoDeNucleo,
  Salida,
} from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';

/** Los ciclos de una instrucción: se busca, se renombra, empieza y acaba de ejecutarse, y sale. */
export interface Ciclos {
  readonly F: number;
  readonly D: number;
  readonly E: readonly [number, number];
  /** El ciclo en que su resultado queda disponible: `R` en unos dibujos y `W` en otros. */
  readonly R: number;
  /** El ciclo en que se retira, si la fuente lo dibuja. */
  readonly W?: number;
}

export interface Cuadro {
  readonly fuente: string;
  readonly describe: string;
  readonly programa: readonly string[];
  readonly configuracion: Partial<ConfiguracionDeNucleo>;
  readonly filas: readonly Ciclos[];
  readonly nota?: string;
}

const DE_UNA_EN_UNA: Partial<ConfiguracionDeNucleo> = {
  anchura: 1,
  retiro: 1,
  puertos: [
    { nombre: 'Sumador', clases: ['entera', 'desplazamiento', 'bifurcacion', 'salto'] },
    { nombre: 'Multiplicador', clases: ['multiplicacion', 'division'] },
    { nombre: 'Memoria', clases: ['carga', 'almacenamiento'] },
  ],
};
const PAG_13 = ['mul x3, x1, x2', 'add x3, x3, x1', 'add x1, x6, x7', 'mul x5, x6, x8', 'add x7, x3, x5'];
const CON_PRODUCTO_DE_4 = {
  ...DE_UNA_EN_UNA,
  latencias: { ...NUCLEO_PEQUENO.latencias, multiplicacion: 4 },
};

export const CUADROS: readonly Cuadro[] = [
  {
    fuente: 'mutlu-eth-2021-lec15b-ooo, pág. 13, abajo',
    describe: 'Cinco instrucciones que empiezan en cuanto tienen sus datos y se retiran en orden',
    programa: PAG_13,
    configuracion: CON_PRODUCTO_DE_4,
    filas: [
      { F: 1, D: 2, E: [3, 6], R: 7, W: 8 },
      { F: 2, D: 3, E: [7, 7], R: 8, W: 9 },
      { F: 3, D: 4, E: [5, 5], R: 6, W: 10 },
      { F: 4, D: 5, E: [6, 9], R: 10, W: 11 },
      { F: 5, D: 6, E: [10, 10], R: 11, W: 12 },
    ],
  },
  {
    fuente: 'mutlu-eth-2021-lec15b-ooo, pág. 53',
    describe: 'La simulación del algoritmo de Tomasulo, con sumas de 4 ciclos y productos de 6',
    programa: [
      'mul x3, x1, x2',
      'add x5, x3, x4',
      'add x7, x2, x6',
      'add x10, x8, x9',
      'mul x11, x7, x10',
      'add x5, x5, x11',
    ],
    configuracion: {
      ...DE_UNA_EN_UNA,
      latencias: { ...NUCLEO_PEQUENO.latencias, entera: 4, multiplicacion: 6 },
    },
    filas: [
      { F: 1, D: 2, E: [3, 8], R: 9 },
      { F: 2, D: 3, E: [9, 12], R: 13 },
      { F: 3, D: 4, E: [5, 8], R: 9 },
      { F: 4, D: 5, E: [6, 9], R: 10 },
      { F: 5, D: 6, E: [10, 15], R: 16 },
      { F: 6, D: 7, E: [16, 19], R: 20 },
    ],
    nota: 'La máquina de la fuente no retira en orden: escribe el registro en cuanto tiene el resultado. Se compara ese ciclo con el nuestro en que el resultado queda disponible.',
  },
  {
    fuente: 'mutlu-eth-2021-lec15b-ooo, pág. 13, arriba',
    describe: 'Las mismas cinco, sin que ninguna empiece antes que una más vieja',
    programa: PAG_13,
    configuracion: { ...CON_PRODUCTO_DE_4, enOrden: true },
    filas: [
      { F: 1, D: 2, E: [3, 6], R: 7, W: 8 },
      { F: 2, D: 3, E: [7, 7], R: 8, W: 9 },
      { F: 3, D: 4, E: [8, 8], R: 9, W: 10 },
      { F: 4, D: 5, E: [9, 12], R: 13, W: 14 },
      { F: 5, D: 6, E: [13, 13], R: 14, W: 15 },
    ],
    nota: 'La transparencia cuenta 16 ciclos porque dibuja cinco E en el segundo producto, y el primero tiene cuatro. Con cuatro en los dos son 15. En su dibujo la tercera instrucción se descodifica más tarde, porque espera en F y no en D; el ciclo en que empieza cada una es el mismo.',
  },
];

export function correrHastaElFinal(configuracion: ConfiguracionDeNucleo, limite: number): EstadoDeNucleo {
  let estado = motorDeNucleo.iniciar(configuracion);
  while (motorDeNucleo.siguiente(estado) !== null && estado.ciclo < limite)
    ({ estado } = motorDeNucleo.reducir(estado, { tipo: 'ejecutar-todo' }));
  return estado;
}

const deLaSalida = ({ buscada, renombrada, empieza, acaba, sale }: Salida) => ({
  F: buscada,
  D: renombrada,
  E: [empieza, acaba],
  R: (acaba ?? 0) + 1,
  W: sale,
});

/** Las celdas en las que no coincidimos: ninguna, si todo va bien. */
export function diferenciasDelCuadro({ programa, configuracion, filas }: Cuadro): readonly string[] {
  const { salidas } = correrHastaElFinal(
    { ...NUCLEO_PEQUENO, ...configuracion, programa: programa.join('\n') },
    1000,
  );
  return filas.flatMap((fila, orden) => {
    const salida = salidas[orden];
    if (salida === undefined) return [`falta la instrucción ${String(orden + 1)}`];
    const nuestra = deLaSalida(salida);
    return (['F', 'D', 'E', 'R', 'W'] as const).flatMap((letra) => {
      const suya = fila[letra];
      return suya === undefined || JSON.stringify(suya) === JSON.stringify(nuestra[letra])
        ? []
        : [`instrucción ${String(orden + 1)}, ${letra}: ${String(nuestra[letra])} y ${String(suya)}`];
    });
  });
}
