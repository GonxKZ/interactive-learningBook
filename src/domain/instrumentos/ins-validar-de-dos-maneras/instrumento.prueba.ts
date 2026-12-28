import { describe, expect, it } from 'vitest';
import { mesaDeValidar, TODO_MAL } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';
import { CAMPOS, elSiguiente, envios, quejaDe, quejasDe, VALORES } from './validar.ts';
import type { Campo, Formulario } from './validar.ts';

const { motor } = mesaDeValidar;
const SIGUE: Accion = { tipo: 'sigue' };
const toca = (campo: Campo): Accion => ({ tipo: 'escribe', campo });

const hacer = (formulario: Formulario, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar({ formulario });
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const entero = (formulario: Formulario) => hacer(formulario, SIGUE, SIGUE, SIGUE, SIGUE, SIGUE);
const TODOS: readonly Formulario[] = VALORES.nombre.flatMap((nombre) =>
  VALORES.edad.flatMap((edad) =>
    VALORES.distancia.flatMap((distancia) =>
      VALORES.telefono.map((telefono) => ({ nombre, edad, distancia, telefono })),
    ),
  ),
);

describe('con todo mal', () => {
  const { estado, textos } = entero(TODO_MAL);

  it('atadas se paran en el nombre, y juntas miran los cuatro', () => {
    expect(textos).toEqual([
      'Falta el nombre. Atadas, se acaba aquí, porque la siguiente es una función que recibe el nombre. Juntas, la queja se guarda y se mira la siguiente.',
      'Juntas, otra queja, «la edad no es un número». Atadas, a esta no la llama nadie.',
      'Juntas, otra queja, «la distancia no puede ser 420». Atadas, a esta no la llama nadie.',
      'Juntas, otra queja, «al teléfono le sobran o le faltan cifras». Atadas, a esta no la llama nadie.',
      'Atadas dan una queja. Juntas, 4.',
    ]);
  });
  it('cada comprobación dice cómo ha quedado', () => {
    expect(motor.examinar(estado, 'atadas/edad')?.valor).toBe('no se llama');
    expect(motor.examinar(estado, 'juntas/edad')?.valor).toBe('mal, la edad no es un número');
    expect(motor.examinar(estado, 'atadas')?.valor).toBe('una queja');
    expect(motor.examinar(estado, 'juntas')?.valor).toBe('4 quejas');
    expect(motor.siguiente(estado)).toBeNull();
  });
});

describe('al tocar un campo', () => {
  it('cambia lo que pone y se vuelve a enviar', () => {
    const { estado, textos } = hacer(TODO_MAL, SIGUE, SIGUE, toca('nombre'));
    expect(estado).toEqual({ formulario: { ...TODO_MAL, nombre: 'Ana' }, vistos: 0, acabado: false });
    expect(textos.at(-1)).toBe('En el nombre pone ahora `Ana`. Se vuelve a enviar.');
    expect(motor.describir(toca('nombre'), estado)).toBe('Deja vacío el nombre');
  });
  it('arreglando el primero, la cadena llega al segundo', () => {
    const { estado } = hacer(TODO_MAL, toca('nombre'), SIGUE, SIGUE);
    expect(motor.examinar(estado, 'atadas/nombre')?.valor).toBe('vale');
    expect(motor.examinar(estado, 'atadas/edad')?.valor).toBe('mal, la edad no es un número');
  });
  it.each(CAMPOS)('%s: detrás de cada valor que está mal viene uno que vale', (campo) => {
    const alguno = VALORES[campo].filter((valor) => quejaDe(campo, valor) !== null);
    expect(alguno.some((valor) => quejaDe(campo, elSiguiente(campo, valor)) === null)).toBe(true);
    expect(quejaDe(campo, elSiguiente(campo, TODO_MAL[campo]))).toBeNull();
  });
});

describe('en cualquier formulario', () => {
  it('atadas dan la primera queja de las juntas', () => {
    for (const formulario of TODOS)
      expect(quejasDe('atadas', formulario)).toEqual(quejasDe('juntas', formulario).slice(0, 1));
  });
  it('los envíos son los que salen al ir arreglando lo que dicen', () => {
    for (const manera of ['atadas', 'juntas'] as const)
      for (const formulario of TODOS) {
        let [uno, veces] = [formulario, 1];
        for (let quejas = quejasDe(manera, uno); quejas.length > 0; quejas = quejasDe(manera, uno)) {
          for (const campo of quejas)
            while (quejaDe(campo, uno[campo]) !== null)
              uno = { ...uno, [campo]: elSiguiente(campo, uno[campo]) };
          veces += 1;
        }
        expect(veces, `${manera} ${JSON.stringify(formulario)}`).toBe(envios(manera, formulario));
      }
  });
  it('si está todo bien, las dos dan la inscripción', () => {
    const { estado, textos } = entero({ nombre: 'Ana', edad: '34', distancia: '10', telefono: '600123456' });
    expect(textos.at(-1)).toBe('Las dos dan lo mismo, la inscripción.');
    expect(motor.examinar(estado, 'atadas')?.valor).toBe('la inscripción');
  });
});
