import { describe, expect, test } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { candidatosReescritos, haAcabado, laRespuesta } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';
import type { Pregunta } from './reescribir.ts';

const { motor, escenarios } = candidatosReescritos;
probarMesa(candidatosReescritos);

const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const abrir = (mas: Partial<Pregunta> = {}): Estado =>
  motor.iniciar({ tiene: ['==', '<=>'], operador: '<', izquierda: 'a', derecha: 'b', ...mas });
const contarUna = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
function contar(estado: Estado): readonly string[] {
  const accion = motor.siguiente(estado);
  return accion === null ? [] : [contarUna(estado, accion), ...contar(dar(estado, accion))];
}

test('prueba las tres maneras, elige una y hace la cuenta', () => {
  expect(contar(abrir())).toEqual([
    'Tal como está, `a < b` llamaría a `a.operator<(b)`. No vale, porque en la clase no hay `operator<`.',
    'Con `<=>` se escribe `(a <=> b) < 0`. Vale.',
    'Dándole la vuelta queda `0 < (b <=> a)`. Vale.',
    'Valen dos, y gana la que deja los operandos en su sitio.',
    'Se llama a `a.operator<=>(b)`. El 10 es menor que el 20, y devuelve `less`.',
    '`less < 0` es verdadero, y esa es la respuesta de `a < b`.',
  ]);
});

test('con el número delante, solo vale del revés', () => {
  expect(contar(abrir({ izquierda: '15' }))).toEqual([
    'Tal como está, `15 < b` llamaría a un método de `15`. No vale, porque un `int` no tiene métodos.',
    'Con `<=>` se escribe `(15 <=> b) < 0`. No vale, porque un `int` no tiene métodos.',
    'Dándole la vuelta queda `0 < (b <=> 15)`. Vale.',
    'Solo vale una, y es la que se usa.',
    'Se llama a `b.operator<=>(15)`. El 20 es mayor que el 15, y devuelve `greater`.',
    '`0 < greater` es verdadero, y esa es la respuesta de `15 < b`.',
  ]);
});

describe('la igualdad', () => {
  test('un `!=` se contesta con el `==`', () => {
    expect(contar(abrir({ operador: '!=' })).slice(-2)).toEqual([
      'Se llama a `a.operator==(b)`. El 10 y el 20 no son iguales, y devuelve `false`.',
      '`!false` es verdadero, y esa es la respuesta de `a != b`.',
    ]);
  });

  test('un `==` no necesita más cuentas', () => {
    expect(contar(abrir({ operador: '==' })).at(-1)).toBe(
      'Se llama a `a.operator==(b)`. El 10 y el 20 no son iguales, y devuelve `false`.',
    );
  });

  test('con solo `<=>` no compila', () => {
    expect(contar(abrir({ tiene: ['<=>'], operador: '==' })).at(-1)).toBe(
      'Dándole la vuelta queda `b == a`. No vale, porque en la clase no hay `operator==`. No vale ninguna, y no compila.',
    );
  });

  test('un `!=` escrito a mano deja al `==` sin reescribir', () => {
    expect(contar(abrir({ tiene: ['==', '!='], operador: '==', izquierda: '15' })).at(-1)).toContain(
      'No vale, porque la clase tiene también un `operator!=`, y entonces el `==` no se usa para escribir otras.',
    );
  });
});

describe('poner y quitar operadores', () => {
  test('al acabar, contesta otro', () => {
    const final = terminar(motor, abrir());
    expect(contarUna(final, { tipo: 'cambiar', funcion: '<' })).toBe(
      'Ahora la clase tiene `operator<`. A `a < b` le contesta `a.operator<(b)`, y es verdadero.',
    );
    const con = dar(final, { tipo: 'cambiar', funcion: '<' });
    expect(haAcabado(con)).toBe(true);
    expect(dar(con, { tipo: 'cambiar', funcion: '<' })).toEqual(final);
    expect(contarUna(final, { tipo: 'cambiar', funcion: '<=>' })).toBe(
      'La clase ya no tiene `operator<=>`. A `a < b` no le contesta nadie, y no compila.',
    );
  });

  test('a medias, lo mirado sigue mirado hasta donde haya cambiado algo', () => {
    const aMedias = dar(abrir(), { tipo: 'seguir' }, { tipo: 'seguir' }, { tipo: 'seguir' });
    expect(dar(aMedias, { tipo: 'cambiar', funcion: '!=' }).dados).toBe(3);
    expect(dar(aMedias, { tipo: 'cambiar', funcion: '<=>' }).dados).toBe(2);
    expect(dar(aMedias, { tipo: 'cambiar', funcion: '<' }).dados).toBe(1);
  });
});

test('las respuestas salen de las historias', () => {
  const respuestas = escenarios.flatMap(({ configuracion, prediccion }) => {
    if (prediccion?.segun !== 'esta-historia') return [];
    const estado = terminar(motor, motor.iniciar(configuracion));
    return [prediccion.opciones[prediccion.correcta([{ estado, terminada: true }])]];
  });
  expect(respuestas).toEqual(['Se llama a `operator<=>`', 'Se llama a un método de `b`', 'No']);
});

test('mientras no se acaba, no hay respuesta', () => {
  expect(laRespuesta(abrir())).toBeNull();
  expect(laRespuesta(terminar(motor, abrir()))).toBe(true);
});
