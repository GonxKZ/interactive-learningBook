/**
 * Cómo se escriben las cifras que enseñan las mesas del laboratorio 12: con coma decimal, los millares
 * separados por un espacio fino a partir de cinco cifras y la unidad pegada al número por otro espacio
 * fino que no parte la línea. Así un tiempo, un tamaño o un caudal se leen igual en todas las mesas.
 */

/** Espacio fino que no parte la línea. */
const FINO = ' ';

function agrupar(entera: string): string {
  if (entera.length < 5) return entera;
  return entera.replace(/\B(?=(\d{3})+(?!\d))/gu, FINO);
}

/** Un número con coma decimal y los decimales pedidos. */
export function decimal(valor: number, decimales: number): string {
  const redondeado = Number(valor.toFixed(decimales));
  const [entera = '0', fraccion] = Math.abs(redondeado).toFixed(decimales).split('.');
  const signo = redondeado < 0 ? '−' : '';
  return `${signo}${agrupar(entera)}${fraccion === undefined ? '' : `,${fraccion}`}`;
}

/** Tres cifras significativas como mucho, sin pasar de los decimales que tenga sentido dar. */
function significativas(valor: number): string {
  if (valor >= 100) return decimal(valor, 0);
  if (valor >= 10) return decimal(valor, 1);
  return decimal(valor, 2);
}

/** Un intervalo de tiempo dado en nanosegundos: «850 ns», «12,5 µs», «1,25 ms», «1,23 s». */
export function tiempo(ns: number): string {
  if (ns === 0) return `0${FINO}µs`;
  if (ns < 1000) return `${decimal(ns, 0)}${FINO}ns`;
  if (ns < 1e6) return `${ns < 1e5 ? decimal(ns / 1e3, 1) : decimal(ns / 1e3, 0)}${FINO}µs`;
  if (ns < 1e9) return `${significativas(ns / 1e6)}${FINO}ms`;
  return `${significativas(ns / 1e9)}${FINO}s`;
}

/** «1,50» se queda en «1,5» y «2,00» en «2». */
function sinCerosFinales(texto: string): string {
  return texto.includes(',') ? texto.replace(/0+$/u, '').replace(/,$/u, '') : texto;
}

const UNIDADES_BINARIAS = [
  ['GiB', 2 ** 30],
  ['MiB', 2 ** 20],
  ['KiB', 2 ** 10],
] as const;

/** Un tamaño en bytes, con la unidad binaria exacta si es un múltiplo de ella: «16 MiB», «1,5 MiB». */
export function bytes(cantidad: number): string {
  for (const [unidad, tamano] of UNIDADES_BINARIAS) {
    if (cantidad >= tamano) {
      const enUnidades = cantidad / tamano;
      return `${sinCerosFinales(significativas(enUnidades))}${FINO}${unidad}`;
    }
  }
  return `${decimal(cantidad, 0)}${FINO}B`;
}

/** Un caudal dado en bytes por nanosegundo, que son gigabytes por segundo: «13,4 GB/s», «10,6 TB/s». */
export function caudal(bytesPorNs: number): string {
  if (bytesPorNs >= 1000) return `${significativas(bytesPorNs / 1000)}${FINO}TB/s`;
  return `${bytesPorNs >= 100 ? decimal(bytesPorNs, 0) : decimal(bytesPorNs, 1)}${FINO}GB/s`;
}

/** Operaciones por nanosegundo, que son miles de millones por segundo: «437 GFLOP/s», «20,6 TFLOP/s». */
export function operaciones(porNs: number): string {
  if (porNs >= 1000) return `${significativas(porNs / 1000)}${FINO}TFLOP/s`;
  return `${porNs === 0 ? '0' : significativas(porNs)}${FINO}GFLOP/s`;
}

/** Una fracción entre 0 y 1 como porcentaje entero: «17 %». */
export function porcentaje(fraccion: number): string {
  return `${decimal(fraccion * 100, 0)}${FINO}%`;
}
