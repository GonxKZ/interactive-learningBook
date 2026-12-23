import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-formato-a-medida/motor.ts';
import type { Accion, Configuracion } from '#dominio/instrumentos/ins-formato-a-medida/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-formato-a-medida/lectura.ts';
import { loMasLargo, loQueDicenJuntos, reglaDe, trozoDe } from './recta.ts';

const OCHO: Configuracion = { exponente: 4, fraccion: 3, subnormales: true, modo: 'al-par', valor: '6,5' };

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((antes, accion) => motor.reducir(antes, accion).estado, estado);
const tras = (pasos: number, cambios: Partial<Configuracion> = {}): Estado =>
  hacer(
    motor.iniciar({ ...OCHO, ...cambios }),
    ...Array.from({ length: pasos }, () => ({ tipo: 'avanzar' }) as const),
  );
const aqui = (estado: Estado) => reglaDe(estado).ventanas.find((una) => una.aqui);
const rotulos = (estado: Estado) => reglaDe(estado).rotulos.map(({ en, texto }) => [en, texto]);
const enTrozo = (estado: Estado) => trozoDe(estado)?.marcas.map(({ en }) => en);

describe('la regla entera', () => {
  it('cada ventana mide el doble que la anterior y tiene las mismas rayas', () => {
    const { ventanas } = reglaDe(tras(1));
    const medidas = ventanas.slice(1).map(({ desde, hasta }) => hasta - desde);
    for (const [cual, medida] of medidas.slice(1).entries()) expect(medida).toBe(2 * (medidas[cual] ?? 0));
    expect(ventanas.at(-1)).toMatchObject({ desde: 0.5, hasta: 1 });
    expect(ventanas.at(-2)?.rayas).toEqual([0.25, 0.28125, 0.3125, 0.34375, 0.375, 0.40625, 0.4375, 0.46875]);
    expect(ventanas.at(-1)?.rayas).toHaveLength(8);
  });
  it('pone el 6,5 en su sitio, en la ventana que va del 4 al 8', () => {
    expect(aqui(tras(1))).toMatchObject({ desde: 0.25, hasta: 0.5 });
    expect(reglaDe(tras(1)).numero).toBeCloseTo(6.5 / 16, 4);
    expect(rotulos(tras(1))).toEqual([
      [0, '0'],
      [0.25, '4'],
      [0.5, '8'],
      [1, '16'],
    ]);
  });
  it('no cambia de escala al buscar la ventana, y antes no señala ninguna', () => {
    expect(aqui(tras(0))).toBeUndefined();
    expect(rotulos(tras(0))).toEqual(rotulos(tras(1)));
  });
  it('en un número negativo va al revés, con el cero a la derecha', () => {
    const negativo = tras(1, { valor: '-6,5' });
    expect(rotulos(negativo)).toEqual([
      [1, '0'],
      [0.75, '−4'],
      [0.5, '−8'],
      [0, '−16'],
    ]);
    expect(aqui(negativo)).toMatchObject({ desde: 0.5, hasta: 0.75 });
    expect(reglaDe(negativo).numero).toBeCloseTo(1 - 6.5 / 16, 4);
  });
  it('sin subnormales, al lado del cero no hay ninguna raya', () => {
    expect(reglaDe(tras(1, { valor: '0,003' })).ventanas[0]?.rayas).toHaveLength(8);
    expect(reglaDe(tras(1, { valor: '0,003', subnormales: false })).ventanas[0]).toMatchObject({
      rayas: [],
      aqui: true,
    });
  });
  it('con muchos bits las rayas se tocan, y con pocas ventanas están todas', () => {
    const fino = reglaDe(tras(1, { exponente: 8, fraccion: 23, valor: '0,1' }));
    expect(fino.ventanas.every(({ rayas }) => rayas === 'juntas')).toBe(true);
    expect(fino.ventanas).toHaveLength(8);
    expect(reglaDe(tras(1, { exponente: 2, valor: '1' })).ventanas).toHaveLength(3);
  });
  it('acaba en el infinito cuando no hay más ventanas', () => {
    expect(reglaDe(tras(1)).conInfinito).toBe(false);
    expect(reglaDe(tras(1, { valor: '240' })).conInfinito).toBe(true);
    const fuera = reglaDe(tras(1, { valor: '1000' }));
    expect(fuera).toMatchObject({ conInfinito: true, seSale: true, numero: null });
    expect(fuera.ventanas.some((una) => una.aqui)).toBe(false);
  });
  it('una potencia de dos larga se escribe como potencia', () => {
    expect(rotulos(tras(1, { exponente: 8, valor: '1e-9' })).map(([, texto]) => texto)).toEqual([
      '0',
      '2⁻³⁰',
      '2⁻²⁹',
      '2⁻²⁸',
    ]);
  });
});

