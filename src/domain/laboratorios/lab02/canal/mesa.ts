/**
 * Mesa `lab02/canal`: cauce segmentado clásico RISC-V de cinco etapas.
 */
import { registrar } from '../../nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../nucleo/motor.ts';
import { escenariosDeCanal } from './escenarios.ts';
import { motorDeCanal } from './motor.ts';
import type { AccionDeCanal, ConfiguracionDeCanal, EstadoDeCanal, SucesoDeCanal } from './tipos.ts';

export const fichaDeCanal: FichaDeMesa = {
  id: 'lab02/canal',
  titulo: 'El cauce de cinco etapas',
  resumen:
    'Ejecuta programas RISC-V en un cauce clásico de cinco etapas para ver latencia, caudal, riesgos de datos, control y puerto de memoria.',
  representa: [
    'Las cinco etapas clásicas (IF, ID, EX, MEM, WB), la lectura en la segunda mitad del ciclo tras escribir WB y el avance en paralelo ciclo a ciclo.',
    'La semántica exacta del subconjunto RV32IMF sobre registros enteros, de coma flotante y memoria de datos, con excepciones precisas.',
    'Los atajos de adelantamiento desde EX/MEM y MEM/WB, la burbuja inevitable de carga y uso, el vaciado por saltos tomados y el conflicto de puerto único.',
  ],
  omite: [
    'Cachés de instrucciones y de datos con fallos variables: aquí toda carga y búsqueda tarda un ciclo, lo que impide ver las detenciones largas que trata la mesa `fuera-de-orden`.',
    'Unidades funcionales de varios ciclos para multiplicar o dividir: en este modelo didáctico todas las operaciones aritméticas completan EX en un ciclo para aislar los riesgos básicos del cauce.',
    'Predicción dinámica de saltos: el cauce supone siempre no tomado (`pc + 4`); la predicción se estudia aparte en la mesa `prediccion`.',
  ],
  fuentes: [
    { recurso: 'dive-into-systems-2020-c5-pipelining', lugar: '§5.7' },
    { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'págs. 5-8' },
    { recurso: 'berkeley-2026-cs61c-riscv-card', lugar: 'ruta de datos de cinco etapas' },
    { recurso: 'riscv-2026-isa-spec', lugar: 'cap. 2, págs. 31-38' },
    { recurso: 'ref-patterson-hennessy-2020-cod-riscv', lugar: 'cap. 4, §§4.6-4.8' },
  ],
};

export const mesaDeCanal: Mesa<ConfiguracionDeCanal, EstadoDeCanal, AccionDeCanal, SucesoDeCanal> = {
  ficha: fichaDeCanal,
  motor: motorDeCanal,
  escenarios: escenariosDeCanal,
};

export default registrar(mesaDeCanal);
