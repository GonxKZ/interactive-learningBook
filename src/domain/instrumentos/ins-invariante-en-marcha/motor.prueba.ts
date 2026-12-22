import { describe, expect, it } from 'vitest';
import type { IdCuerpo } from './bucle.ts';
import { TOPE_DE_VUELTAS } from './bucle.ts';
import type { Puesta } from './estado.ts';
import { ajustarNumero, mesaDelBucle } from './instrumento.ts';
import { motor } from './motor.ts';

/** Con la demostración a la vista, como en la segunda escena. */
const vigilado: Puesta = { a: 1071, b: 462, cuerpo: 'resto', guarda: 'b-distinto-de-cero', enElSuelo: false };

function hastaElFinal(cambios: Partial<Puesta> = {}) {
  let estado = motor.iniciar({ ...vigilado, ...cambios });
  const textos: string[][] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  const pieza = (id: string) => {
    const viva = motor.examinar(estado, id);
    if (viva === null) throw new Error(`No existe «${id}»`);
    return viva;
  };
  return { estado, textos, pieza };
}

describe('Euclides, vuelta a vuelta', () => {
  const { estado, textos, pieza } = hastaElFinal();

  it('cada vuelta pasa por los tres pasos de la demostración', () => {
    expect(textos[0]).toEqual([
      'Vuelta 1. 1071 = 2 × 462 + 147, así que ahora `a` vale 462 y `b` vale 147.',
      'El máximo común divisor de los dos sigue siendo 21.',
      '`b` ha bajado de 462 a 147.',
    ]);
    expect(textos).toHaveLength(3);
  });

  it('en la última, el bucle acaba y la respuesta es buena', () => {
    expect(textos[2]).toEqual([
      'Vuelta 3. 147 = 7 × 21 + 0, así que ahora `a` vale 21 y `b` vale 0.',
      'El máximo común divisor de los dos sigue siendo 21.',
      '`b` ha bajado de 21 a 0.',
      'La condición ya no se cumple y el bucle acaba. Contesta 21, y es el mayor número que divide a 1071 y a 462.',
    ]);
    expect(motor.reducir(estado, { tipo: 'vuelta' })).toEqual({ estado, sucesos: [{ tipo: 'ya-acabo' }] });
  });

  it('las piezas dicen de dónde sale cada número', () => {
    expect(pieza('a')).toMatchObject({ valor: '21', explicacion: 'Era `b` antes de la última vuelta.' });
    expect(pieza('b')).toMatchObject({
      valor: '0',
      explicacion: 'Es lo que sobra al dividir 147 entre 21.',
    });
    expect(pieza('vueltas/vuelta-2')).toMatchObject({
      valor: '462, 147',
      explicacion: '462 = 3 × 147 + 21. La pareja siguiente es 147 y 21.',
    });
  });

  it('el suelo enseña los cuadrados de cada vuelta', () => {
    expect(pieza('suelo').partes).toEqual(['suelo/corte-1', 'suelo/corte-2', 'suelo/corte-3']);
    expect(pieza('suelo/corte-1')).toMatchObject({
      valor: '2 cuadrados de 462',
      explicacion: 'En una tira de 1071 por 462 caben 2 cuadrados de 462. Sobra otra de 147 por 462.',
    });
    expect(pieza('suelo/corte-3')).toMatchObject({
      valor: '7 cuadrados de 21',
      explicacion: 'En una tira de 147 por 21 caben 7 cuadrados de 21. No sobra nada.',
    });
  });

  it('con el pequeño delante, la primera vuelta no corta nada', () => {
    const alReves = hastaElFinal({ a: 462, b: 1071 });
    expect(alReves.pieza('suelo/corte-1')).toMatchObject({
      valor: 'ningún cuadrado',
      explicacion: '1071 no cabe en 462. La vuelta solo sirve para cambiarlos de sitio.',
    });
  });
});

describe('los cuerpos estropeados', () => {
  it('si se suma, el invariante aguanta y la variante no', () => {
    const { textos, estado } = hastaElFinal({ cuerpo: 'suma' });
    expect(textos[0]).toEqual([
      'Vuelta 1. Ahora `a` vale 1071 y `b` vale 1533.',
      'El máximo común divisor de los dos sigue siendo 21.',
      '`b` no ha bajado. Valía 462 y vale 1533, así que nada asegura que el bucle acabe.',
    ]);
    expect(textos.at(-1)?.at(-1)).toBe(
      `Van ${TOPE_DE_VUELTAS} vueltas y sigue en marcha. Que lleve tantas no demuestra que no vaya a acabar.`,
    );
    expect(estado.vueltas).toHaveLength(TOPE_DE_VUELTAS);
  });

  it('si no se hace nada, se da cuenta de que se repite', () => {
    expect(hastaElFinal({ cuerpo: 'igual' }).textos[0]?.at(-1)).toBe(
      'La pareja es la misma que al empezar la vuelta 1. Repetirá lo mismo siempre, así que no acaba.',
    );
  });

  it('si se resta 1, acaba con una respuesta que no es', () => {
    const { textos } = hastaElFinal({ a: 9, b: 6, cuerpo: 'resta-uno' });
    expect(textos[0]?.[1]).toBe(
      'El máximo común divisor de los dos es 1 y al principio era 3. El invariante se ha roto.',
    );
    expect(textos.at(-1)?.at(-1)).toBe(
      'La condición ya no se cumple y el bucle acaba. Contesta 9, pero el mayor número que divide a 9 y a 6 es 3.',
    );
  });

  it('con la otra condición llega a dividir entre 0', () => {
    const { textos, estado } = hastaElFinal({ guarda: 'a-distinto-de-b' });
    expect(textos.at(-1)).toEqual([
      'Habría que dividir 21 entre 0. La norma de C no dice qué hace un programa entonces, así que aquí se deja.',
    ]);
    expect(motor.examinar(estado, 'final')?.valor).toBe('divide entre 0');
  });

  it('solo cortan el suelo los cuerpos que cortan cuadrados', () => {
    const estado = motor.iniciar({ ...vigilado, cuerpo: 'suma' });
    expect(motor.piezas(estado)).not.toContain('suelo');
    expect(motor.examinar(estado, 'suelo')).toBeNull();
  });
});

