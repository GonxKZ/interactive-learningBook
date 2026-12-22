import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelDiagrama } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDelDiagrama;
const escena = (id: string) => {
  const encontrada = escenarios.find((escenario) => escenario.id === id);
  if (encontrada === undefined) throw new Error(`No hay escena «${id}»`);
  return encontrada;
};
const tras = (id: string, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar(escena(id).configuracion),
  );
const hastaElFinal = (estado: Estado): Estado => {
  const accion = motor.siguiente(estado);
  return accion === null ? estado : hastaElFinal(motor.reducir(estado, accion).estado);
};
const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;
const cuenta = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('hacer de compilador', () => {
  it('el programa tal cual tarda 9 ciclos y pierde uno', () => {
    const final = hastaElFinal(tras('hacer-de-compilador'));
    expect(final.ciclo).toBe(9);
    expect(valor(final, 'cuentas')).toBe('9 ciclos, CPI 2,25');
    expect(motor.examinar(final, 'cuentas')?.explicacion).toContain('una burbuja');
  });

  it('subir la suma del 9 quita la burbuja y estropea el resultado', () => {
    const movido = tras('hacer-de-compilador', { tipo: 'mover', linea: 'i3', a: 1 });
    expect(valor(movido, 'cuentas')).toBe('8 ciclos, CPI 2,00');
    expect(valor(movido, 'resultado')).toBe('`a0 = ([a0] + (a1 + 9)) ^ (a1 + 9)`');
    expect(motor.examinar(movido, 'resultado')?.explicacion).toContain('Ya no es');
  });

  it('con otro registro, el resultado vuelve a ser el del principio', () => {
    const arreglado = tras(
      'hacer-de-compilador',
      { tipo: 'mover', linea: 'i3', a: 1 },
      { tipo: 'cambiar-registro', linea: 'i3', hueco: 'rd', registro: 'a2' },
      { tipo: 'cambiar-registro', linea: 'i4', hueco: 'rs2', registro: 'a2' },
    );
    expect(valor(arreglado, 'cuentas')).toBe('8 ciclos, CPI 2,00');
    expect(valor(arreglado, 'resultado')).toBe('`a0 = ([a0] + a1) ^ (a1 + 9)`');
    expect(motor.examinar(arreglado, 'resultado')?.explicacion).not.toContain('Ya no es');
  });

  it('acepta la solución con los operandos del `xor` al revés', () => {
    const otra = tras(
      'hacer-de-compilador',
      { tipo: 'mover', linea: 'i3', a: 1 },
      { tipo: 'cambiar-registro', linea: 'i3', hueco: 'rd', registro: 't0' },
      { tipo: 'cambiar-registro', linea: 'i4', hueco: 'rs1', registro: 't0' },
    );
    const ultimo: Accion = { tipo: 'cambiar-registro', linea: 'i4', hueco: 'rs2', registro: 'a0' };
    expect(cuenta(otra, ultimo)).toBe(
      '`xor a0, t0, a1` pasa a ser `xor a0, t0, a0`. Siguen siendo 8 ciclos, y el resultado es el del principio.',
    );
  });

  it('al mover una línea, dice cuánto se gana y si el resultado sigue igual', () => {
    const inicial = tras('hacer-de-compilador');
    const subir: Accion = { tipo: 'mover', linea: 'i3', a: 1 };
    expect(cuenta(inicial, subir)).toBe(
      '`addi a1, a1, 9` pasa a la línea 2. Ahora son 8 ciclos, uno menos, pero el resultado ha cambiado.',
    );
    const subido = motor.reducir(inicial, subir).estado;
    expect(cuenta(subido, { tipo: 'mover', linea: 'i3', a: 2 })).toBe(
      '`addi a1, a1, 9` pasa a la línea 3. Ahora son 9 ciclos, uno más, y el resultado es el del principio.',
    );
    expect(cuenta(inicial, { tipo: 'cambiar-registro', linea: 'i3', hueco: 'rd', registro: 'a2' })).toBe(
      '`addi a1, a1, 9` pasa a ser `addi a2, a1, 9`. Siguen siendo 9 ciclos, pero el resultado ha cambiado.',
    );
  });

  it('el programa es una pieza que contiene las líneas en su orden de ahora', () => {
    const movido = tras('hacer-de-compilador', { tipo: 'mover', linea: 'i3', a: 1 });
    expect(motor.examinar(movido, 'programa')?.partes).toEqual(['i1', 'i3', 'i2', 'i4']);
    expect(motor.examinar(movido, 'i3')).toMatchObject({ padre: 'programa', nombre: '`addi a1, a1, 9`' });
  });

  it('mover una línea devuelve el reloj al principio', () => {
    const empezado = tras('hacer-de-compilador', { tipo: 'avanzar' });
    const mover: Accion = { tipo: 'mover', linea: 'i3', a: 1 };
    expect(motor.reducir(empezado, mover).estado.ciclo).toBe(0);
    expect(cuenta(empezado, mover)).toBe(
      '`addi a1, a1, 9` pasa a la línea 2. Ahora son 8 ciclos, uno menos, pero el resultado ha cambiado. El reloj vuelve al principio.',
    );
  });

  it('se puede volver al programa del principio', () => {
    const movido = tras('hacer-de-compilador', { tipo: 'mover', linea: 'i3', a: 1 });
    const vuelto = motor.reducir(movido, { tipo: 'volver-al-original' }).estado;
    expect(vuelto).toEqual(tras('hacer-de-compilador'));
  });
});

