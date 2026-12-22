/**
 * Los cuadros de instrucciones por ciclos que dibujan las fuentes del catálogo, copiados celda a celda, y
 * lo que hace el motor con el mismo programa y el mismo cauce.
 *
 * Cada fila dice en qué ciclo está una instrucción en cada etapa. Los programas son los más cortos que
 * cumplen lo que describe la fuente: «B lee un registro que escribe A», «A es un salto que se toma».
 */
import { motorDeCanal } from '#dominio/laboratorios/lab02/canal/motor.ts';
import { CAUCE_CLASICO } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import type { ConfiguracionDeCanal, EstadoDeCanal, Etapa } from '#dominio/laboratorios/lab02/canal/tipos.ts';

const LOTES = 200;

/** Ejecuta el programa hasta que se para, de cientos en cientos de ciclos. */
export function correrCanal(configuracion: ConfiguracionDeCanal): EstadoDeCanal {
  let estado = motorDeCanal.iniciar(configuracion);
  for (let lote = 0; lote < LOTES && estado.parada === null; lote += 1)
    estado = motorDeCanal.reducir(estado, { tipo: 'ejecutar-todo' }).estado;
  return estado;
}

type Fila = Partial<Readonly<Record<Etapa, number>>>;

export interface Cuadro {
  readonly fuente: string;
  readonly describe: string;
  readonly programa: readonly string[];
  readonly cauce: Partial<ConfiguracionDeCanal>;
  /** El último ciclo de cada etapa que dibuja la fuente, por el orden de las instrucciones en el programa. */
  readonly filas: Readonly<Record<number, Fila>>;
  /** Lo que la fuente dibuja de otra manera, si lo hay. */
  readonly nota?: string;
}

const seguidas = (cuantas: number): Readonly<Record<number, Fila>> =>
  Object.fromEntries(
    Array.from({ length: cuantas }, (_, orden) => [
      orden,
      { if: orden + 1, id: orden + 2, ex: orden + 3, mem: orden + 4, wb: orden + 5 },
    ]),
  );

const CINCO = ['li t0, 1', 'li t1, 2', 'li t2, 3', 'li t3, 4', 'li t4, 5'];
const B_LEE_LO_QUE_ESCRIBE_A = ['li t0, 1', 'addi t1, t0, 2', 'li t2, 3', 'li t3, 4', 'li t4, 5'];

export const CUADROS: readonly Cuadro[] = [
  {
    fuente: '02-bakhvalov-2024-perf-book-2ed, fig. 3.1, pág. 39',
    describe: 'Cinco instrucciones que no dependen unas de otras',
    programa: CINCO,
    cauce: {},
    filas: seguidas(5),
  },
  {
    fuente: 'lee-seshia-2025-embedded-systems-2ed, fig. 8.3, pág. 222',
    describe: 'Cinco instrucciones, visto por recursos: memoria de instrucciones, banco, ALU, datos y banco',
    programa: CINCO,
    cauce: { adelantamiento: false, bancoEnDosMitades: false },
    filas: seguidas(5),
  },
  {
    fuente: 'lee-seshia-2025-embedded-systems-2ed, fig. 8.4, pág. 223',
    describe: 'B lee un registro que escribe A, sin atajos: tres huecos',
    programa: B_LEE_LO_QUE_ESCRIBE_A,
    cauce: { adelantamiento: false, bancoEnDosMitades: false },
    filas: {
      0: { if: 1, id: 2, ex: 3, mem: 4, wb: 5 },
      1: { id: 6, ex: 7, mem: 8, wb: 9 },
      2: { if: 6, id: 7, ex: 8, mem: 9, wb: 10 },
      3: { if: 7, id: 8, ex: 9, mem: 10, wb: 11 },
      4: { if: 8, id: 9, ex: 10, mem: 11, wb: 12 },
    },
    nota: 'La figura busca B en el ciclo 5. En el motor B se busca en el 2 y espera en ID. Lee el banco en el mismo ciclo, el 6, y desde ahí todo coincide.',
  },
  {
    fuente: 'lee-seshia-2025-embedded-systems-2ed, §8.2.2, pág. 222',
    describe:
      'La misma dependencia cuando el banco entrega el valor en el ciclo en que se escribe: dos huecos',
    programa: B_LEE_LO_QUE_ESCRIBE_A,
    cauce: { adelantamiento: false, bancoEnDosMitades: true },
    filas: { 1: { id: 5, ex: 6, mem: 7, wb: 8 }, 4: { wb: 11 } },
  },
  {
    fuente: 'lee-seshia-2025-embedded-systems-2ed, §8.2.2, pág. 223',
    describe:
      'Un salto que cambia el contador de programa desde MEM, con las dos siguientes ya en EX y en ID: el destino entra un ciclo después',
    programa: [
      'beq zero, zero, destino',
      'li t0, 1',
      'li t1, 2',
      'li t2, 3',
      'li t3, 4',
      'destino:',
      'li t4, 5',
    ],
    cauce: { resolucionDeSalto: 'mem' },
    filas: { 0: { mem: 4 }, 1: { ex: 4 }, 2: { id: 4 }, 5: { if: 5 } },
  },
  {
    fuente: '02-bakhvalov-2024-perf-book-2ed, fig. 3.4a, pág. 45',
    describe: 'Un salto decidido en EXE: la primera instrucción del destino se busca en el ciclo 4',
    programa: ['beq zero, zero, destino', 'li t0, 1', 'li t1, 2', 'destino:', 'li t2, 3', 'li t3, 4'],
    cauce: {},
    filas: {
      0: { if: 1, id: 2, ex: 3, mem: 4, wb: 5 },
      3: { if: 4, id: 5, ex: 6, mem: 7, wb: 8 },
      4: { if: 5, id: 6, ex: 7, mem: 8, wb: 9 },
    },
    nota: 'La figura deja vacías las filas de las instrucciones que se tiran.',
  },
];

/** Las celdas en las que el motor y la fuente no coinciden, dichas con palabras. */
export function diferenciasDelCuadro({ programa, cauce, filas }: Cuadro): readonly string[] {
  const fin = correrCanal({ ...CAUCE_CLASICO, ...cauce, programa: programa.join('\n') });
  return Object.entries(filas).flatMap(([orden, celdas]) => {
    const fila = fin.filas.find(({ indice }) => indice === Number(orden));
    return Object.entries(celdas).flatMap(([etapa, ciclo]) => {
      const ultima = fila?.etapas.findLastIndex((cual) => cual === etapa) ?? -1;
      const enElMotor = fila === undefined || ultima === -1 ? null : fila.entro + ultima;
      return enElMotor === ciclo
        ? []
        : [`instrucción ${orden}, ${etapa}: la fuente dice ${String(ciclo)} y el motor ${String(enElMotor)}`];
    });
  });
}
