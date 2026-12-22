import { describe, expect, it } from 'vitest';
import {
  alReves,
  cuaternion,
  encadenar,
  girar,
  largo,
  perspectiva,
  punto,
  resta,
  unidad,
} from './algebra.ts';
import { anchoDeLetra, camaraDe, CLARIDAD, ejesDe, enElMontaje, LUZ, proyectar } from './camara.ts';
import { apartado, despiezar, turnosDe } from './despiece.ts';
import { niveles } from './montaje.ts';
import type { Montaje, Pose, Solido, V3 } from './montaje.ts';

const caja = (
  id: string,
  en: V3,
  resto: Partial<Pick<Solido, 'aparte' | 'turno' | 'pieza'>> = {},
): Solido => ({
  id,
  forma: 'caja',
  mide: [1, 1, 1],
  material: 'resina',
  en,
  ...resto,
});
const pose: Pose = { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 0 };
const cerca = (a: V3, b: V3): void => {
  a.forEach((x, i) => {
    expect(x).toBeCloseTo(b[i] ?? NaN, 10);
  });
};

describe('giros', () => {
  it('un cuarto de vuelta alrededor de cada eje lleva cada eje al siguiente', () => {
    cerca(girar([0, 1, 0], cuaternion([90, 0, 0])), [0, 0, 1]);
    cerca(girar([0, 0, 1], cuaternion([0, 90, 0])), [1, 0, 0]);
    cerca(girar([1, 0, 0], cuaternion([0, 0, 90])), [0, 1, 0]);
  });

  it('gira primero alrededor de x, luego de y y luego de z', () => {
    cerca(girar([0, 1, 0], cuaternion([90, 90, 0])), [1, 0, 0]);
    cerca(girar([0, 1, 0], cuaternion([90, 90, 90])), [0, 1, 0]);
  });

  it('encadenar dos giros es dar uno después del otro, y al revés deshace', () => {
    const [a, b] = [cuaternion([20, -35, 70]), cuaternion([-80, 15, 5])];
    const p: V3 = [1, -2, 3];
    cerca(girar(p, encadenar(a, b)), girar(girar(p, b), a));
    cerca(girar(girar(p, a), alReves(a)), p);
  });
});

describe('cámara', () => {
  it('con 0 grados y a ras se está delante, con la vertical hacia arriba', () => {
    const { derecha, arriba, adelante } = ejesDe(0, 0);
    cerca(derecha, [1, 0, 0]);
    cerca(arriba, [0, 1, 0]);
    cerca(adelante, [0, 0, -1]);
  });

  it('se puede pasar por encima de los 90 grados sin que la imagen se dé la vuelta', () => {
    const [antes, despues] = [ejesDe(12, 89.9), ejesDe(12, 90.1)];
    expect(punto(antes.arriba, despues.arriba)).toBeGreaterThan(0.9999);
    expect(punto(antes.derecha, despues.derecha)).toBeGreaterThan(0.9999);
  });

  it('lo que se mira cae en el centro, y lo que está a la derecha y arriba, a la derecha y arriba', () => {
    const camara = camaraDe({ ...pose, mira: [3, 1, -2], grados: 30, altura: 40 }, { ancho: 400, alto: 300 });
    const centro = proyectar(camara, [3, 1, -2]);
    expect(centro.x).toBeCloseTo(0.5, 12);
    expect(centro.y).toBeCloseTo(0.5, 12);
    expect(centro.fondo).toBeCloseTo(10, 12);
    const deFrente = camaraDe(pose, { ancho: 400, alto: 300 });
    const { x, y } = proyectar(deFrente, [1, 1, 0]);
    expect(x).toBeGreaterThan(0.5);
    expect(y).toBeLessThan(0.5);
  });

  it('en un marco estrecho se abre el campo para que quepa lo mismo de ancho', () => {
    const ancho = camaraDe(pose, { ancho: 400, alto: 300 });
    const estrecho = camaraDe(pose, { ancho: 200, alto: 300 });
    expect(estrecho.semi[0]).toBeCloseTo(ancho.semi[0], 12);
    expect(estrecho.semi[1]).toBeCloseTo(ancho.semi[1] * 2, 12);
    expect(camaraDe(pose, { ancho: 900, alto: 300 }).semi[1]).toBeCloseTo(ancho.semi[1], 12);
  });

  it('la luz viene de arriba a la izquierda de la página, gire como gire la pieza', () => {
    for (const grados of [0, 75, 200]) {
      const ejes = ejesDe(grados, 35);
      const luz = enElMontaje(ejes, LUZ);
      expect(punto(luz, ejes.derecha)).toBeCloseTo(LUZ[0], 12);
      expect(punto(luz, ejes.arriba)).toBeCloseTo(LUZ[1], 12);
      expect(punto(luz, ejes.adelante)).toBeCloseTo(-LUZ[2], 12);
    }
    expect(LUZ[0]).toBeLessThan(0);
    expect(LUZ[1]).toBeGreaterThan(0);
    expect(largo(LUZ)).toBeCloseTo(1, 12);
    expect(largo(CLARIDAD)).toBeCloseTo(1, 12);
  });

  it('el centro desplazado de la perspectiva se cuenta en medias pantallas', () => {
    const p = perspectiva([0.5, 0.25], 1, 100, [0.2, -0.3]);
    const [x, y, z]: V3 = [0, 0, -4];
    const w = -z;
    expect(((p[0] ?? 0) * x + (p[8] ?? 0) * z) / w).toBeCloseTo(0.2, 6);
    expect(((p[5] ?? 0) * y + (p[9] ?? 0) * z) / w).toBeCloseTo(-0.3, 6);
  });

  it('el ancho de un texto cuenta letras, no bytes, y nunca es cero', () => {
    expect(anchoDeLetra('ñandú', 2)).toBeCloseTo(anchoDeLetra('nandu', 2), 12);
    expect(anchoDeLetra('', 2)).toBeGreaterThan(0);
  });
});

