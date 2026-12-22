import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { BATERIA } from './bateria.ts';
import { escribirFuncion } from './funcion.ts';
import { motor } from './motor.ts';
import { idDeFuncion } from './piezas.ts';

const alEmpezar = motor.iniciar({ politica: 'calla-siempre' });
function pieza(id: string, estado = alEmpezar): PiezaViva {
  const viva = motor.examinar(estado, id);
  if (viva === null) throw new Error(`no existe ${id}`);
  return viva;
}
/** Lo que se dice de cada línea de una función, junto a la propia línea. */
const lineaALinea = (id: string): readonly (readonly [string, string])[] =>
  pieza(idDeFuncion(id)).partes.map((parte) => {
    const { valor, explicacion } = pieza(parte);
    return [valor.replaceAll('`', '').trim(), explicacion];
  });

describe('qué hace cada línea', () => {
  it('en una función con dos caminos', () => {
    expect(lineaALinea('billete')).toEqual([
      ['int billete(int edad) {', 'Aquí empieza la función, con lo que recibe entre paréntesis.'],
      ['int euros;', 'Reserva sitio para `euros` y no escribe nada en él.'],
      ['if (edad < 12) {', 'Aquí el camino se divide en dos.'],
      ['euros = 1;', 'Le da valor a `euros`. Desde aquí se puede usar.'],
      ['} else {', 'Por aquí se va cuando la condición no se cumple.'],
      ['euros = 2;', 'Le da valor a `euros`. Desde aquí se puede usar.'],
      ['}', 'Cierra lo que se abrió antes.'],
      ['return euros;', 'Usa `euros`. Si por este camino no se le ha dado valor, aquí está el fallo.'],
      ['}', 'Cierra lo que se abrió antes.'],
    ]);
  });

  it('en una que presta su variable, y en una que acaba sin tocarla', () => {
    expect(lineaALinea('termometro')[2]).toEqual([
      'medir(&lectura);',
      'Le dice a otra función dónde está `lectura`. Si esa función escribe algo o no, aquí no se ve.',
    ]);
    expect(lineaALinea('abrigo').at(-2)).toEqual(['return 0;', 'Devuelve un número sin tocar `capas`.']);
  });

  it('todas las líneas de las doce se pueden señalar, y fuera de ellas no hay ninguna', () => {
    for (const funcion of BATERIA) {
      const lineas = escribirFuncion(funcion).split('\n');
      const id = idDeFuncion(funcion.id);
      expect(pieza(id).partes.map((parte) => pieza(parte).valor)).toEqual(lineas.map((una) => `\`${una}\``));
      const inventadas = [`linea-0`, `linea-${lineas.length + 1}`, 'linea-1a', 'a-linea-1', 'ninguna'];
      expect(inventadas.map((una) => motor.examinar(alEmpezar, `${id}/${una}`))).toEqual(
        inventadas.map(() => null),
      );
    }
    expect(motor.examinar(alEmpezar, 'funcion-ninguna')).toBeNull();
  });
});

describe('las demás piezas', () => {
  it('el analizador y la cuenta llevan a su término y se señalan el uno al otro', () => {
    expect(pieza('analizador')).toMatchObject({
      valor: 'Callar siempre',
      termino: 'analisis-estatico',
      relaciones: [{ tipo: 'describe', hacia: 'funciones' }],
    });
    expect(pieza('cuenta')).toMatchObject({
      valor: '0 falsos positivos y 0 falsos negativos',
      termino: 'falso-positivo',
      relaciones: [{ tipo: 'describe', hacia: 'analizador' }],
    });
  });

  it('una función ya mirada dice las dos cosas, lo que ha dicho el analizador y lo que pasa', () => {
    const mirar = (funcion: string, politica: 'calla-siempre' | 'avisa-siempre') =>
      pieza(
        idDeFuncion(funcion),
        motor.reducir(motor.iniciar({ politica }), { tipo: 'mirar', funcion }).estado,
      ).valor;
    expect(mirar('propina', 'calla-siempre')).toBe('calla, y falla');
    expect(mirar('puntos', 'calla-siempre')).toBe('calla, y está bien');
    expect(mirar('puntos', 'avisa-siempre')).toBe('avisa, y está bien');
  });

  it('se cuentan las que se han mirado', () => {
    const { estado } = motor.reducir(alEmpezar, { tipo: 'mirar', funcion: 'puntos' });
    expect([pieza('funciones').valor, pieza('funciones', estado).valor]).toEqual([
      '0 de 12 miradas',
      '1 de 12 miradas',
    ]);
    expect(pieza('funciones').partes).toHaveLength(12);
  });
});
