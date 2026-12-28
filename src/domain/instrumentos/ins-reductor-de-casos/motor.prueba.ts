import { describe, expect, it } from 'vitest';
import { probar, sirve } from './caso.ts';
import { CAJAS, mesaDelReductor, PEDIDO } from './instrumento.ts';
import { motor, pasosDe, tocan } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const hastaElFinal = (configuracion: Configuracion) => {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, textos };
};

const queda = ({ programa, quedan }: Estado): readonly string[] =>
  quedan.map((numero) => programa[numero - 1]?.trim() ?? '');

describe('probar un programa de L', () => {
  it('distingue lo que no es un programa, lo que acaba bien y por qué falla', () => {
    expect(probar(['fn principal() {'])).toEqual({ clase: 'no-es-un-programa' });
    expect(probar(['fn principal() {', '}'])).toEqual({ clase: 'acaba-bien' });
    expect(probar(PEDIDO)).toEqual({ clase: 'falla', fallo: 'desbordamiento', linea: 14 });
    expect(probar(['fn principal() {', 'escribe(texto(1 / 0)); }'])).toEqual({
      clase: 'falla',
      fallo: 'division-por-cero',
      linea: 2,
    });
  });

  it('con el mismo fallo exigido, otro no sirve', () => {
    const otro = { clase: 'falla', fallo: 'division-por-cero', linea: 1 } as const;
    expect(sirve(otro, 'cualquier-fallo', 'desbordamiento')).toBe(true);
    expect(sirve(otro, 'mismo-fallo', 'desbordamiento')).toBe(false);
    expect(sirve({ clase: 'acaba-bien' }, 'cualquier-fallo', 'desbordamiento')).toBe(false);
  });
});

describe('ddmin', () => {
  it('a trozos llega a las cuatro líneas que hacen falta', () => {
    const { estado } = hastaElFinal({ programa: PEDIDO, criterio: 'mismo-fallo', estrategia: 'a-trozos' });
    expect(queda(estado)).toEqual([
      'fn principal() {',
      'var visitas = 9223372036854775807;',
      'visitas = visitas + 1;',
      '}',
    ]);
    expect(estado.pruebas).toHaveLength(24);
  });

  it('de cada prueba se sabe qué líneas se ejecutaron y cuáles se quedaron', () => {
    const { estado } = hastaElFinal({ programa: PEDIDO, criterio: 'mismo-fallo', estrategia: 'a-trozos' });
    const pasos = pasosDe(estado);
    expect(pasos).toHaveLength(24);
    expect(pasos[0]?.probadas).toEqual([9, 10, 11, 12, 13, 14, 15, 16]);
    expect(pasos[0]?.quedan).toHaveLength(16);
    for (const [lugar, { probadas, quedan }] of pasos.entries())
      expect(probadas.join() === quedan.join()).toBe(estado.pruebas[lugar]?.sirve);
  });

  it('de una en una se queda con las que se necesitan entre ellas', () => {
    const { estado } = hastaElFinal({
      programa: PEDIDO,
      criterio: 'mismo-fallo',
      estrategia: 'de-una-en-una',
    });
    expect([estado.quedan.length, estado.pruebas.length]).toEqual([9, 55]);
    expect(queda(estado)).toContain('si total > 900 {');
  });

  it('si vale cualquier fallo, acaba en otro', () => {
    const { estado, textos } = hastaElFinal({
      programa: CAJAS,
      criterio: 'cualquier-fallo',
      estrategia: 'a-trozos',
    });
    expect(estado.objetivo).toBe('desbordamiento');
    expect(estado.fallo).toBe('division-por-cero');
    expect(CAJAS[estado.fallaEn - 1]).toContain('120 / cajas');
    expect(queda(estado)).toEqual([
      'fn principal() {',
      'var cajas = 0;',
      'escribe(texto(120 / cajas));',
      '}',
    ]);
    expect(textos.filter((texto) => texto.includes('y antes era por un desbordamiento'))).toHaveLength(1);
  });

  it('al acabar no sobra ninguna línea suelta', () => {
    for (const { configuracion } of mesaDelReductor.escenarios) {
      const { estado } = hastaElFinal(configuracion);
      for (const numero of estado.quedan)
        expect(motor.reducir(estado, { tipo: 'quita', lineas: [numero] }).estado.quedan).toEqual(
          estado.quedan,
        );
    }
  });
});

describe('a mano', () => {
  it('cinco líneas que por separado no se podían quitar se van juntas', () => {
    const { estado } = hastaElFinal({
      programa: PEDIDO,
      criterio: 'mismo-fallo',
      estrategia: 'de-una-en-una',
    });
    const sobran = estado.quedan.filter((numero) => numero > 1 && numero < 13);
    const { estado: despues } = motor.reducir(estado, { tipo: 'quita', lineas: sobran });
    expect(sobran).toHaveLength(5);
    expect(despues.quedan).toEqual([1, 13, 14, 16]);
    expect(despues.acabado).toBe(false);
    expect(tocan(despues)).toEqual([1]);
  });

  it('quitar lo que ya no está no hace nada', () => {
    const estado = motor.iniciar({ programa: PEDIDO, criterio: 'mismo-fallo', estrategia: 'a-trozos' });
    expect(motor.reducir(estado, { tipo: 'quita', lineas: [99] }).estado).toBe(estado);
    expect(motor.describir({ tipo: 'quita', lineas: [99] }, estado)).toBe('No hay nada que quitar');
    expect(motor.describir({ tipo: 'quita', lineas: [2, 5] }, estado)).toBe('Prueba sin las líneas 2 y 5');
  });

  it('un programa que no falla no se reduce', () => {
    const estado = motor.iniciar({
      programa: ['fn principal() {', '}'],
      criterio: 'mismo-fallo',
      estrategia: 'a-trozos',
    });
    expect(motor.siguiente(estado)).toBeNull();
  });
});
