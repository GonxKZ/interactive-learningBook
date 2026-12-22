import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-maquina-de-turing/lamina.ts';
import {
  CASILLAS,
  estadoDelPaso,
  montaje,
  PASOS,
  trasDar,
} from '#contenido/laminas/lam-maquina-de-turing/montaje.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';
import { cabeEnSuDibujo, correspondeALaLamina, encendidas, losTextosCaben } from './montajes.ts';

const TODOS = Array.from({ length: PASOS + 1 }, (_, paso) => paso);

const enLaCinta = ({ solidos }: Montaje): string =>
  Array.from(
    { length: CASILLAS },
    (_, i) => solidos.find(({ id }) => id === `casilla-${i}`)?.impresos?.[0]?.texto ?? '_',
  ).join(' ');

const sitioDe = ({ solidos }: Montaje, id: string): number =>
  solidos.find((solido) => solido.id === id)?.en[0] ?? NaN;

describe('la máquina de Turing', () => {
  it('en ocho pasos escribe lo que cuenta el recorrido de la lámina', () => {
    expect(enLaCinta(montaje({ paso: 0 }))).toBe('_ _ _ _ _ _ _ _ _ _ _');
    expect(enLaCinta(montaje({ paso: 4 }))).toBe('0 _ 1 _ _ _ _ _ _ _ _');
    expect(enLaCinta(montaje({ paso: 8 }))).toBe('0 _ 1 _ 0 _ 1 _ _ _ _');
  });

  it('en cada paso del recorrido, la cinta y la letra son las que se cuentan', () => {
    const pasos = lamina.recorridos.find(({ id }) => id === 'ocho-pasos')?.pasos ?? [];
    expect(pasos).toHaveLength(10);
    expect(estadoDelPaso('ocho-pasos', 9)).toEqual({ paso: 8, comparando: true });
    expect(new Set(pasos.map((_, i) => JSON.stringify(montaje(estadoDelPaso('ocho-pasos', i))))).size).toBe(
      10,
    );
    expect(() => estadoDelPaso('ocho-pasos', 10)).toThrow('no conoce el paso 11');
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
    for (const [i, { texto }] of pasos.entries()) {
      const suyo = montaje(estadoDelPaso('ocho-pasos', i));
      const cinta = /En la cinta pone (.+)\.$/u.exec(texto)?.[1];
      if (cinta !== undefined) expect(enLaCinta(suyo).startsWith(cinta)).toBe(true);
      const letra = /(?:pasa a|vuelve a|la letra es) ([bcef])\b/u.exec(texto)?.[1];
      if (letra !== undefined) expect(trasDar(estadoDelPaso('ocho-pasos', i)).estado).toBe(letra);
    }
  });

  it('la cabeza está siempre encima de su casilla', () => {
    for (const paso of TODOS) {
      const suyo = montaje({ paso });
      expect(sitioDe(suyo, 'techo')).toBe(sitioDe(suyo, `casilla-${paso}`));
    }
  });

  it('enciende la fila que se ha seguido, la cifra recién escrita y, con menos luz, lo que se mira para elegirla', () => {
    expect(encendidas(montaje({ paso: 0 }))).toEqual(['tabla/b']);
    expect(encendidas(montaje({ paso: 0 }), 0.3)).toEqual(['cabeza/lee', 'estado', 'tabla/b']);
    expect(encendidas(montaje({ paso: 1 }))).toEqual(['cinta/cifra', 'tabla/b']);
    expect(encendidas(montaje({ paso: 2 }))).toEqual(['tabla/c']);
  });

  it('en cada paso del recorrido está encendida la pieza de la que se habla, y ninguna otra fila', () => {
    const pasos = lamina.recorridos.find(({ id }) => id === 'ocho-pasos')?.pasos ?? [];
    for (const [i, { pieza }] of pasos.entries()) {
      const luces = encendidas(montaje(estadoDelPaso('ocho-pasos', i)), i === 0 ? 0.6 : 1);
      expect(luces).toContain(pieza);
      const filas = luces.filter((una) => una.startsWith('tabla/'));
      expect(filas).toEqual(i === 0 ? ['tabla/b'] : pieza.startsWith('tabla/') ? [pieza] : []);
    }
  });

  it('la ficha dice lo mismo que se ve', () => {
    for (const paso of TODOS) {
      const suyo = montaje({ paso });
      const ficha = suyo.solidos.find(({ id }) => id === 'ficha');
      const { estado, cabeza } = trasDar({ paso });
      expect(ficha?.forma === 'hoja' ? ficha.hoja.impresos?.map(({ texto }) => texto) : []).toEqual([
        enLaCinta(suyo),
        `letra ${estado}, cabeza en la casilla ${cabeza}`,
      ]);
    }
  });

  it.each([-3, 0.5, 40])(
    'un paso que no existe, como %d, se queda en el más cercano que se puede dibujar',
    (paso) => {
      const { cabeza } = trasDar({ paso });
      expect(cabeza).toBe(paso > PASOS ? PASOS : 0);
    },
  );

  it('en todos los pasos tiene todas las piezas de la lámina y cabe entera', () => {
    for (const paso of TODOS) {
      correspondeALaLamina(montaje({ paso }), lamina);
      cabeEnSuDibujo(montaje({ paso }));
      losTextosCaben(montaje({ paso }));
    }
  });
});
