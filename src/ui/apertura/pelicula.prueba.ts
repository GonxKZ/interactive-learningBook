import { describe, expect, it } from 'vitest';
import { enReposo, LADO, LETRA as LA_H } from '#contenido/laminas/lam-organizacion-de-la-dram/solidos.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import { VASO_EN } from './bajada.ts';
import { desdeNivel } from './descenso.ts';
import { LETRA } from './montajes/ordenador.ts';
import { NOMBRES } from './nombres.ts';
import {
  A_DOBLE_PAGINA,
  cuadro,
  EN_EL_AIRE,
  ESCALERA,
  LAMINA,
  LAMINA_DE_PIE,
  NIVEL,
  rodar,
  T,
} from './pelicula.ts';

const enLaMesa = (t: number): ReturnType<typeof desdeNivel> =>
  desdeNivel(ESCALERA, cuadro(t).camara, NIVEL.ordenador);

describe('la película', () => {
  it.each([
    ['empieza', 0],
    ['acaba', T.fin],
  ])('%s siendo el dibujo de la página: misma mirada, en tinta y sin despegar', (_, t) => {
    const { materia, levanta, corte } = cuadro(t);
    expect({ materia, levanta, corte }).toEqual({ materia: 0, levanta: 0, corte: 0 });
    const mirada = enLaMesa(t);
    LAMINA.mira.forEach((n, i) => {
      expect(mirada.mira[i]).toBeCloseTo(n, 3);
    });
    expect(mirada.distancia).toBeCloseTo(LAMINA.distancia, 3);
    expect(mirada.grados).toBeCloseTo(LAMINA.grados, 3);
    expect(mirada.altura).toBeCloseTo(LAMINA.altura, 3);
  });

  it('donde se puede parar, llena la página y no deja ver lo que hay debajo', () => {
    const [desde, hasta] = EN_EL_AIRE;
    for (const t of [desde, (desde + hasta) / 2, hasta]) {
      const { levanta, materia } = cuadro(t);
      expect(levanta).toBe(1);
      if (t < T.sube) expect(materia).toBe(1);
    }
    expect(cuadro(desde - 0.3).levanta).toBeLessThan(1);
    expect(cuadro(hasta + 0.3).levanta).toBeLessThan(1);
  });

  it('se puede pedir cualquier instante en cualquier orden', () => {
    const antes = cuadro(11);
    cuadro(25);
    cuadro(3);
    expect(cuadro(11).camara).toEqual(antes.camara);
    expect(cuadro(11).ancho).toBe(antes.ancho);
  });

  it('lo que está quieto es la misma lista en cada imagen, y así el motor no la repasa', () => {
    const quietas = [NIVEL.sala, NIVEL.ordenador, NIVEL.placa];
    const listas = (t: number): readonly unknown[] =>
      niveles(cuadro(t).montaje)
        .filter((_, cual) => quietas.some((quieta) => quieta === cual))
        .map(({ solidos }) => solidos);
    // Dentro del chip se mueve la memoria, y la placa y el ordenador esperan.
    for (const t of [9.5, 13, 20, 24]) {
      const antes = listas(t);
      expect(antes).toHaveLength(3);
      for (const [cual, lista] of listas(t + 1 / 60).entries())
        expect(lista, `nivel ${cual}`).toBe(antes[cual]);
    }
    // Y cuando algo cambia, la lista es otra.
    expect(listas(0.5)[1]).not.toBe(listas(0.6)[1]);
    expect(listas(5)[2]).not.toBe(listas(5.1)[2]);
  });

  it('mientras se miran los vasos, cada uno de los ocho de la H lleva al pie su cifra', () => {
    const chapas = (t: number) =>
      niveles(cuadro(t).montaje)
        .flatMap(({ solidos }) => solidos)
        .filter(({ id }) => id.startsWith('cifra-'));
    const { carga } = enReposo();
    for (const t of [10.4, 11, 12, 19.9, 21.5]) {
      const cifras = chapas(t).map(({ impresos }) => impresos?.[0]?.texto);
      expect(Number.parseInt(cifras.join(''), 2), `segundo ${t}`).toBe('H'.codePointAt(0));
      const llenos = cifras.map((_, i) => (carga[LA_H.fila * LADO + LA_H.columna + i] ?? 0) > 0);
      expect(cifras.map((cifra) => cifra === '1')).toEqual(llenos);
    }
    expect(chapas(11).map(({ en: [x] }) => x)).toEqual(
      Array.from({ length: 8 }, (_, i) => VASO_EN[0] + (i - 4) * 10.5),
    );
    // Ni desde lejos, que serían ocho puntos, ni dentro del transistor.
    for (const t of [6, 9, 13.2, 16, 22.4, 25]) expect(chapas(t), `segundo ${t}`).toEqual([]);
  });

  it('en ningún instante hay dos sólidos con el mismo nombre en un nivel', () => {
    for (let t = 0; t <= T.fin; t += 0.5)
      for (const { solidos } of niveles(cuadro(t).montaje))
        expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('en el fondo caben unos nanómetros, y en las dos paradas de los chips, el módulo entero', () => {
    expect(cuadro(16).ancho).toBeLessThan(2e-8);
    for (const t of [6.2, 24.8]) expect(cuadro(t).ancho).toBeGreaterThan(0.134);
  });

  it('en una página estrecha se aparta lo que haga falta para que quepa lo mismo', () => {
    const estrecha = rodar({ lamina: LAMINA_DE_PIE, aspecto: 0.62 });
    // El motor abre el campo hasta 4:3; el resto lo pone la cámara.
    expect(estrecha(6.2).camara.distancia / cuadro(6.2).camara.distancia).toBeCloseTo(4 / 3, 2);
    expect(rodar(A_DOBLE_PAGINA)(6.2).camara).toEqual(cuadro(6.2).camara);
  });

  it('solo hay luz bajo la tecla mientras se mira el teclado', () => {
    const rendija = (t: number): boolean =>
      niveles(cuadro(t).montaje).some(({ solidos }) => solidos.some(({ id }) => id === 'luz-de-intro'));
    expect([0, 0.5, 3.8, 11, 24, 28.2, 31].map(rendija)).toEqual([
      false,
      true,
      false,
      false,
      false,
      true,
      false,
    ]);
  });
});

it('todo lo que se ve tiene nombre: si no, tocarlo pararía la película sin decir nada', () => {
  const instantes = Array.from({ length: Math.ceil(T.fin * 4) }, (_, i) => i / 4);
  const solidos = instantes.flatMap((t) => niveles(cuadro(t).montaje).flatMap((nivel) => nivel.solidos));
  const mudos = solidos.filter(({ pieza }) => pieza === undefined || !Object.hasOwn(NOMBRES, pieza));
  expect([...new Set(mudos.map(({ id }) => id))]).toEqual([]);
});

it.each([0, 0.5, 28.5, T.fin])(
  'en el segundo %s, las letras de la pantalla caen donde las del grabado',
  (t) => {
    const pantalla = niveles(cuadro(t).montaje)
      .flatMap(({ solidos }) => solidos)
      .find(({ id }) => id === 'pantalla-cristal');
    const lineas = pantalla?.impresos ?? [];
    expect(lineas.length).toBeGreaterThan(3);
    const columnas = lineas.map(({ texto, en: [x], cuerpo }) => {
      // El motor dibuja la letra a 0,86 del cuerpo que se le pide, avanza medio cuerpo y centra la línea en su sitio.
      const avanza = (cuerpo * 0.86) / 2;
      expect(avanza).toBeCloseTo(LETRA.ancho, 6);
      return (x - (texto.length * avanza) / 2) / LETRA.ancho;
    });
    const [primera = 0] = columnas;
    for (const columna of columnas) expect(columna - primera).toBeCloseTo(Math.round(columna - primera), 6);
  },
);
