/** Mesa de las teselas: cuántos viajes hacen falta para multiplicar dos matrices que no caben donde se trabaja. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { NORMAL, TEJADOS } from '../techo/medidas.ts';
import { ESCENAS } from './escenas.ts';
import type { AccionDeTeselas, Tarjeta } from './montaje.ts';
import { motorDeTeselas } from './motor.ts';
import type { ConfiguracionDeTeselas, EstadoDeTeselas } from './motor.ts';
import type { SucesoDeTeselas } from './textos.ts';

/** La GPU de la máquina del libro, tal como se midió para la mesa `techo`. */
const TARJETA: Tarjeta = {
  memoria: NORMAL.memoria,
  unidades: (TEJADOS.unidades.float.fma * NORMAL.mhz) / 1000,
};

export const mesaDeTeselas: Mesa<ConfiguracionDeTeselas, EstadoDeTeselas, AccionDeTeselas, SucesoDeTeselas> =
  {
    ficha: {
      id: 'lab12/teselas',
      titulo: 'Una mesa pequeña para dos matrices grandes',
      resumen:
        'Se multiplican dos matrices que no caben donde se trabaja, y se cuentan los viajes al estante con cada tamaño de tesela.',
      representa: [
        'Una memoria pequeña y rápida, la mesa, y otra grande y lejana, el estante. Las cuentas solo se pueden hacer con lo que hay en la mesa.',
        'Cuando no queda sitio, sale el número que lleva más tiempo sin usarse. Los que han cambiado se devuelven y los demás se olvidan.',
        'El mínimo de viajes de un producto de matrices, con la idea de Hong y Kung: repartir el trabajo en ratos y ver cuántas cuentas caben en cada uno. Vale para cualquier orden de las mismas cuentas.',
        'La atención se calcula con números de verdad, y las dos maneras de hacerla se comparan.',
      ],
      omite: [
        'Los números viajan de uno en uno. Una caché los trae por líneas y la memoria de la GPU, por grupos de 32 bytes.',
        'No hay tiempos: se cuentan viajes. Cuánto tarda cada programa en la GPU se ve en la mesa `techo`.',
        'Las matrices son de 24 × 24 para poder seguirlas. En la mesa `techo` las medidas son de 8192 × 8192.',
        'El algoritmo de Strassen hace menos cuentas y no entra en este mínimo.',
      ],
      fuentes: [
        {
          recurso: 'demaine-2002-cache-oblivious',
          lugar: 'p. 12 del PDF: la cota de Hong y Kung para el producto de matrices',
        },
        { recurso: 'goto-vandegeijn-2008-gemm', lugar: '§4: qué tesela conviene dejar quieta' },
        {
          recurso: '17-2022-dao-flashattention',
          lugar: '§3.2, teorema 2 y proposición 3, p. 6 del PDF',
        },
      ],
    },
    motor: motorDeTeselas(TARJETA),
    escenarios: ESCENAS,
  };

export default registrar(mesaDeTeselas);
