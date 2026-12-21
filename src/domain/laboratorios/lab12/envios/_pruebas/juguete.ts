/**
 * Una máquina de juguete con números redondos, para que las pruebas se puedan comprobar a mano. No se
 * parece a ninguna GPU: las cifras de verdad están en `medidas.ts`.
 *
 * Copiar `b` bytes cuesta 1000 + b/10 ns; el cálculo ligero, 1000 + b/100; el pesado, 1000 + b/5.
 */
import type { MedidasDeEnvios } from '../maquina.ts';
import type { Plan } from '../programa.ts';

const recta = (fijo: number, porByte: number) => ({ bytes: [0, 1_000_000], ns: [fijo, fijo + porByte * 1_000_000] });

export const JUGUETE: MedidasDeEnvios = {
  gpu: 'GPU de juguete',
  cuda: '0.0',
  motoresDeCopia: 2,
  llamadas: { copia: 2000, lanzamiento: 2000, evento: 1000, sincronizar: 200 },
  arranque: { ida: 1000, calculo: 1000, vuelta: 1000 },
  traspaso: { 'ida-calculo': 5000, 'calculo-vuelta': 3000, 'vuelta-ida': 7000 },
  aviso: { stream: 2000, evento: 4000, todo: 3000 },
  ida: recta(1000, 0.1),
  vuelta: recta(1000, 0.1),
  paginable: {
    ida: { gpu: recta(2000, 0.15), vuelve: recta(1000, 0.14) },
    vuelta: { gpu: recta(2000, 0.16), vuelve: recta(2000, 0.16) },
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
