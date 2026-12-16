import { describe, expect, it } from 'vitest';
import type { Caja, Punto } from './geometria.ts';
import { TIPOS_DE_RELACION } from './relacion.ts';
import { colocarVerbo, puntasDe, trazarCamino } from './trazado.ts';
import type { PeticionDeCamino } from './trazado.ts';

const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });
const punto = (x: number, y: number): Punto => ({ x, y });
const lienzo = caja(0, 0, 400, 300);

const peticion = (cambios: Partial<PeticionDeCamino> & Pick<PeticionDeCamino, 'desde' | 'hacia'>) => ({
  obstaculos: [],
  lienzo,
  holgura: 4,
  ...cambios,
});

const giros = (camino: readonly Punto[]): number => Math.max(0, camino.length - 2);
const longitud = (camino: readonly Punto[]): number =>
  camino.slice(1).reduce((suma, b, i) => {
    const a = camino[i] ?? b;
    return suma + Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
  }, 0);

describe('trazar un camino entre dos piezas', () => {
  it('si nada se interpone, es una sola recta entre los lados que se miran', () => {
    expect(trazarCamino(peticion({ desde: caja(0, 40, 40, 20), hacia: caja(100, 40, 40, 20) }))).toEqual([
      punto(40, 50),
      punto(100, 50),
    ]);
    expect(trazarCamino(peticion({ desde: caja(40, 0, 20, 20), hacia: caja(40, 80, 20, 20) }))).toEqual([
      punto(50, 20),
      punto(50, 80),
    ]);
  });

  it('la recta va por el centro de la franja que comparten', () => {
    expect(trazarCamino(peticion({ desde: caja(0, 0, 40, 20), hacia: caja(100, 10, 40, 20) }))).toEqual([
      punto(40, 15),
      punto(100, 15),
    ]);
  });

  it('rodea lo que se interpone, sin acercarse a menos de la holgura', () => {
    const muro = caja(80, 30, 40, 40);
    const camino = trazarCamino(
      peticion({ desde: caja(0, 40, 40, 20), hacia: caja(160, 40, 40, 20), obstaculos: [muro] }),
    );
    expect(camino).not.toBeNull();
    const puntos = camino ?? [];
    expect(giros(puntos)).toBeGreaterThanOrEqual(2);
    for (const p of puntos) expect(p.y <= 26 || p.y >= 74 || p.x <= 76 || p.x >= 124).toBe(true);
  });

  it('desde una pieza a la que la contiene, sale por el lado más cercano', () => {
    const camino = trazarCamino(peticion({ desde: caja(80, 40, 40, 20), hacia: caja(0, 0, 200, 100) }));
    expect(camino).not.toBeNull();
    expect(longitud(camino ?? [])).toBe(40);
    expect(giros(camino ?? [])).toBe(0);
  });

  it('desde un contenedor hasta una de sus partes, entra por el lado más cercano', () => {
    const camino = trazarCamino(peticion({ desde: caja(0, 0, 200, 100), hacia: caja(150, 40, 30, 20) }));
    expect(camino?.at(-1)).toEqual(punto(180, 50));
    expect(camino?.[0]).toEqual(punto(200, 50));
  });

  it('el rótulo de dentro de una pieza no le impide salir', () => {
    const desde = caja(0, 40, 40, 20);
    const hacia = caja(100, 40, 40, 20);
    const rotulos = [caja(2, 42, 36, 16), caja(102, 42, 36, 16)];
    expect(trazarCamino(peticion({ desde, hacia, obstaculos: rotulos }))).toEqual([
      punto(40, 50),
      punto(100, 50),
    ]);
  });

  it('los rótulos de dentro del contenedor siguen siendo obstáculos para quien va de una parte a él', () => {
    const contenedor = caja(0, 0, 200, 100);
    const rotuloDelContenedor = caja(150, 44, 50, 12);
    const camino = trazarCamino(
      peticion({ desde: caja(80, 40, 40, 20), hacia: contenedor, obstaculos: [rotuloDelContenedor] }),
    );
    expect(camino).not.toBeNull();
    expect(camino?.at(-1)?.x).not.toBe(200);
  });

  it('no hay camino si la pieza de destino está encerrada', () => {
    const encerrada = caja(100, 100, 20, 20);
    const anillo = [caja(80, 80, 60, 10), caja(80, 130, 60, 10), caja(80, 90, 10, 40), caja(130, 90, 10, 40)];
    expect(trazarCamino(peticion({ desde: caja(0, 0, 20, 20), hacia: encerrada, obstaculos: anillo }))).toBe(
      null,
    );
  });

  it('dos piezas que se pisan sin que una contenga a la otra no se pueden unir', () => {
    expect(trazarCamino(peticion({ desde: caja(0, 0, 40, 40), hacia: caja(20, 20, 40, 40) }))).toBeNull();
  });

  it('dos piezas que se tocan se unen en el punto medio del borde que comparten', () => {
    expect(trazarCamino(peticion({ desde: caja(0, 0, 40, 40), hacia: caja(40, 10, 40, 40) }))).toEqual([
      punto(40, 25),
      punto(40, 25),
    ]);
  });

  it('un obstáculo que contiene a las dos piezas es su contenedor, no un muro', () => {
    const nucleo = caja(10, 10, 300, 200);
    expect(
      trazarCamino(
        peticion({ desde: caja(20, 40, 40, 20), hacia: caja(120, 40, 40, 20), obstaculos: [nucleo] }),
      ),
    ).toEqual([punto(60, 50), punto(120, 50)]);
  });

  it('no sale del lienzo aunque por fuera fuese más corto', () => {
    const estrecho = caja(0, 0, 200, 100);
    const barrera = caja(90, 0, 20, 100);
    const camino = trazarCamino({
      desde: caja(10, 40, 20, 20),
      hacia: caja(170, 40, 20, 20),
      obstaculos: [barrera],
      lienzo: estrecho,
      holgura: 2,
    });
    expect(camino).toBeNull();
  });

  it('evita compartir un tramo con otro camino si hay otra recta igual de buena', () => {
    const desde = caja(0, 0, 20, 100);
    const hacia = caja(200, 0, 20, 100);
    const primero = trazarCamino(peticion({ desde, hacia }));
    expect(primero).toEqual([punto(20, 50), punto(200, 50)]);
    const segundo = trazarCamino(
      peticion({ desde, hacia, ocupados: [{ a: punto(20, 50), b: punto(200, 50) }] }),
    );
    expect(segundo).toHaveLength(2);
    expect(segundo?.[0]?.y).not.toBe(50);
    expect(segundo?.[0]?.y).toBe(segundo?.[1]?.y);
  });

  it('da siempre el mismo camino para la misma petición', () => {
    const dificil = peticion({
      desde: caja(0, 40, 40, 20),
      hacia: caja(300, 200, 40, 20),
      obstaculos: [caja(80, 0, 20, 180), caja(160, 100, 20, 200), caja(220, 60, 120, 20)],
    });
    expect(trazarCamino(dificil)).toEqual(trazarCamino(dificil));
  });

  // Con el código instrumentado para la prueba de mutación todo va diez veces más lento: medir no tiene sentido.
  const bajoMutacion = process.env['STRYKER_MUTATOR_WORKER'] !== undefined;

  it.skipIf(bajoMutacion)('cien caminos entre ciento cincuenta rótulos se trazan en menos de 400 ms', () => {
    const rotulos = Array.from({ length: 150 }, (_, i) =>
      caja(40 + (i % 15) * 70, 40 + Math.floor(i / 15) * 50, 50, 14),
    );
    const grande = caja(0, 0, 1120, 560);
    const inicio = performance.now();
    for (let i = 0; i < 100; i += 1) {
      const desde = rotulos[i % 150] ?? caja(0, 0, 1, 1);
      const hacia = rotulos[(i * 37 + 11) % 150] ?? caja(0, 0, 1, 1);
      expect(trazarCamino({ desde, hacia, obstaculos: rotulos, lienzo: grande, holgura: 4 })).not.toBeNull();
    }
    expect(performance.now() - inicio).toBeLessThan(400);
  });
});