describe('el trozo que se ve con la lupa', () => {
  it('no hay nada que enseñar hasta saber la ventana o si no hay número', () => {
    expect(trozoDe(tras(0))).toBeNull();
    expect(trozoDe(tras(0, { valor: 'patata' }))).toBeNull();
  });
  it('pone el 6,5 en el quinto de los ocho pasos que van del 4 al 8, y sale de su ventana', () => {
    const trozo = trozoDe(tras(5));
    expect(trozo?.extremos).toEqual(['4', '8']);
    expect(trozo?.tramo).toEqual([0.25, 0.5]);
    expect(enTrozo(tras(5))).toEqual([0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1]);
    expect(trozo?.numero).toBe(0.625);
    expect(trozo?.ampliado).toBe(false);
    expect(trozo?.vecinos).toEqual([
      { id: 'vecino-de-abajo', en: 0.625, rotulo: '6,5', elegido: true, centro: 0.5, rodea: false },
    ]);
  });
  it('debajo de cada raya está su fracción, que es lo que se guarda', () => {
    const estado = tras(5);
    const trozo = trozoDe(estado);
    expect(trozo?.marcas.map(({ bits }) => bits)).toEqual([
      '000',
      '001',
      '010',
      '011',
      '100',
      '101',
      '110',
      '111',
      '000',
    ]);
    const suya = trozo?.marcas.find(({ en }) => en === trozo.vecinos[0]?.en);
    expect(suya?.bits).toBe(estado.resultado?.bits.fraccion);
  });
  it('con más bits solo cabe el último, que decide los empates', () => {
    const trozo = trozoDe(tras(4, { exponente: 5, fraccion: 10, valor: '0,1' }));
    expect(trozo?.marcas.map(({ bits }) => bits)).toEqual(['1', '0', '1', '0', '1', '0', '1', '0', '1']);
  });
  it('con un bit menos quedan un vecino a cada lado, y al final se elige uno', () => {
    expect(trozoDe(tras(3, { fraccion: 2 }))?.vecinos).toMatchObject([
      { id: 'vecino-de-abajo', en: 0.5, rotulo: '6', elegido: false },
      { id: 'vecino-de-arriba', en: 0.75, rotulo: '7', elegido: false },
    ]);
    expect(trozoDe(tras(4, { fraccion: 2 }))?.vecinos.map(({ elegido }) => elegido)).toEqual([true, false]);
  });
  it('en un número negativo va al revés', () => {
    const trozo = trozoDe(tras(4, { valor: '-6,3' }));
    expect(trozo?.extremos).toEqual(['−8', '−4']);
    expect(trozo?.tramo).toEqual([0.5, 0.75]);
    expect(trozo?.numero).toBeCloseTo(0.425, 3);
    expect(trozo?.marcas[0]).toEqual({ en: 1, bits: '000' });
    expect(trozo?.vecinos).toMatchObject([
      { id: 'vecino-de-abajo', en: 0.375, rotulo: '−6,5', elegido: true },
      { id: 'vecino-de-arriba', en: 0.5, rotulo: '−6', elegido: false },
    ]);
  });
  it('si hay demasiados números, amplía ocho pasos alrededor del que se guarda', () => {
    const trozo = trozoDe(tras(4, { exponente: 5, fraccion: 10, valor: '0,1' }));
    expect(trozo?.ampliado).toBe(true);
    expect(trozo?.marcas).toHaveLength(9);
    expect(trozo?.numero).toBeGreaterThan(0.25);
    expect(trozo?.numero).toBeLessThan(0.75);
    expect(trozo?.vecinos.map(({ en }) => en)).toEqual([0.375, 0.5]);
    const [desde = 0, hasta = 0] = trozo?.tramo ?? [];
    expect(hasta - desde).toBeCloseTo(0.25 * (8 / 1024), 4);
  });
  it('sin subnormales, entre el 0 y el menor normal no hay ninguna marca', () => {
    const trozo = trozoDe(tras(4, { subnormales: false, valor: '0,003' }));
    expect(trozo?.marcas).toEqual([
      { en: 0, bits: null },
      { en: 1, bits: null },
    ]);
    expect(trozo?.extremos).toEqual(['0', '0,015625']);
    expect(trozo?.vecinos.map(({ en }) => en)).toEqual([0, 1]);
  });
  it('un número que se sale no tiene sitio, y sus vecinos son el mayor y el infinito', () => {
    const trozo = trozoDe(tras(4, { valor: '1000' }));
    expect(trozo?.numero).toBeNull();
    expect(trozo?.extremos).toEqual(['128', '256']);
    expect(trozo?.marcas.at(-1)?.bits).toBeNull();
    expect(trozo?.vecinos.map(({ rotulo, en }) => [rotulo, en])).toEqual([
      ['240', 0.875],
      ['+∞', 1],
    ]);
  });
  it('un infinito o un NaN hechos tocando los bits también se ven, al final de la regla', () => {
    const infinito = hacer(tras(5, { valor: '240' }), { tipo: 'vecino', hacia: 'arriba' });
    expect(infinito.exacto).toBeNull();
    expect(trozoDe(infinito)?.vecinos).toMatchObject([
      { id: 'vecino-de-abajo', en: 1, rotulo: '+∞', elegido: true },
    ]);
    expect(reglaDe(infinito)).toMatchObject({ seSale: true, conInfinito: true, numero: null });
    const nada = hacer(infinito, { tipo: 'bit', campo: 'fraccion', lugar: 0 });
    expect(trozoDe(nada)?.vecinos[0]?.rotulo).toBe('NaN');
  });
});

