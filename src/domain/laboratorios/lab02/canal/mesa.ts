/** La mesa `lab02/canal`: el cauce de cinco etapas de los libros, ejecutando RISC-V. */
import { registrar } from '../../nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenarios.ts';
import { motorDeCanal } from './motor.ts';
import type { AccionDeCanal, ConfiguracionDeCanal, EstadoDeCanal, SucesoDeCanal } from './tipos.ts';

const ficha: FichaDeMesa = {
  id: 'lab02/canal',
  titulo: 'Un cauce de cinco etapas',
  resumen:
    'Un programa de RISC-V pasa por las cinco etapas de un procesador sencillo, ciclo a ciclo, y cada hueco que aparece dice quién lo ha causado.',
  representa: [
    'Las cinco etapas (IF, ID, EX, MEM y WB) con los cuatro registros que las separan. Todas trabajan en el mismo ciclo.',
    'Lo que hace cada instrucción. Los registros y la memoria acaban igual que si se ejecutara el programa de una en una, también cuando una instrucción falla. Solo deja de ser verdad si se quita el detector de riesgos, que es lo que enseña la escena «Un cauce en el que nadie vigila».',
    'Los riesgos de datos, de control y estructurales, los atajos que evitan parte de las esperas y cuántos ciclos se pierden por cada causa.',
    'El salto se decide en EX, como en el libro de Bakhvalov. Se puede pasar a ID o a MEM, que es donde lo dibujan Lee y Seshia.',
    'Las instrucciones de RV32I menos `fence`, `ecall` y `ebreak`, las de multiplicar y dividir, y las de coma flotante sencilla menos las que multiplican y suman a la vez.',
  ],
  omite: [
    'Las cachés: aquí la memoria contesta siempre en un ciclo. En un procesador real, una carga que falla en la caché para el cauce decenas o cientos de ciclos.',
    'Las operaciones largas: una división tarda en EX lo mismo que una suma. Con latencias reales, un cauce así se pararía más. Eso se ve en la mesa «Un núcleo que no espera».',
    'La predicción de saltos: IF sigue siempre por la instrucción de detrás. Los procesadores adivinan el salto, y eso está en la mesa «Adivinar los saltos».',
    'Dos mejoras de muchos cauces. Con un atajo hasta MEM, un almacenamiento no tendría que esperar un ciclo al dato de la carga que lleva delante. Y el destino de `j` se conoce ya en ID, pero aquí se decide en la misma etapa que los demás saltos.',
  ],
  fuentes: [
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§8.2.2, págs. 220-223, figs. 8.2 a 8.4' },
    {
      recurso: 'dive-into-systems-2020-c5-pipelining',
      lugar: '§5.7, sobre todo el último párrafo, porque antes explica un cauce de cuatro etapas',
    },
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, págs. 39-41, y fig. 3.4a, pág. 45' },
    { recurso: 'berkeley-2026-cs61c-riscv-card', lugar: '5-Stage Datapath Diagram, pág. 4' },
    {
      recurso: 'riscv-2026-isa-spec',
      lugar: 'cap. 2, págs. 31-38, §4.5, págs. 68-70, y §6.1, págs. 131-139',
    },
  ],
};

export const mesaDeCanal: Mesa<ConfiguracionDeCanal, EstadoDeCanal, AccionDeCanal, SucesoDeCanal> = {
  ficha,
  motor: motorDeCanal,
  escenarios: escenas,
};

export default registrar(mesaDeCanal);
