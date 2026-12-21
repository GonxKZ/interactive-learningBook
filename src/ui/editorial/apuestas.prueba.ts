import { describe, expect, it } from 'vitest';
import { aciertos, dejarPieza, recogerPiezas } from './apuestas.ts';

describe('las piezas de una predicción', () => {
  it('cada <Opcion> y <Respuesta> deja una marca, y la predicción las recoge en orden', () => {
    const pagina = {};
    const uno = dejarPieza(pagina, { clase: 'opcion', contenido: 'Uno', correcta: true });
    const dos = dejarPieza(pagina, { clase: 'opcion', contenido: 'Dos', salida: 'intentos 2' });
    const respuesta = dejarPieza(pagina, { clase: 'respuesta', contenido: '<p>Porque sí.</p>' });
    expect(recogerPiezas(pagina, `\n  ${uno}\n  ${dos}\n${respuesta}\n`)).toEqual({
      piezas: [
        { clase: 'opcion', contenido: 'Uno', correcta: true },
        { clase: 'opcion', contenido: 'Dos', salida: 'intentos 2' },
        { clase: 'respuesta', contenido: '<p>Porque sí.</p>' },
      ],
      sobra: '',
    });
  });

  it('lo que no es una pieza sobra, aunque MDX la haya metido en un párrafo', () => {
    const pagina = {};
    const uno = dejarPieza(pagina, { clase: 'opcion', contenido: 'Uno' });
    expect(recogerPiezas(pagina, `<p>${uno} y texto suelto</p>`)).toEqual({
      piezas: [{ clase: 'opcion', contenido: 'Uno' }],
      sobra: 'y texto suelto',
    });
  });

  it('cada página tiene las suyas', () => {
    const marca = dejarPieza({}, { clase: 'opcion', contenido: 'Uno' });
    expect(recogerPiezas({}, marca).piezas).toEqual([]);
  });
});

describe('qué opciones aciertan', () => {
  it('sin programa detrás, las marcadas con correcta', () => {
    expect(aciertos([{ correcta: true }, {}, { correcta: false }], null)).toEqual([true, false, false]);
  });

  it('con programa, aquellas cuya salida aparece entera en lo que escribió', () => {
    const salida = 'saldo 70, intentos 98\n';
    expect(aciertos([{ salida: 'intentos 9' }, { salida: 'intentos 98' }, {}], salida)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it('una salida de varias líneas también vale', () => {
    expect(
      aciertos(
        [{ salida: 'buenas, mundo\nlee ve: buenas' }],
        'lee ve: hola\nbuenas, mundo\nlee ve: buenas, mundo\n',
      ),
    ).toEqual([true]);
  });

  it('si hace falta la salida guardada y no está, no se sabe', () => {
    expect(aciertos([{ salida: 'intentos 98' }, { correcta: true }], null)).toBeNull();
  });
});
