/** La mesa `lab02/prediccion`: una tira de saltos y un predictor que apuesta antes de verlos. */
import { registrar } from '../../nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenarios.ts';
import { motorDePrediccion } from './motor.ts';
import type {
  AccionDePrediccion,
  ConfiguracionDePrediccion,
  EstadoDePrediccion,
  SucesoDePrediccion,
} from './tipos.ts';

const ficha: FichaDeMesa = {
  id: 'lab02/prediccion',
  titulo: 'Adivinar los saltos',
  resumen:
    'Un predictor apuesta por cada salto de un programa antes de saber qué hará, y se ve qué recuerdo le ha hecho decidirse.',
  representa: [
    'Siete predictores: tres reglas fijas, un bit y dos bits por salto, gshare y un TAGE reducido. Cada uno decide solo con lo que ha visto pasar.',
    'Las tiras salen de ejecutar programas de RISC-V. También se pueden escribir a mano o decidir salto a salto.',
    'La pila de direcciones de vuelta, con su tamaño, y lo que pasa cuando se llena.',
  ],
  omite: [
    'El tiempo que tarda en saberse el resultado. Aquí el predictor aprende de un salto antes de apostar por el siguiente, y en un núcleo real hay varias apuestas pendientes a la vez.',
    'Reconocer que una instrucción es un salto y adónde va. El buffer de destinos solo aparece para los saltos que leen su destino de un registro.',
    'Adónde van los saltos de una tira escrita a mano. Se da por hecho que todos van hacia atrás, así que la regla que solo se fija en eso apuesta siempre a que se toman.',
    'Tres detalles de TAGE: elige al azar entre dos tablas con sitio, olvida poco a poco las utilidades y desconfía de una entrada recién estrenada.',
    'El predictor de un procesador concreto. Los de verdad combinan varias ideas, y sus fabricantes cuentan solo una parte.',
  ],
  fuentes: [
    { recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar: 'págs. 19-40' },
    { recurso: 'seznec-michaud-2006-tage', lugar: 'apartado 3.2, págs. 5-8' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: 'apartado 2.8.1, págs. 21-22' },
    { recurso: 'riscv-2026-isa-spec', lugar: 'cap. 2, págs. 33-35' },
  ],
};

export const mesaDePrediccion: Mesa<
  ConfiguracionDePrediccion,
  EstadoDePrediccion,
  AccionDePrediccion,
  SucesoDePrediccion
> = {
  ficha,
  motor: motorDePrediccion,
  escenarios: escenas,
};

export default registrar(mesaDePrediccion);
