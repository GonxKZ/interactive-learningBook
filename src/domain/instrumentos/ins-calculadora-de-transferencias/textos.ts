/** Lo que se lee en el instrumento: tamaños, tiempos, acciones y sucesos. */
import type { Narracion } from '../../laboratorios/nucleo/motor.ts';
import { anchoDe, lotesDe } from './motor.ts';
import type { Accion, Enlace, Estado, Motivo, Suceso } from './tipos.ts';

/** Con los decimales que hagan falta, hasta un tope, y con coma. */
const conComa = (numero: number, decimales: number): string =>
  String(Math.round(numero * 10 ** decimales) / 10 ** decimales).replace('.', ',');

export function tamano(bytes: number): string {
  if (bytes < 1024) return bytes === 1 ? '1 byte' : `${bytes} bytes`;
  const escalon = Math.min(3, Math.floor(Math.log2(bytes) / 10));
  return `${conComa(bytes / 1024 ** escalon, 1)} ${['', 'KiB', 'MiB', 'GiB'][escalon] ?? ''}`;
}

export function tiempo(ns: number): string {
  let cuanto = ns;
  let unidad = 'ns';
  for (const mayor of ['µs', 'ms', 's']) {
    // Se mira ya redondeado, para no escribir «1000 µs».
    if (Math.round(cuanto * 10) / 10 < 1000) break;
    cuanto /= 1000;
    unidad = mayor;
  }
  return `${conComa(cuanto, 1)} ${unidad}`;
}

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
    case 'repartir':
      return `Reparte en lotes de ${tamano(accion.lote)}`;
    case 'cambiar-enlace':
      return `Cambia el cable por un ${nombreDelEnlace(accion.enlace)}`;
    case 'cambiar-solape':
      return accion.solapar ? 'Copia mientras calcula' : 'Copia y calcula por turnos';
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
  'ya-ha-empezado': 'Ya ha salido algún lote. Para cambiar el plan hay que volver al principio.',
  'lote-imposible': 'Un lote tiene que llevar un byte como mínimo, y no puede llevar más que el total.',
  'demasiados-lotes': 'Saldrían más de 64 lotes, y aquí no caben.',
  'ya-estaba-asi': 'Ya estaba así.',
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
    case 'repartido':
      return {
        texto:
          suceso.lotes === 1
            ? `Irá todo en un envío de ${tamano(suceso.bytes)}.`
            : `Serán ${suceso.lotes} envíos de hasta ${tamano(suceso.bytes)}.`,
        piezas: ['memoria'],
      };
    case 'otro-enlace':
      return {
        texto: `El cable es ahora un ${nombreDelEnlace(suceso.enlace)}. Da ${ancho(anchoDe(suceso.enlace))} en cada sentido.`,
        piezas: ['cable'],
      };
    case 'otro-solape':
      return {
        texto: suceso.solapar
          ? 'La tarjeta tiene ahora dos búferes. Mientras calcula con lo que hay en uno, el cable puede llenar el otro.'
          : 'La tarjeta tiene ahora un solo búfer. Hasta que no acaba con un lote, no sale el siguiente.',
        piezas: ['tarjeta'],
      };
    case 'no-procede':
      return { texto: MOTIVOS[suceso.motivo] };
  }
}
