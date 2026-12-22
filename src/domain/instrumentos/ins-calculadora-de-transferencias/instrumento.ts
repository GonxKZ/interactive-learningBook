import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { iniciar, reducir, siguiente } from './motor.ts';
import { examinar, invariantes, piezas } from './piezas.ts';
import { describir, narrar, tiempo } from './textos.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

export const mesaDeTransferencias: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-calculadora-de-transferencias',
    titulo: 'Llevar datos a la tarjeta',
    resumen: 'Un cable, una tarjeta y unos lotes que hay que mandar. Se ve quién trabaja y quién espera.',
    representa: [
      'Con 16 carriles, un enlace PCIe da 15,75 GB/s en cada sentido en la tercera generación y 31,5 en la cuarta. Con menos carriles, la parte que toca.',
      'Cada envío paga una cantidad fija, lleve lo que lleve.',
      'Con dos búferes, la tarjeta calcula con un lote mientras llega el siguiente. Un búfer no se vuelve a llenar hasta que se acaba con lo que tiene.',
    ],
    omite: [
      'Las cabeceras de los paquetes y lo demás que gasta el enlace. Donde caben 15,75 GB/s, NVIDIA cuenta con unos 12.',
      'Los 5 µs de arranque son una cifra redonda. En el ordenador donde se escribe este libro, una copia de unos pocos bytes cuesta entre 4 y 7, y en el tuyo hay que medirla.',
      'El ritmo de cálculo está elegido para que se vea el efecto. Depende de lo que haga el programa con cada byte.',
      'Aquí un envío no se empieza a preparar hasta que acaba el anterior. Si un programa deja varios en cola, parte de ese trabajo se hace mientras viaja otro, y muchos envíos pequeños salen menos caros que aquí.',
      'La tarjeta también puede leer la memoria del procesador mientras calcula, sin copiarla antes. Cada una de esas lecturas cruza el cable.',
      'Los datos salen de memoria fijada. Con memoria corriente habría una copia más, y trabajaría el procesador.',
      'Traer los resultados de vuelta. El enlace va en los dos sentidos, así que podría hacerse a la vez.',
      'Que el programa del procesador llegue tarde a mandar el lote siguiente.',
    ],
    fuentes: [
      { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'pp. 17 y 53' },
      { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1, pp. 31-34' },
    ],
  },
  motor: {
    id: 'ins-calculadora-de-transferencias',
    iniciar,
    reducir,
    siguiente,
    describir,
    reloj: { momento: ({ momento }) => momento, describir: tiempo },
    narrar,
    piezas,
    examinar,
    invariantes,
  },
  escenarios: escenas,
};

export default registrar(mesaDeTransferencias);