describe('despiece', () => {
  it('cada turno se mueve solo en su tramo: cuando sale uno, el anterior ya ha llegado', () => {
    const cuantos = 4;
    for (let k = 0; k < cuantos; k += 1) {
      expect(apartado(k / cuantos, k, cuantos)).toBe(0);
      expect(apartado((k + 0.5) / cuantos, k, cuantos)).toBeCloseTo(0.5, 12);
      expect(apartado((k + 1) / cuantos, k, cuantos)).toBe(1);
    }
    expect(apartado(1, 0, 0)).toBe(1);
  });

  it('los turnos son los distintos que hay, por orden, y quien no se aparta no cuenta', () => {
    const aparte: V3 = [0, 1, 0];
    const solidos = [
      caja('a', [0, 0, 0], { aparte, turno: 0.7 }),
      caja('b', [0, 0, 0], { aparte }),
      caja('c', [0, 0, 0], { turno: 0.2 }),
      caja('d', [0, 0, 0], { aparte, turno: 0.7 }),
    ];
    expect(turnosDe(solidos)).toEqual([0, 0.7]);
  });

  it('separa lo apilado sin mover la base, y saca antes lo de arriba', () => {
    const [base, medio, tapa] = despiezar(
      [caja('base', [0, 0, 0]), caja('medio', [0, 1, 0]), caja('tapa', [0, 2, 0])],
      {
        hueco: 5,
      },
    );
    expect(base?.aparte).toBeUndefined();
    expect(medio?.aparte).toEqual([0, 5, 0]);
    expect(tapa?.aparte).toEqual([0, 10, 0]);
    expect(tapa?.turno ?? 1).toBeLessThan(medio?.turno ?? 0);
  });

  it('los sólidos de una misma pieza se apartan juntos, y lo que ya sabe apartarse se respeta', () => {
    const suyo: V3 = [9, 0, 0];
    const salida = despiezar(
      [
        caja('base', [0, 0, 0]),
        caja('cuerpo', [0, 1, 0], { pieza: 'chip' }),
        caja('sello', [0, 1.5, 0], { pieza: 'chip' }),
        caja('suelto', [0, 3, 0], { aparte: suyo }),
      ],
      { hueco: 2 },
    );
    expect(salida[1]?.aparte).toEqual(salida[2]?.aparte);
    expect(salida[3]?.aparte).toBe(suyo);
  });

  it('puede abrirse hacia un lado o hacia quien mira', () => {
    const dos = [caja('a', [0, 0, 0]), caja('b', [1, 0, 1])];
    expect(despiezar(dos, { eje: 'x', hueco: 3 })[1]?.aparte).toEqual([3, 0, 0]);
    expect(despiezar(dos, { eje: 'z', hueco: 3 })[1]?.aparte).toEqual([0, 0, 3]);
  });
});

describe('niveles', () => {
  it('van del montaje de fuera al más hondo', () => {
    const hondo: Montaje = { metros: 1e-6, solidos: [], pose };
    const medio: Montaje = {
      metros: 1e-3,
      solidos: [],
      pose,
      dentro: { pieza: 'a', en: [0, 0, 0], montaje: hondo },
    };
    const fuera: Montaje = {
      metros: 1,
      solidos: [],
      pose,
      dentro: { pieza: 'b', en: [0, 0, 0], montaje: medio },
    };
    expect(niveles(fuera)).toEqual([fuera, medio, hondo]);
    expect(niveles(hondo)).toEqual([hondo]);
  });
});

it('un vector sin largo no se convierte en NaN al normalizarlo', () => {
  expect(unidad(resta([1, 2, 3], [1, 2, 3]))).toEqual([0, 0, 0]);
});
