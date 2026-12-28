import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-hash-rodante/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-hash-rodante/motor.ts';
import { ajustes } from './ajustes.ts';
import { LADO, RADIO, agujaDe, cunaDe, cuentasDe, ejeDe, giroDe, marcasDe, puntosDe } from './geometria.ts';

const ENTRE_97: Configuracion = { texto: '481571628', patron: '7162', divisor: 97 };
const ENTRE_9: Configuracion = { texto: '4312431234', patron: '1234', divisor: 9 };

function tras(configuracion: Configuracion, pasos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < pasos; i += 1) ({ estado } = motor.reducir(estado, { tipo: 'seguir' }));
  return estado;
}

const vueltas = (pasos: number): readonly number[] =>
  giroDe(tras(ENTRE_97, pasos), pasos === 0 ? null : tras(ENTRE_97, pasos - 1)).map(
    (vuelta) => Math.round(vuelta * 97 * 100) / 100,
  );

describe('la rueda', () => {
  it('tiene tantas marcas como el divisor, con el cero arriba', () => {
    expect(marcasDe(97)).toHaveLength(97);
    expect(marcasDe(9)[0]).toMatchObject({
      fuera: { x: LADO / 2, y: LADO / 2 - RADIO },
      numero: { x: LADO / 2 },
    });
    expect(marcasDe(9).every(({ numero }) => numero !== null)).toBe(true);
    expect(marcasDe(97).filter(({ numero }) => numero !== null)).toHaveLength(1);
    expect(marcasDe(9973)).toHaveLength(1);
  });

  it('la aguja va hacia atrás al quitar, da vueltas al multiplicar y va hacia delante al poner', () => {
    expect(vueltas(0)).toEqual([62, 62]);
    expect(vueltas(2)).toEqual([62, 39]);
    expect(vueltas(6)).toEqual([9, 60 - 97]);
    expect(vueltas(3)).toEqual([39, 390]);
    expect(vueltas(4)).toEqual([2, 9]);
  });

  it('los restos iguales se amontonan hacia fuera', () => {
    const puntos = puntosDe(tras(ENTRE_9, 7));
    const lejos = puntos.map(({ x, y }) => Math.round(Math.hypot(x - LADO / 2, y - LADO / 2)));
    expect(lejos).toEqual([89, 94]);
    expect(puntosDe(tras(ENTRE_97, 1)).map(({ hallazgo }) => hallazgo)).toEqual(['distinto']);
  });

  it('por muchos que coincidan, ninguno se sale del dibujo', () => {
    // Entre 11, el 00 y el 11 dejan lo mismo.
    const puntos = puntosDe(tras({ texto: '0000000000', patron: '11', divisor: 11 }, 60));
    expect(puntos).toHaveLength(9);
    for (const { x, y } of puntos) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(3);
      expect(Math.max(x, y)).toBeLessThanOrEqual(LADO - 3);
    }
    expect(new Set(puntos.map(({ y }) => y)).size).toBe(9);
  });

  it('la cuña tiene la punta en el borde, donde está el resto que se busca', () => {
    const [punta = ''] = cunaDe(tras({ ...ENTRE_9, patron: '0009' }, 0)).split(' ');
    expect(punta).toBe(`${String(LADO / 2)},${String(LADO / 2 - RADIO)}`);
  });

  it('la aguja sale de debajo del eje y, apunte a donde apunte, no llega a los números', () => {
    const lejosDelCentro = (x: number, y: number): number => Math.hypot(x - LADO / 2, y - LADO / 2);
    for (const divisor of [8, 9, 10, 11, 97, 9973]) {
      const [punta = 0, izquierda = 0, derecha = 0] = agujaDe(divisor)
        .split(' ')
        .map((punto) => {
          const [x = 0, y = 0] = punto.split(',').map(Number);
          return lejosDelCentro(x, y);
        });
      expect(Math.max(izquierda, derecha)).toBeLessThan(ejeDe(divisor));
      expect(punta).toBeGreaterThan(ejeDe(divisor) + 12);
      expect(punta).toBeLessThan(RADIO);
      if (divisor > 12) continue;
      for (const { numero, resto } of marcasDe(divisor)) {
        if (numero === null) throw new Error('faltan números');
        // La caja de las cifras, con la letra más grande que puede llevar la rueda.
        const [ancho, alto] = [String(resto).length * 6.3, 7.6];
        const [dx, dy] = [Math.abs(numero.x - LADO / 2), Math.abs(numero.y - LADO / 2)];
        const cerca = Math.hypot(Math.max(0, dx - ancho), Math.max(0, dy - alto));
        expect(punta, `entre ${String(divisor)}, el ${String(resto)}`).toBeLessThan(cerca);
      }
    }
  });

  it('en el eje caben todas las cifras del resto', () => {
    expect(ejeDe(97)).toBeLessThan(ejeDe(9973));
  });
});

describe('las cuentas', () => {
  it.each([
    [0, { sale: '4', entra: '7', ahora: null }],
    [1, { sale: '4', entra: '7', ahora: null }],
    [2, { sale: '4', entra: '7', ahora: 'sale' }],
    [3, { sale: '4', entra: '7', ahora: 'corre' }],
    [4, { sale: '4', entra: '7', ahora: 'entra' }],
    [6, { sale: '8', entra: '1', ahora: 'sale' }],
  ])('en el paso %i son las del último avance', (pasos, suyas) => {
    expect(cuentasDe(tras(ENTRE_97, pasos))).toEqual({ ...suyas, peso: 30 });
  });
});

describe('lo que se escribe', () => {
  const poner = (id: string, valor: string): unknown => {
    const ajuste = ajustes.find((uno) => uno.id === id);
    return ajuste?.clase === 'texto' || ajuste?.clase === 'elegir' ? ajuste.poner(ENTRE_97, valor) : null;
  };

  it('vale lo que cabe, y los espacios se quitan', () => {
    expect(poner('texto', '1234 5678')).toMatchObject({ texto: '12345678' });
    expect(poner('patron', '57')).toMatchObject({ patron: '57' });
    expect(poner('divisor', '11')).toMatchObject({ divisor: 11 });
    expect(poner('divisor', '12')).toMatchObject({ divisor: 97 });
  });

  it.each([
    ['texto', '12a4', 'Escribe solo cifras.'],
    ['texto', '12345678901', 'Caben 10 cifras, y hay 11.'],
    ['texto', '123', 'El texto tiene que medir al menos lo que el patrón.'],
    ['patron', 'uno', 'Escribe solo cifras.'],
    ['patron', '1', 'Tiene que medir entre 2 y 4 cifras.'],
    ['patron', '12345', 'Tiene que medir entre 2 y 4 cifras.'],
  ])('en «%s», «%s» no vale', (id, valor, error) => {
    expect(poner(id, valor)).toEqual({ error });
  });
});
