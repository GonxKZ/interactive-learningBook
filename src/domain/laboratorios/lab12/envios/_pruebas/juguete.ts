/**
 * Una máquina de juguete con números redondos, para que las pruebas se puedan comprobar a mano. No se
 * parece a ninguna GPU: las cifras de verdad están en `medidas.ts`.
 *
 * Copiar `b` bytes cuesta 1000 + b/10 ns; el cálculo ligero, 1000 + b/100; el pesado, 1000 + b/5. La copia
 * escondida va en tramos de 10 000 bytes por dos búferes, y el procesador tarda b/20 en llenar uno y b/10
 * en vaciarlo.
 */
import type { MedidasDeEnvios } from '../maquina.ts';
import type { Plan } from '../programa.ts';

const recta = (fijo: number, porByte: number) => ({
  bytes: [0, 1_000_000],
  ns: [fijo, fijo + porByte * 1_000_000],
});

export const JUGUETE: MedidasDeEnvios = {
  gpu: 'GPU de juguete',
  mhz: 1000,
  llamadas: { copia: 2000, lanzamiento: 2000, evento: 1000, sincronizar: 200 },
  arranque: { ida: 1000, calculo: 1000, vuelta: 1000 },
  traspaso: { 'ida-calculo': 5000, 'calculo-vuelta': 3000, 'vuelta-ida': 7000 },
  aviso: { stream: 2000, evento: 4000, todo: 3000 },
  ida: recta(1000, 0.1),
  vuelta: recta(1000, 0.1),
  escondida: {
    tramo: 10_000,
    buferes: 2,
    llenar: recta(0, 0.05),
    vaciar: recta(0, 0.1),
    hueco: { ida: 100, vuelta: 100 },
  },
  calculo: { ligero: recta(1000, 0.01), pesado: recta(1000, 0.2) },
  vueltasDelCalculo: { ligero: 16, pesado: 2048 },
  usar: recta(100, 0.1),
  aLaVez: { ida: 1, vuelta: 0.5 },
};

export const plan = (cambios: Partial<Plan> = {}): Plan => ({
  memoria: 'fijada',
  bytes: 10_000,
  trozos: 1,
  streams: [1],
  calculo: 'ligero',
  espera: 'al-final',
  usar: false,
  ...cambios,
});
