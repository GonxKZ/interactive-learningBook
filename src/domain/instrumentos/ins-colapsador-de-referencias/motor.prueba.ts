import { describe, expect, it } from 'vitest';
import type { Configuracion, Estado } from './estado.ts';
import { mesaDelColapsador } from './instrumento.ts';
import { motor } from './motor.ts';
import { fasesDe } from './viaje.ts';

const AZUL: Configuracion = { argumento: 'azul', parametro: 'T&&', entrega: 'forward' };

function entera(configuracion: Configuracion): {
  readonly estado: Estado;
  readonly relato: readonly string[];
} {
  let estado = motor.iniciar(configuracion);
  const relato: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    relato.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, relato };
}
const valor = (configuracion: Configuracion, id: string): string | undefined =>
  motor.examinar(entera(configuracion).estado, id)?.valor;

describe('el viaje de una maleta', () => {
  it('con una variable hay que juntar dos veces, al recibirla y al entregarla', () => {
    expect(fasesDe(AZUL)).toEqual([
      'mirar',
      'deducir',
      'poner',
      'juntar',
      'ligar',
      'entregar',
      'juntar-la-entrega',
      'facturar',
    ]);
    expect(fasesDe({ ...AZUL, argumento: 'temporal' })).toEqual([
      'mirar',
      'deducir',
      'poner',
      'ligar',
      'entregar',
      'facturar',
    ]);
  });

  it('se acaba donde no compila', () => {
    expect(fasesDe({ argumento: 'temporal', parametro: 'T&', entrega: 'nombre' }).at(-1)).toBe('ligar');
    expect(fasesDe({ argumento: 'azul', parametro: 'T const&', entrega: 'forward' }).at(-1)).toBe('entregar');
  });

  it('si solo se mira cómo se recibe, no llega a `facturar`', () => {
    expect(fasesDe({ ...AZUL, entrega: null }).at(-1)).toBe('ligar');
  });
});

describe('lo que se cuenta', () => {
  it('de una variable por `T&&`', () => {
    expect(entera(AZUL).relato).toEqual([
      '`azul` es una variable, así que es un lvalue de tipo `Maleta`.',
      'Ha llegado un lvalue a un parámetro que es `T&&`, así que `T` es `Maleta&`.',
      'Con esa `T`, el parámetro es `Maleta& &&`.',
      'No hay referencias a referencias. De `&` y `&&` queda `&`, y el parámetro es `Maleta&`.',
      'El parámetro se liga a `azul`.',
      '`std::forward<T>` convierte a `T&&`, que aquí es `Maleta& &&`.',
      'De `&` y `&&` queda `&`. Se entrega un lvalue, como llegó.',
      '`facturar` recibe un lvalue y hace una copia.',
    ]);
  });

  it('de un temporal que no entra', () => {
    expect(entera({ argumento: 'temporal', parametro: 'T&', entrega: null }).relato.at(-1)).toBe(
      'No compila. Una referencia sin `const` no se liga a un rvalue.',
    );
  });
});

describe('la maleta de quien llama', () => {
  it('se vacía si alguien la mueve, y solo si se podía', () => {
    expect(valor(AZUL, 'maleta')).toBe('llena');
    expect(valor({ ...AZUL, entrega: 'move' }, 'maleta')).toBe('vacía');
    expect(valor({ ...AZUL, argumento: 'fija', entrega: 'move' }, 'maleta')).toBe('llena');
    expect(valor({ ...AZUL, argumento: 'movida' }, 'maleta')).toBe('vacía');
  });

  it('si el parámetro es otra maleta, solo la vacía haberla dado con `std::move`', () => {
    expect(valor({ argumento: 'azul', parametro: 'T', entrega: 'move' }, 'maleta')).toBe('llena');
    expect(valor({ argumento: 'movida', parametro: 'T', entrega: 'nombre' }, 'maleta')).toBe('vacía');
  });
});

describe('las piezas', () => {
  it('antes de deducir nada, el parámetro se lee como está escrito', () => {
    const estado = motor.iniciar(AZUL);
    expect(motor.examinar(estado, 't')?.valor).toBe('sin deducir');
    expect(motor.examinar(estado, 'parametro')?.valor).toBe('`T&&`');
    expect(motor.examinar(estado, 'facturar')?.valor).toBe('todavía nada');
  });

  it('sin entrega no hay a quién entregársela', () => {
    expect(motor.piezas(motor.iniciar({ ...AZUL, entrega: null }))).toEqual([
      'maleta',
      'argumento',
      't',
      'parametro',
    ]);
  });
});

describe('las preguntas', () => {
  it('son todas distintas', () => {
    const preguntas = mesaDelColapsador.escenarios.flatMap(({ prediccion }) => prediccion?.pregunta ?? []);
    expect(new Set(preguntas).size).toBe(preguntas.length);
    expect(preguntas).toHaveLength(mesaDelColapsador.escenarios.length - 1);
  });
});