describe('puntas según el verbo', () => {
  it('cada verbo tiene un par de puntas propio, así que la forma ya dice cuál es', () => {
    const pares = TIPOS_DE_RELACION.map((tipo) => JSON.stringify(puntasDe(tipo)));
    expect(new Set(pares).size).toBe(TIPOS_DE_RELACION.length);
  });

  it('los vínculos mutuos llevan la misma punta en los dos extremos, y los demás no', () => {
    expect(puntasDe('compite')).toEqual({ inicio: 'barra', fin: 'barra' });
    expect(puntasDe('acuerda')).toEqual({ inicio: 'circulo', fin: 'circulo' });
    expect(puntasDe('equivale')).toEqual({ inicio: 'ninguna', fin: 'ninguna' });
    for (const tipo of ['alimenta', 'apunta', 'posee', 'necesita', 'invalida'] as const) {
      const { inicio, fin } = puntasDe(tipo);
      expect(inicio).not.toBe(fin);
    }
  });

  it('un puntero sale de un punto y llega con una flecha, como en los dibujos de cajas y punteros', () => {
    expect(puntasDe('apunta')).toEqual({ inicio: 'circulo', fin: 'flecha' });
    expect(puntasDe('alimenta')).toEqual({ inicio: 'ninguna', fin: 'flecha' });
    expect(puntasDe('posee')).toEqual({ inicio: 'rombo', fin: 'ninguna' });
  });
});

describe('el verbo escrito sobre el camino', () => {
  const recta = [punto(0, 100), punto(300, 100)] as const;

  it('se centra en el tramo más largo', () => {
    expect(colocarVerbo(recta, { ancho: 60, alto: 12 }, [], lienzo)).toEqual(caja(120, 94, 60, 12));
  });

  it('se aparta de lo ocupado y prueba otros puntos del camino', () => {
    const colocado = colocarVerbo(recta, { ancho: 60, alto: 12 }, [caja(100, 90, 100, 20)], lienzo);
    expect(colocado).not.toBeNull();
    expect(colocado?.y).toBe(94);
    expect((colocado?.x ?? 0) + 60 <= 100 || (colocado?.x ?? 0) >= 200).toBe(true);
  });

  it('en un camino con codos usa el tramo más largo', () => {
    const codo = [punto(0, 0), punto(0, 40), punto(200, 40)] as const;
    expect(colocarVerbo(codo, { ancho: 50, alto: 10 }, [], lienzo)).toEqual(caja(75, 35, 50, 10));
  });

  it('si no cabe en ningún sitio libre, no se coloca', () => {
    expect(colocarVerbo(recta, { ancho: 60, alto: 12 }, [caja(0, 80, 400, 40)], lienzo)).toBeNull();
    expect(colocarVerbo(recta, { ancho: 500, alto: 12 }, [], lienzo)).toBeNull();
  });
});