describe('las cuentas', () => {
  const deCuentas = (...programa: readonly string[]): string | undefined =>
    motor.examinar(motor.iniciar({ programa, atajos: false, salidas: [] }), 'cuentas')?.explicacion;

  it.each<[string, readonly string[]]>([
    [
      '1 instrucciones en 5 ciclos. No hay ninguna burbuja, y cuatro ciclos son lo que tarda la primera en llegar a WB.',
      ['add t0, a0, a1'],
    ],
    [
      '2 instrucciones en 8 ciclos. 2 son burbujas, y otros cuatro, lo que tarda la primera en llegar a WB.',
      ['add t0, a0, a1', 'add t1, t0, a1'],
    ],
    [
      '3 instrucciones en 8 ciclos. Uno es una burbuja, y otros cuatro, lo que tarda la primera en llegar a WB.',
      ['add t0, a0, a1', 'add t2, a0, a1', 'add t1, t0, a1'],
    ],
  ])('%s', (esperado, programa) => {
    expect(deCuentas(...programa)).toContain(esperado);
  });

  it('sin instrucciones no hay nada que contar', () => {
    expect(() => motor.iniciar({ programa: [], atajos: true, salidas: [] })).toThrow('alguna instrucción');
  });
});

describe('lo que supone de la memoria', () => {
  const resultado = (...programa: readonly string[]): string | undefined =>
    motor.examinar(motor.iniciar({ programa, atajos: true, salidas: [] }), 'resultado')?.explicacion;

  it('avisa si se escribe con una dirección y se usa otra que podría ser la misma', () => {
    expect(resultado('sw a2, 0(a0)', 'lw t0, 0(a1)', 'lw t1, 0(zero)')).toContain(
      'Vale si las direcciones que salen de `a0`, `a1` y `0` no son nunca la misma.',
    );
  });

  it('no avisa si nadie escribe o si todas salen del mismo sitio', () => {
    expect(resultado('lw t1, 0(a0)', 'lw t0, 0(a1)')).not.toContain('Vale si');
    expect(resultado('sw a2, 0(a0)', 'lw t0, 4(a0)')).not.toContain('Vale si');
  });
});

