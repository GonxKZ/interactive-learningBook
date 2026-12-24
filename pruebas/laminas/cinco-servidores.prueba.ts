/** Hay una jugada en cada mostrador, y está donde la lámina dice que espera. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cinco-servidores/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  REPOSO,
  SERVIDORES,
} from '#contenido/laminas/lam-cinco-servidores/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-cinco-servidores/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const PASOS = lamina.recorridos[0]?.pasos ?? [];
const enElPaso = (pieza: string): Estado =>
  estadoDelPaso(
    'donde-espera-la-jugada',
    PASOS.findIndex((paso) => paso.pieza === pieza),
  );
const buscar = (estado: Estado, cual: string): Solido => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
/** Si la jugada está encima de esa pieza, mirándolo desde arriba. */
const encimaDe = (estado: Estado, servidor: string, cual: string): boolean => {
  const [x, , z] = buscar(estado, `${servidor}-jugada`).en;
  const debajo = buscar(estado, cual);
  if (!('mide' in debajo)) throw new Error(`«${cual}» no tiene medidas`);
  const { en, mide } = debajo;
  return Math.abs(x - en[0]) <= mide[0] / 2 && Math.abs(z - en[2]) <= mide[2] / 2;
};
/** Los carretes que están de pie, contados por el hilo que llevan enrollado. */
const despiertos = (estado: Estado, servidor: string): number =>
  montaje(estado).solidos.filter(
    ({ id, giro }) => id.startsWith(servidor) && id.endsWith('-hilo') && (giro?.[2] ?? 0) === 0,
  ).length;

describe('en el papel', () => {
  it('los cinco son iguales por delante: tres jugadores, tres cables y tres casillas', () => {
    for (const servidor of SERVIDORES)
      for (const cosa of ['peon', 'cable', 'casilla']) {
        const suyos = montaje(REPOSO).solidos.filter(({ id }) =>
          new RegExp(`^${servidor}-${cosa}-\\d$`).test(id),
        );
        expect([servidor, cosa, suyos.length]).toEqual([servidor, cosa, 3]);
      }
  });

  it('la jugada es una en cada uno, y lo único encendido', () => {
    const encendidos = montaje(REPOSO).solidos.flatMap(({ id, luz = 0 }) => (luz > 0 ? [id] : []));
    expect(encendidos).toEqual(SERVIDORES.map((servidor) => `${servidor}-jugada`));
  });

  it('espera en la pila del suyo, en el núcleo, en su búfer, en la cola y en el núcleo', () => {
    expect(encimaDe(REPOSO, 'hilos', 'hilos-pila-1-3')).toBe(true);
    expect(encimaDe(REPOSO, 'reactor', 'reactor-casilla-1')).toBe(true);
    expect(encimaDe(REPOSO, 'proactor', 'proactor-bufer-1')).toBe(true);
    expect(encimaDe(REPOSO, 'mitades', 'mitades-cola-fondo')).toBe(true);
    expect(encimaDe(REPOSO, 'lider', 'lider-casilla-1')).toBe(true);
  });

  it('en cada servidor hay un hilo despierto, y los demás duermen', () => {
    for (const servidor of SERVIDORES)
      expect([servidor, despiertos(REPOSO, servidor)]).toEqual([servidor, 1]);
  });
});

describe('al contarlo', () => {
  it('con dos capas se levanta uno de los cuatro, y la jugada sale de la cola', () => {
    const estado = enElPaso('mitades/trabajadores');
    expect(despiertos(estado, 'mitades')).toBe(2);
    expect(encimaDe(estado, 'mitades', 'mitades-cola-fondo')).toBe(false);
  });

  it('el puesto del líder se queda vacío mientras contesta', () => {
    const lejos = (estado: Estado): number =>
      Math.abs(buscar(estado, 'lider-hilo-pie').en[0] - buscar(estado, 'lider-puesto').en[0]);
    expect(lejos(REPOSO)).toBe(0);
    expect(lejos(enElPaso('lider/puesto'))).toBeGreaterThan(3);
  });
});
