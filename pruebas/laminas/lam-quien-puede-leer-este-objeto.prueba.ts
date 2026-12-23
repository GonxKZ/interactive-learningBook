import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-quien-puede-leer-este-objeto/lamina.ts';
import {
  caminoDe,
  estadoDelPaso,
  REPOSO,
  LECTORES,
  montaje,
  PASO,
  sitioDe,
  VENTANAS,
} from '#contenido/laminas/lam-quien-puede-leer-este-objeto/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-quien-puede-leer-este-objeto/montaje.ts';
import { encimadas, letrasQueSeSalen, piezasDibujadas } from './solidos.ts';

const NORMAS = ['c', 'cpp'] as const;
const ESTADOS: readonly Estado[] = NORMAS.flatMap((norma) => [
  { ...REPOSO, norma, sinLista: true },
  { ...REPOSO, norma },
  ...LECTORES.flatMap((lector) => [0, 0.5, 1].map((llegada) => ({ norma, lector, llegada }))),
]);

/** Dónde está el ojo, según la pose del montaje. */
function ojoDe({ pose }: ReturnType<typeof montaje>): readonly [number, number, number] {
  const [giro, alto] = [pose.grados, pose.altura].map((grados) => (grados * Math.PI) / 180);
  if (giro === undefined || alto === undefined) throw new Error('Falta la pose');
  const [x, y, z] = pose.mira;
  const plano = pose.distancia * Math.cos(alto);
  return [x + plano * Math.sin(giro), y + pose.distancia * Math.sin(alto), z + plano * Math.cos(giro)];
}

