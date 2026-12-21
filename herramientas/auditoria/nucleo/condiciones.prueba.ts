import { describe, expect, it } from 'vitest';
import { ANCHOS, condiciones, leerAnchos } from './condiciones.ts';

describe('condiciones de la auditoría', () => {
  it('por omisión, los ocho anchos en claro y oscuro y las condiciones especiales', () => {
    const lista = condiciones({ modo: 'normal' });
    const nombres = lista.map(({ nombre }) => nombre);
    expect(ANCHOS).toEqual([320, 360, 390, 768, 1024, 1280, 1440, 1920]);
    for (const ancho of ANCHOS) {
      expect(nombres).toContain(`${ancho}-claro`);
      expect(nombres).toContain(`${ancho}-oscuro`);
    }
    expect(nombres).toEqual(
      expect.arrayContaining([
        '320-claro-texto-200',
        '768-claro-texto-200',
        '1280-claro-texto-200',
        '390-claro-movimiento-reducido',
        '1280-oscuro-movimiento-reducido',
        '390-claro-colores-forzados',
        '1280-oscuro-colores-forzados',
        '320-claro-sin-js',
        '1280-oscuro-sin-js',
        'impresion-claro',
        'impresion-oscuro',
      ]),
    );
    expect(new Set(nombres).size).toBe(nombres.length);
  });

  it('el contraste se mide en los extremos de ancho, en los dos temas y al imprimir', () => {
    const conContraste = condiciones({ modo: 'normal' })
      .filter(({ contraste }) => contraste)
      .map(({ nombre }) => nombre);
    expect(conContraste).toEqual([
      '320-claro',
      '320-oscuro',
      '1440-claro',
      '1440-oscuro',
      'impresion-claro',
      'impresion-oscuro',
    ]);
  });

  it('el modo rápido se queda con lo que más falla, para el bucle de trabajo', () => {
    expect(
      condiciones({ modo: 'rapido' }).map(
        ({ nombre, contraste }) => `${nombre}${contraste ? ' (contraste)' : ''}`,
      ),
    ).toEqual(['320-claro (contraste)', '768-claro', '1440-oscuro (contraste)', '320-claro-texto-200']);
  });

  it('el modo completo mide el contraste en todas menos con colores forzados', () => {
    const lista = condiciones({ modo: 'completo' });
    expect(lista.filter(({ contraste }) => !contraste).map(({ nombre }) => nombre)).toEqual([
      '390-claro-colores-forzados',
      '1280-oscuro-colores-forzados',
    ]);
    expect(lista.length).toBe(condiciones({ modo: 'normal' }).length);
  });

  it('cada condición dice cómo emular el navegador', () => {
    const porNombre = new Map(condiciones({ modo: 'normal' }).map((c) => [c.nombre, c]));
    expect(porNombre.get('390-claro-colores-forzados')).toMatchObject({
      ancho: 390,
      alto: 844,
      tema: 'claro',
      coloresForzados: true,
      sinJs: false,
    });
    expect(porNombre.get('320-claro-sin-js')).toMatchObject({ ancho: 320, alto: 568, sinJs: true });
    expect(porNombre.get('impresion-oscuro')).toMatchObject({ ancho: 717, impresion: true, tema: 'oscuro' });
    expect(porNombre.get('1280-claro-texto-200')).toMatchObject({ texto200: true, alto: 800 });
  });

  it('se puede pedir solo algunos anchos, temas o condiciones', () => {
    expect(
      condiciones({ modo: 'normal', anchos: [390], temas: ['oscuro'] }).map(({ nombre }) => nombre),
    ).toEqual(['390-oscuro']);
    expect(
      condiciones({ modo: 'normal', solo: ['impresion-claro', '320-claro'] }).map(({ nombre }) => nombre),
    ).toEqual(['320-claro', 'impresion-claro']);
  });

  it('lee las listas de la línea de órdenes y rechaza lo que no existe', () => {
    expect(leerAnchos('320, 1440')).toEqual([320, 1440]);
    expect(() => leerAnchos('320,abc')).toThrow('«abc» no es un ancho');
    expect(() => leerAnchos('100')).toThrow(
      'El ancho 100 no se audita: los anchos son 320, 360, 390, 768, 1024, 1280, 1440, 1920',
    );
  });
});