describe('los letreros de los dos vecinos', () => {
  it('cada uno está en su mitad, y no se mueve al elegir', () => {
    for (const pasos of [3, 4, 5])
      expect(trozoDe(tras(pasos, { fraccion: 2 }))?.vecinos.map(({ centro }) => centro)).toEqual([
        0.25, 0.75,
      ]);
  });
  it('llevan las cifras justas para que no se lean iguales', () => {
    const rotulosDe = (cambios: Partial<Configuracion>) =>
      trozoDe(tras(4, cambios))?.vecinos.map(({ rotulo }) => rotulo);
    expect(rotulosDe({ valor: '0,1' })).toEqual(['0,09375', '0,101562…']);
    const [abajo, arriba] = rotulosDe({ exponente: 8, fraccion: 23, valor: '0,1' }) ?? [];
    expect(abajo).not.toBe(arriba);
  });
  it('si los dos están en un lado, el hilo del más lejano pasa por debajo del otro letrero', () => {
    const rodean = (cambios: Partial<Configuracion>) =>
      trozoDe(tras(4, cambios))?.vecinos.map(({ rodea }) => rodea);
    expect(rodean({ valor: '6,3' })).toEqual([false, false]);
    expect(rodean({ valor: '7,9' })).toEqual([true, false]);
    expect(rodean({ valor: '4,1' })).toEqual([false, true]);
  });
});

describe('lo más largo que puede decir cada campo', () => {
  const formatos = [
    { exponente: 2, fraccion: 1, subnormales: true },
    { exponente: 4, fraccion: 3, subnormales: true },
    { exponente: 5, fraccion: 10, subnormales: true },
    { exponente: 8, fraccion: 23, subnormales: false },
  ];
  it.each(formatos)('en $exponente y $fraccion bits, ningún exponente dice algo más largo', (formato) => {
    const reserva = loMasLargo(formato, 'exponente').length;
    for (let valor = 0; valor < 2 ** formato.exponente; valor++) {
      const exponente = valor.toString(2).padStart(formato.exponente, '0');
      const dicho = loQueDicenJuntos(formato, { signo: '0', exponente, fraccion: '0' }, 'exponente');
      expect(dicho.length).toBeLessThanOrEqual(reserva);
    }
  });
  it('la raya más larga es la última, y el signo ocupa siempre lo mismo', () => {
    const formato = { exponente: 4, fraccion: 3, subnormales: true };
    expect(loMasLargo(formato, 'fraccion')).toBe('raya 7 de 8');
    expect(loMasLargo(formato, 'signo')).toBe('−');
  });
});

describe('lo que dicen los bits juntos', () => {
  const formato = { exponente: 4, fraccion: 3, subnormales: true };
  const decir = (campo: 'signo' | 'exponente' | 'fraccion', cifras: string) =>
    loQueDicenJuntos(formato, { signo: '0', exponente: '0000', fraccion: '000', [campo]: cifras }, campo);
  it('el signo, el exponente sin su sesgo y la raya', () => {
    expect([decir('signo', '0'), decir('signo', '1')]).toEqual(['+', '−']);
    expect([decir('exponente', '1001'), decir('exponente', '0001')]).toEqual(['9 − 7 = 2', '1 − 7 = −6']);
    expect(decir('fraccion', '101')).toBe('raya 5 de 8');
  });
  it('los dos exponentes reservados se dicen por su nombre', () => {
    expect([decir('exponente', '0000'), decir('exponente', '1111')]).toEqual(['todo ceros', 'todo unos']);
    expect(decir('exponente', '1110')).toBe('14 − 7 = 7');
  });
});