describe('el montaje del objeto y la lista', () => {
  it.each(ESTADOS)('dibuja todas las piezas, sin repetir ni encimar sólidos: %j', (estado) => {
    const { solidos } = montaje(estado);
    expect([...piezasDibujadas(solidos)].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
    expect(encimadas(solidos)).toEqual([]);
    expect(letrasQueSeSalen(solidos)).toEqual([]);
  });

  it('la hoja que está de pie no tapa ni los bytes ni la etiqueta', () => {
    const dibujo = montaje(REPOSO);
    const ojo = ojoDe(dibujo);
    const hoja = dibujo.solidos.find(({ id }) => id === 'lista-c');
    if (hoja?.forma !== 'hoja') throw new Error('Falta la hoja');
    const borde = Math.max(...hoja.hoja.contorno.map(([, z]) => -z));
    const mirados = dibujo.solidos.filter(({ id }) => id.startsWith('byte-') || id === 'etiqueta');
    expect(mirados).toHaveLength(5);
    for (const { id, en } of mirados) {
      // Por dónde cruza el plano de la hoja la línea que va del pie de la pieza al ojo.
      const cuanto = (0 - en[2]) / (ojo[2] - en[2]);
      expect(en[1] + (ojo[1] - en[1]) * cuanto, id).toBeGreaterThan(borde);
    }
  });

  it('cada letrero cabe en su papel', () => {
    const salidos = ESTADOS.flatMap((estado) =>
      montaje(estado).solidos.flatMap((solido) => {
        if (solido.forma !== 'hoja') return [];
        const equis = solido.hoja.contorno.map(([x]) => x);
        const ancho = Math.max(...equis) - Math.min(...equis);
        const impresos = 'impresos' in solido.hoja ? solido.hoja.impresos : [];
        // Una letra ocupa algo más de media vez su cuerpo.
        return impresos.flatMap(({ texto, cuerpo }) => (texto.length * cuerpo * 0.52 > ancho ? [texto] : []));
      }),
    );
    expect(salidos).toEqual([]);
  });

  it('el hilo de la tarjeta que no pasa va por debajo de ella', () => {
    for (const [norma, lector] of [
      ['c', 'lee-float'],
      ['cpp', 'lee-caja'],
    ] as const) {
      const { solidos } = montaje({ norma, lector, llegada: 1 });
      const tarjeta = solidos.find(({ id }) => id === lector);
      const hilo = solidos.find(({ id }) => id === `hilo-${lector}-0`);
      if (tarjeta?.forma !== 'hoja' || !('giro' in tarjeta) || hilo?.forma !== 'hilo')
        throw new Error('Falta la tarjeta o su hilo');
      const inclinada = (tarjeta.giro[0] * Math.PI) / 180;
      const [abajo, delante] = [0.9 * Math.sin(inclinada), 0.9 * Math.cos(inclinada)];
      const parte = (hilo.en[2] - tarjeta.en[2] - delante) / (hilo.en[2] - hilo.hasta[2]);
      expect(hilo.en[1] + (hilo.hasta[1] - hilo.en[1]) * parte).toBeLessThan(tarjeta.en[1] - abajo);
    }
  });

  it('al separar las piezas no se mueve nada que tenga un hilo atado', () => {
    const atados = montaje(REPOSO).solidos.filter(
      ({ id, pieza, forma }) =>
        id === 'bandeja' ||
        id === 'lista-c' ||
        (forma === 'hoja' && (id === 'etiqueta' || LECTORES.some((lector) => lector === pieza))),
    );
    expect(atados).toHaveLength(LECTORES.length + 3);
    expect(atados.filter((solido) => 'aparte' in solido)).toEqual([]);
  });
});

describe('cada paso enseña lo que cuenta', () => {
  it('antes de poner la lista, las dos hojas están tumbadas y no hay hilos en el aire', () => {
    for (const paso of [0, 1, 2]) {
      const { solidos } = montaje(estadoDelPaso('desmontar', paso));
      const hojas = solidos.filter(({ id }) => id === 'lista-c' || id === 'lista-cpp');
      expect(hojas.map((hoja) => ('giro' in hoja ? hoja.giro : null))).toEqual([
        [0, 0, 0],
        [0, 0, 0],
      ]);
      expect(new Set(hojas.map(({ en }) => en[1])).size).toBe(2);
      expect(solidos.filter(({ id }) => id.startsWith('hilo-lee-'))).toEqual([]);
    }
  });

  it('`unsigned` llega al objeto y `float` se queda delante del cartón', () => {
    expect(estadoDelPaso('como-unsigned', 3)).toEqual({ norma: 'c', lector: 'lee-unsigned', llegada: 1 });
    expect(PASO['lee-unsigned'].c).not.toBeNull();
    expect(estadoDelPaso('como-float', 2)).toEqual({ norma: 'c', lector: 'lee-float', llegada: 1 });
    expect(PASO['lee-float'].c).toBeNull();
  });

  it('un recorrido o un paso que no existen son un error', () => {
    expect(() => estadoDelPaso('otro', 0)).toThrow(RangeError);
    for (const { id, pasos } of lamina.recorridos)
      expect(() => estadoDelPaso(id, pasos.length)).toThrow(RangeError);
  });
});

describe('el camino de cada tarjeta', () => {
  it.each(NORMAS)(
    'en %s, la que cabe cruza su ventana y llega al objeto, y la que no se queda delante',
    (norma) => {
      for (const lector of LECTORES) {
        const camino = caminoDe(lector, norma);
        const ventana = VENTANAS[norma].find(({ id }) => id === PASO[lector][norma]);
        expect(camino).toHaveLength(ventana === undefined ? 2 : 3);
        expect(sitioDe(lector, norma, 0)).toEqual(camino[0]);
        expect(sitioDe(lector, norma, 1).map((eje) => Math.round(eje * 100))).toEqual(
          camino.at(-1)?.map((eje) => Math.round(eje * 100)),
        );
        if (ventana !== undefined) expect(sitioDe(lector, norma, 0.5)[0]).toBeCloseTo(ventana.x);
        else {
          const [x, , z] = sitioDe(lector, norma, 1);
          expect(z).toBeGreaterThan(1.5);
          // Su hilo acaba en el cartón y no en una ventana, que mide 3,2.
          for (const { x: centro } of VENTANAS[norma]) expect(Math.abs(x - centro)).toBeGreaterThan(1.6);
        }
      }
    },
  );
});