describe('dos parejas', () => {
  it('con las cuatro cargas delante baja de 14 ciclos a 12 y calcula lo mismo', () => {
    const inicial = tras('dos-parejas');
    const ordenado = tras(
      'dos-parejas',
      { tipo: 'mover', linea: 'i5', a: 2 },
      { tipo: 'mover', linea: 'i6', a: 3 },
      { tipo: 'mover', linea: 'i7', a: 5 },
    );
    expect(ordenado.programa.map(({ id }) => id)).toEqual(['i1', 'i2', 'i5', 'i6', 'i3', 'i7', 'i4', 'i8']);
    expect([inicial, ordenado].map(({ diagrama }) => diagrama.ciclos)).toEqual([14, 12]);
    expect(motor.examinar(ordenado, 'resultado')?.explicacion).not.toContain('Ya no es');
    expect(valor(ordenado, 'resultado')).toBe(
      '`[a0 + 8] = [a0] + [a0 + 4]` y `[a0 + 20] = [a0 + 12] - [a0 + 16]`',
    );
  });
});

describe('con atajos y sin ellos', () => {
  it('la pregunta se contesta con los dos dibujos', () => {
    const { id, prediccion } = escena('con-atajos-y-sin-ellos');
    const respuesta = responderEscena(motor, escena(id));
    if (respuesta?.clase !== 'respondida') throw new Error('la escena no tiene respuesta');
    expect(prediccion?.opciones[respuesta.opcion]).toBe('12');
    expect(respuesta.explicacion).toContain('9 con atajos');
  });
});

describe('seguir una instrucción', () => {
  it('dice en qué etapa está en cada ciclo', () => {
    const avanzar: Accion = { tipo: 'avanzar' };
    const estados = [tras('hacer-de-compilador')];
    for (let ciclo = 1; ciclo <= 9; ciclo += 1) {
      const anterior = estados.at(-1);
      if (anterior !== undefined) estados.push(motor.reducir(anterior, avanzar).estado);
    }
    expect(estados.map((estado) => valor(estado, 'i2'))).toEqual([
      'sin entrar',
      'sin entrar',
      'en IF',
      'en ID',
      'espera en ID',
      'en EX',
      'en MEM',
      'en WB',
      'terminada',
      'terminada',
    ]);
  });

  it('cuenta a quién espera y qué le falta', () => {
    const estado = tras(
      'hacer-de-compilador',
      ...Array.from({ length: 3 }, (): Accion => ({ tipo: 'avanzar' })),
    );
    expect(cuenta(estado, { tipo: 'avanzar' })).toBe(
      'Ciclo 4. `add a0, a0, a1` se queda en ID porque `lw a0, 0(a0)` aún no tiene `a0`.',
    );
  });

  it('cuenta cuándo termina una', () => {
    const estado = tras(
      'hacer-de-compilador',
      ...Array.from({ length: 4 }, (): Accion => ({ tipo: 'avanzar' })),
    );
    expect(cuenta(estado, { tipo: 'avanzar' })).toBe(
      'Ciclo 5. `lw a0, 0(a0)` escribe `a0` y termina. `add a0, a0, a1` recibe `a0` por un atajo.',
    );
  });

  it('sin atajos, espera a que el registro esté escrito', () => {
    const sinAtajos = escena('con-atajos-y-sin-ellos').comparar?.configuracion;
    if (sinAtajos === undefined) throw new Error('la escena no compara nada');
    let estado = motor.iniciar(sinAtajos);
    for (let ciclo = 1; ciclo <= 3; ciclo += 1) estado = motor.reducir(estado, { tipo: 'avanzar' }).estado;
    expect(cuenta(estado, { tipo: 'avanzar' })).toBe(
      'Ciclo 4. `add t1, t0, a1` se queda en ID porque `lw t0, 0(a0)` aún no ha escrito `t0`.',
    );
  });

  it('en los demás ciclos dice cuántas trabajan a la vez', () => {
    const estado = tras('hacer-de-compilador', { tipo: 'avanzar' });
    expect(cuenta(tras('hacer-de-compilador'), { tipo: 'avanzar' })).toBe(
      'Ciclo 1. Hay una instrucción en el cauce.',
    );
    expect(cuenta(estado, { tipo: 'avanzar' })).toBe('Ciclo 2. Hay 2 instrucciones en el cauce.');
  });

  it('una escritura termina sin dejar nada en el banco', () => {
    const final = tras('dos-parejas', ...Array.from({ length: 8 }, (): Accion => ({ tipo: 'avanzar' })));
    expect(cuenta(final, { tipo: 'avanzar' })).toBe('Ciclo 9. `sw t2, 8(a0)` termina.');
  });

  it('lo que se escribe en `zero` se pierde', () => {
    let estado = motor.iniciar({ programa: ['add zero, a0, a1'], atajos: true, salidas: [] });
    for (let ciclo = 1; ciclo <= 4; ciclo += 1) estado = motor.reducir(estado, { tipo: 'avanzar' }).estado;
    expect(cuenta(estado, { tipo: 'avanzar' })).toBe(
      'Ciclo 5. `add zero, a0, a1` termina, y su resultado se pierde, porque `zero` siempre vale 0.',
    );
  });

  it('en WB, una escritura en memoria pasa sin hacer nada', () => {
    expect(motor.examinar(tras('dos-parejas'), 'i4/wb')?.explicacion).toContain(
      'Las `sw` pasan sin hacer nada',
    );
  });

  it('cada instrucción dice de quién necesita algo y por dónde le llega', () => {
    const estado = tras('hacer-de-compilador');
    expect(motor.examinar(estado, 'i2')?.relaciones).toEqual([
      {
        tipo: 'necesita',
        hacia: 'i1',
        explicacion: 'Usa `a0`, que le llega por el atajo de detrás de MEM.',
      },
    ]);
    expect(motor.examinar(estado, 'i4')?.relaciones.map(({ explicacion }) => explicacion)).toEqual([
      'Usa `a0`, que le llega por el atajo de detrás de MEM.',
      'Usa `a1`, que le llega por el atajo de detrás de EX.',
    ]);
  });

  it('cada etapa de una instrucción dice en qué ciclos la ocupa', () => {
    const estado = tras('hacer-de-compilador');
    expect(motor.examinar(estado, 'i2/id')).toMatchObject({
      padre: 'i2',
      nombre: 'ID',
      valor: 'ciclos 3 y 4',
    });
    expect(valor(estado, 'i2/ex')).toBe('ciclo 5');
    expect(motor.examinar(estado, 'i9')).toBeNull();
    expect(motor.examinar(estado, 'i2/otra')).toBeNull();
  });
});

