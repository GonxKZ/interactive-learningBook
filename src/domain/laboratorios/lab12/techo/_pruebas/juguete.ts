/** Una GPU de números redondos: a 1000 MHz, un ciclo es un nanosegundo. */
import { CUENTAS, TODOS, claveDe } from '../programa.ts';
import type { Maquina } from '../punto.ts';

export const JUGUETE: Maquina = {
  tejados: {
    gpu: 'GPU de juguete',
    l2: 800,
    l1: { 4: 2000, 8: 4000 },
    unidades: { float: { suma: 4000, fma: 8000 }, double: { suma: 50, fma: 100 } },
  },
  momento: { mhz: 1000, memoria: 100 },
  // Todos los programas llegan a la mitad de su techo, menos los que hacen muchas cuentas, que llegan al 80 %.
  alcanza: Object.fromEntries(
    TODOS.map((programa) => [
      claveDe(programa),
      programa.nombre === 'cuentas' && programa.cuentas === CUENTAS.at(-1) ? 0.8 : 0.5,
    ]),
  ),
};
