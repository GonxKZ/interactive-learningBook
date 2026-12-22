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
      'Un carril lleva 8000 millones de bits por segundo en la tercera generación de PCIe y 16 000 en la cuarta. De cada 130, 128 son datos.',
      'Cada envío paga una cantidad fija, lleve lo que lleve.',
      'Con dos búferes, la tarjeta calcula con un lote mientras llega el siguiente. Un búfer no se vuelve a llenar hasta que se acaba con lo que tiene.',
    ],
    omite: [
      'Las cabeceras de los paquetes. Un programa de verdad se queda en unas tres cuartas partes del máximo, o algo más.',
      'Los 10 µs de arranque y el ritmo de cálculo están elegidos para que se vea el efecto. Los de cada ordenador hay que medirlos.',
      'Los datos salen de memoria fijada. Con memoria corriente habría una copia más, y trabajaría el procesador.',
      'Traer los resultados de vuelta. El enlace va en los dos sentidos, así que podría hacerse a la vez.',
      'Que el programa del procesador llegue tarde a mandar el lote siguiente.',
    ],
    fuentes: [
      { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'pp. 17 y 53' },
      { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1, pp. 31-33' },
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