describe('lo que no procede', () => {
  const inicial = tras('hacer-de-compilador');
  it.each<[Accion, string]>([
    [{ tipo: 'mover', linea: 'i9', a: 0 }, 'No hay ninguna instrucción `i9`.'],
    [{ tipo: 'mover', linea: 'i1', a: 7 }, 'El programa solo tiene 4 líneas.'],
    [{ tipo: 'mover', linea: 'i1', a: -1 }, 'El programa solo tiene 4 líneas.'],
    [{ tipo: 'mover', linea: 'i1', a: 0 }, '`lw a0, 0(a0)` ya está en ese sitio.'],
    [
      { tipo: 'cambiar-registro', linea: 'i3', hueco: 'rs2', registro: 't0' },
      '`addi a1, a1, 9` no tiene ese registro.',
    ],
    [
      { tipo: 'cambiar-registro', linea: 'i3', hueco: 'rd', registro: 'a1' },
      '`addi a1, a1, 9` ya usa `a1` ahí.',
    ],
    [
      { tipo: 'cambiar-registro', linea: 'i3', hueco: 'rd', registro: 'x99' },
      'No hay ningún registro `x99`.',
    ],
    [{ tipo: 'volver-al-original' }, 'El programa ya es el del principio.'],
  ])('%j explica por qué', (accion, explicacion) => {
    expect(motor.reducir(inicial, accion).estado).toBe(inicial);
    expect(cuenta(inicial, accion)).toBe(explicacion);
  });

  it('avanzar cuando ya han salido todas', () => {
    const final = hastaElFinal(inicial);
    expect(motor.reducir(final, { tipo: 'avanzar' }).estado).toBe(final);
    expect(cuenta(final, { tipo: 'avanzar' })).toBe('Ya han terminado todas las instrucciones.');
  });
});
