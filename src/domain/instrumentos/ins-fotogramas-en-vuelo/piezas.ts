/** Lo que el lector puede señalar: las dos máquinas, los fotogramas en vuelo y las tres cuentas de la tabla. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { medidas, volando } from './motor.ts';
import type { Estado } from './motor.ts';

export const piezas = (): readonly IdPieza[] => ['cpu', 'gpu', 'vuelo', 'ritmo', 'tarda', 'parada'];

type Suya = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'>;

function maquina({ fotogramas, ahora, configuracion }: Estado, cual: 'cpu' | 'gpu'): Suya {
  const [desde, hasta] = cual === 'cpu' ? (['empieza', 'listo'] as const) : (['dibuja', 'acaba'] as const);
  const entreManos = fotogramas.find((uno) => ahora !== null && uno[desde] <= ahora && uno[hasta] > ahora);
  const atasco = cual === 'cpu' && configuracion.tropieza ? ', menos con el quinto, que le lleva 24' : '';
  const cuanto = `Tarda ${String(configuracion[cual])} ms con cada fotograma${atasco}.`;
  return {
    nombre: cual === 'cpu' ? 'La CPU' : 'La GPU',
    valor: entreManos === undefined ? 'parada' : `con el ${String(entreManos.numero)}`,
    explicacion:
      cual === 'cpu'
        ? `Prepara las órdenes de dibujo. ${cuanto}`
        : `Dibuja lo que le ha dejado listo la CPU, por orden. ${cuanto}`,
  };
}

const EXPLICACIONES = {
  ritmo: ['Cada cuánto', 'Lo que ha pasado entre los dos últimos que han salido.'],
  tarda: [
    'De punta a punta',
    'Del último que ha salido, desde que la CPU lo empezó. Es lo que tarda en verse lo que se hace en el mando.',
  ],
  parada: [
    'GPU parada',
    'De lo que va del penúltimo al último, la parte en la que la GPU no ha tenido nada que hacer.',
  ],
} as const;

function cuenta(estado: Estado, cual: 'ritmo' | 'tarda' | 'parada'): Suya {
  const suyas = medidas(estado);
  const [nombre, explicacion] = EXPLICACIONES[cual];
  const unidad = cual === 'parada' ? '%' : 'ms';
  return {
    nombre,
    valor: suyas === null ? 'sin medir' : `${numeroEscrito(suyas[cual])} ${unidad}`,
    explicacion,
  };
}

function enVuelo(estado: Estado): Suya {
  const vuelan = volando(estado).map(({ numero }) => String(numero));
  const { enVuelo: tope } = estado.configuracion;
  return {
    nombre: 'En vuelo',
    valor: vuelan.length === 0 ? 'ninguno' : vuelan.join(', '),
    explicacion: `Los que están empezados y sin acabar. Se permite${tope === 1 ? ' uno' : `n ${String(tope)}`}. Hay una copia de los datos por hueco, y el ${String(tope + 1)} usa la que dejó el 1.`,
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const ficha = ((): Suya | null => {
    switch (id) {
      case 'cpu':
      case 'gpu':
        return maquina(estado, id);
      case 'ritmo':
      case 'tarda':
      case 'parada':
        return cuenta(estado, id);
      case 'vuelo':
        return enVuelo(estado);
      default:
        return null;
    }
  })();
  return ficha === null ? null : { id, padre: null, ...ficha, partes: [], relaciones: [] };
}
