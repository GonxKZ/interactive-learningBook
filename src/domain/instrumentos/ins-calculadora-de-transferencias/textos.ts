/** Lo que se lee en el instrumento: tamaños, tiempos, acciones y sucesos. */
import type { Narracion } from '../../laboratorios/nucleo/motor.ts';
import { lotesDe } from './motor.ts';
import type { Accion, Enlace, Estado, Motivo, Suceso } from './tipos.ts';

/** Con los decimales que hagan falta, hasta un tope, y con coma. */
const conComa = (numero: number, decimales: number): string =>
  String(Math.round(numero * 10 ** decimales) / 10 ** decimales).replace('.', ',');

/** En la unidad en la que se lee mejor, que es `salto` veces la anterior. Con dos decimales si no llega a diez. */
function conUnidad(numero: number, menor: string, mayores: readonly string[], salto: number): string {
  let cuanto = numero;
  let unidad = menor;
  for (const mayor of mayores) {
    // Se mira ya redondeado, para no escribir «1000 µs» ni «1024 KiB».
    if (Math.round(cuanto * 10) / 10 < salto) break;
    cuanto /= salto;
    unidad = mayor;
  }
  return `${conComa(cuanto, cuanto < 10 ? 2 : 1)} ${unidad}`;
}

export const tamano = (bytes: number): string =>
  conUnidad(bytes, bytes === 1 ? 'byte' : 'bytes', ['KiB', 'MiB', 'GiB'], 1024);

export const tiempo = (ns: number): string => conUnidad(ns, 'ns', ['µs', 'ms', 's'], 1000);

export const ancho = (bytesPorNs: number): string => `${conComa(bytesPorNs, 2)} GB/s`;

export const nombreDelEnlace = ({ generacion, carriles }: Enlace): string =>
  `PCIe ${generacion}.0 de ${carriles} ${carriles === 1 ? 'carril' : 'carriles'}`;

function describirEspera({ copiando, calculando }: Estado): string {
  if (copiando !== null && copiando.acaba <= (calculando?.acaba ?? Infinity)) {
    return `Espera a que llegue el lote ${copiando.lote}`;
  }
  return calculando === null ? 'Espera' : `Espera a que acabe el cálculo con el lote ${calculando.lote}`;
}

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'copiar':
      return lotesDe(estado.configuracion) === 1 ? 'Lo manda todo' : `Manda el lote ${estado.copiados + 1}`;
    case 'calcular':
      return `Calcula con el lote ${estado.calculados + 1}`;
    case 'esperar':
      return describirEspera(estado);
  }
}

const cuantosQuedan = (quedan: number): string => {
  if (quedan === 0) return ', que era el último.';
  return quedan === 1 ? '. Queda uno por mandar.' : `. Quedan ${quedan} por mandar.`;
};

const MOTIVOS: Readonly<Record<Motivo, string>> = {
  'cable-ocupado': 'El cable está ocupado con otro lote.',
  'no-quedan-lotes': 'Ya han salido todos los lotes.',
  'sin-bufer':
    'No hay sitio en la tarjeta. Hasta que acabe el cálculo con alguno de los lotes que tiene, no puede llegar otro.',
  'tarjeta-ocupada': 'La tarjeta está calculando con otro lote.',
  'no-ha-llegado': 'No hay ningún lote en la tarjeta con el que calcular.',
  'solo-llevar': 'En esta escena no se calcula nada. Solo se mide lo que tardan en llegar los datos.',
  'nada-en-marcha': 'No hay nada en marcha que esperar.',
};

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'sale': {
      const { lote, bytes, arranque, viaje } = suceso;
      const caro = arranque > viaje ? ' Se va más en empezar que en el cable.' : '';
      return {
        texto: `Sale el lote ${lote}, de ${tamano(bytes)}. Ponerlo en marcha cuesta ${tiempo(arranque)}, y el viaje, ${tiempo(viaje)}.${caro}`,
        piezas: ['memoria', 'cable', `lote-${lote}`],
      };
    }
    case 'llega':
      return {
        texto: `Llega el lote ${suceso.lote}${cuantosQuedan(suceso.quedan)}`,
        piezas: ['cable', `lote-${suceso.lote}`],
      };
    case 'empieza-el-calculo':
      return {
        texto: `La tarjeta se pone con el lote ${suceso.lote}. Tardará ${tiempo(suceso.dura)}.`,
        piezas: ['calculo', `lote-${suceso.lote}`],
      };
    case 'calculado':
      return {
        texto: `Acaba el cálculo con el lote ${suceso.lote}, y el búfer ${suceso.bufer} queda libre.`,
        piezas: ['calculo', `bufer-${suceso.bufer}`, `lote-${suceso.lote}`],
      };
    case 'no-procede':
      return { texto: MOTIVOS[suceso.motivo] };
  }
}