describe('antes de la primera vuelta', () => {
  it('nada viene de ninguna parte', () => {
    const estado = motor.iniciar(vigilado);
    expect(motor.examinar(estado, 'a')?.explicacion).toBe('Es uno de los dos números del principio.');
    expect(motor.examinar(estado, 'variante')?.valor).toBe('`b` = 462');
    expect(motor.examinar(estado, 'final')?.valor).toBe('en marcha');
  });

  it('con 5 y 0 no da ninguna', () => {
    const { textos, pieza } = hastaElFinal({ a: 5, b: 0 });
    expect(textos).toEqual([]);
    expect(pieza('final')).toMatchObject({ valor: 'contesta 5' });
  });

  it('de 0 y 0 no se había prometido nada', () => {
    expect(hastaElFinal({ a: 0, b: 0 }).pieza('final').explicacion).toBe(
      'Contesta 0. Todos los números dividen a 0, así que de 0 y 0 no hay un mayor, y no se había prometido nada.',
    );
  });
});

it.each<[IdCuerpo, string]>([
  ['restas', 'Se le han quitado 462.'],
  ['intercambio', 'Lo ha dejado así la última vuelta.'],
])('con «%s», `a` explica su última vuelta', (cuerpo, explicacion) => {
  const estado = motor.reducir(motor.iniciar({ ...vigilado, cuerpo }), {
    tipo: 'vuelta',
  }).estado;
  expect(motor.examinar(estado, 'a')?.explicacion).toBe(explicacion);
});

describe('en el suelo no se habla de lo que el lector aún no ha leído', () => {
  const enElSuelo: Puesta = { ...vigilado, enElSuelo: true };

  it('es como empieza la primera escena, y solo ella', () => {
    expect(mesaDelBucle.escenarios.map(({ configuracion }) => configuracion.enElSuelo)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('cada vuelta cuenta los cuadrados que corta y lo que sobra', () => {
    expect(hastaElFinal(enElSuelo).textos).toEqual([
      ['En una tira de 1071 por 462 caben 2 cuadrados de 462. Sobra otra de 147 por 462.'],
      ['En una tira de 147 por 462 caben 3 cuadrados de 147. Sobra otra de 147 por 21.'],
      [
        'En una tira de 147 por 21 caben 7 cuadrados de 21. No sobra nada.',
        'La baldosa mide 21 centímetros. Llena el suelo con 51 a lo largo y 22 a lo ancho.',
      ],
    ]);
  });

  it('las piezas son el suelo, las cuentas y la baldosa', () => {
    const { estado, pieza } = hastaElFinal(enElSuelo);
    expect(motor.piezas(estado)).toEqual(['suelo', 'vueltas', 'baldosa']);
    expect(pieza('vueltas/vuelta-1')).toMatchObject({
      valor: '1071 = 2 × 462 + 147',
      explicacion: '462 cabe 2 veces en 1071 y sobran 147. La cuenta siguiente se hace con 462 y 147.',
    });
    expect(pieza('vueltas/vuelta-3').explicacion).toBe('21 cabe 7 veces en 147 y no sobra nada.');
    expect(pieza('baldosa')).toMatchObject({
      valor: '21 centímetros',
      explicacion: 'Hacen falta 51 a lo largo y 22 a lo ancho, y ninguna se corta.',
    });
  });

  it('lo que falta por cubrir también se señala, y la baldosa no se adelanta', () => {
    const { estado } = motor.reducir(motor.iniciar(enElSuelo), { tipo: 'vuelta' });
    expect(motor.examinar(estado, 'suelo')?.partes).toEqual(['suelo/corte-1', 'suelo/queda']);
    expect(motor.examinar(estado, 'suelo/queda')).toMatchObject({
      padre: 'suelo',
      valor: '147 por 462',
      explicacion: 'Es lo que falta por cubrir. El cuadrado más grande que cabe es de 147.',
    });
    expect(motor.examinar(estado, 'baldosa')?.valor).toBe('todavía no se sabe');
    expect(motor.examinar(estado, 'invariante')).toBeNull();
  });

  it('con el suelo cubierto no queda tira', () => {
    expect(motor.examinar(hastaElFinal(enElSuelo).estado, 'suelo/queda')).toBeNull();
  });

  it('con la baldosa no se habla en el bucle vigilado', () => {
    expect(motor.examinar(motor.iniciar(vigilado), 'baldosa')).toBeNull();
  });
});

describe('los números que escribe el lector', () => {
  it('cambian el suyo y dejan el otro', () => {
    expect(ajustarNumero(vigilado, 'a', '0036')).toEqual({ ...vigilado, a: 36 });
    expect(ajustarNumero(vigilado, 'b', '9999')).toEqual({ ...vigilado, b: 9999 });
  });

  it.each(['', '-3', '2,5', '10000', '1 2'])('«%s» no vale, y se dice por qué', (escrito) => {
    expect(ajustarNumero(vigilado, 'a', escrito)).toEqual({
      error: 'Escribe un número de 1 a 4 cifras, sin signo ni decimales.',
    });
  });
});
