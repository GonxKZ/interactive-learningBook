import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cajaDelCapitulo, dibujar } from './caja.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { hojaDe, primeraSalida } from './estado.ts';
import { motor } from './motor.ts';

const base: Configuracion = { caja: cajaDelCapitulo, rebote: true, conjetura: null };
const PASO: Accion = { tipo: 'paso' };

function tras(acciones: readonly Accion[], configuracion: Partial<Configuracion> = {}): Estado {
  return acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ ...base, ...configuracion }),
  );
}
const pasos = (cuantos: number): readonly Accion[] => Array.from({ length: cuantos }, () => PASO);
/** Lo que se cuenta del último paso de una lista de acciones. */
function contar(acciones: readonly Accion[], configuracion: Partial<Configuracion> = {}): readonly string[] {
  const ultima = acciones.at(-1) ?? PASO;
  const { sucesos } = motor.reducir(tras(acciones.slice(0, -1), configuracion), ultima);
  return sucesos.map((suceso) => motor.narrar(suceso).texto);
}
function pieza(estado: Estado, id: string): PiezaViva {
  const hallada = motor.examinar(estado, id);
  if (hallada === null) throw new Error(`no hay ninguna pieza ${id}`);
  return hallada;
}

describe('dar pasos', () => {
  it('escribe la misma hoja que hay impresa en el capítulo', () => {
    expect(hojaDe(tras(pasos(9))).map(dibujar)).toEqual([
      'o..o...o.o',
      '.oo.....o.',
      '.oo....o.o',
      'o..o..o.o.',
      '.o..oo.o..',
      '..o.ooo...',
      '...o.oo...',
      '..o.o..o..',
      '.o.o.o..o.',
      'o.o...o..o',
    ]);
  });

  it('el primer paso cuenta que C y D acaban juntas', () => {
    expect(contar(pasos(1))).toEqual([
      'En t = 1 cada una ha avanzado una casilla.',
      'C y D están juntas en la casilla 8.',
    ]);
  });

  it('el segundo, que A y B se han cruzado', () => {
    expect(contar(pasos(2))).toEqual([
      'En t = 2 cada una ha avanzado una casilla.',
      'A y B se han cambiado la casilla, la 1 por la 2, y en ningún instante han estado juntas.',
    ]);
  });

  it('el tercero, por qué rebota C', () => {
    expect(contar(pasos(3))).toEqual([
      'En t = 3 cada una ha avanzado una casilla.',
      'C estaba en la 9 y 9 + 1 = 10 cae fuera. Cambia de sentido y pasa a la 8.',
    ]);
  });

  it('y el cuarto, por qué rebota B en la otra pared', () => {
    expect(contar(pasos(4))[1]).toBe(
      'B estaba en la 0 y 0 − 1 = −1 cae fuera. Cambia de sentido y pasa a la 1.',
    );
  });

  it('sin rebote, C se sale en t = 3 y B en t = 4', () => {
    expect(contar(pasos(3), { rebote: false })).toContain(
      'C se ha salido de la caja. Le toca la casilla 10, que no existe.',
    );
    expect(contar(pasos(4), { rebote: false })).toContain(
      'B se ha salido de la caja. Le toca la casilla −1, que no existe.',
    );
    // Solo se cuenta al salir. En t = 5 las dos siguen alejándose y no hay nada nuevo que decir.
    expect(contar(pasos(5), { rebote: false }).filter((texto) => texto.includes('se ha salido'))).toEqual([]);
  });

  it('avisa cuando la caja vuelve a un estado por el que ya había pasado', () => {
    expect(contar(pasos(18))).toContain(
      'El dibujo es el de t = 0, pero no el estado, porque alguna va hacia el otro lado.',
    );
    expect(contar(pasos(19))).toContain(
      'Todo está como en t = 1. Desde aquí se repite lo mismo cada 18 pasos.',
    );
  });
});

describe('mover una partícula con la mano', () => {
  const ponA = (casilla: number): Accion => ({ tipo: 'poner', nombre: 'A', casilla });

  it('la cambia de casilla y empieza de nuevo, con las demás donde empezaron', () => {
    const estado = tras([...pasos(3), ponA(4)]);
    expect(estado.t).toBe(0);
    expect(estado.ahora.particulas.map(({ x }) => x)).toEqual([4, 3, 7, 9]);
    expect(contar([...pasos(3), ponA(4)])).toEqual([
      'A sale ahora de la casilla 4, y todo vuelve a empezar en t = 0.',
    ]);
  });

  it('desde las casillas impares A se junta con las otras tres antes del décimo paso, y desde las pares con ninguna', () => {
    const conQuien = Array.from({ length: 10 }, (_, casilla) => {
      const vistas = hojaDe(tras([ponA(casilla), ...pasos(9)])).flatMap(({ particulas }) => {
        const [a, ...otras] = particulas;
        return otras.filter(({ x }) => x === a?.x).map(({ nombre }) => nombre);
      });
      return [...new Set(vistas)].sort().join('');
    });
    expect(conQuien).toEqual(['', 'BCD', '', 'BCD', '', 'BCD', '', 'BCD', '', 'BCD']);
  });

  it('se puede dar la vuelta a una', () => {
    const estado = tras([...pasos(2), { tipo: 'girar', nombre: 'B' }]);
    expect(estado).toMatchObject({ t: 0 });
    expect(estado.ahora.particulas[1]).toEqual({ nombre: 'B', x: 3, v: 1 });
  });

  it.each<[string, Accion, string]>([
    ['una casilla que no existe', ponA(10), 'La casilla 10 no existe. La caja va de la 0 a la 9.'],
    ['media casilla', ponA(1.5), 'No hay medias casillas. La caja va de la 0 a la 9.'],
    ['una que no está', { tipo: 'girar', nombre: 'Z' }, 'En esta caja no hay ninguna partícula Z.'],
    ['donde ya estaba', ponA(0), 'A ya salía de la casilla 0.'],
  ])('con %s no cambia nada y dice por qué', (_, accion, texto) => {
    const antes = tras([]);
    const { estado, sucesos } = motor.reducir(antes, accion);
    expect(estado).toBe(antes);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([texto]);
  });
});

describe('lo que se puede señalar', () => {
  it('cada partícula cuelga de su casilla y cambia de casilla sin cambiar de nombre', () => {
    expect(pieza(tras([]), 'particula-b').padre).toBe('casilla-3');
    expect(pieza(tras(pasos(1)), 'particula-b').padre).toBe('casilla-2');
    expect(pieza(tras(pasos(1)), 'casilla-8')).toMatchObject({
      valor: 'C y D',
      partes: ['particula-c', 'particula-d'],
    });
    expect(pieza(tras([]), 'casilla-1').valor).toBe('vacía');
  });

  it('la posición dice de dónde sale su valor y cuál será el siguiente', () => {
    expect(pieza(tras(pasos(1)), 'particula-b/x')).toMatchObject({
      valor: '2',
      explicacion: 'Estaba en la 3 con velocidad −1, y 3 − 1 = 2. En el paso siguiente le tocará 2 − 1 = 1.',
    });
    expect(pieza(tras([]), 'particula-a/x').explicacion).toBe(
      'Es la casilla de la que sale. En el paso siguiente le tocará 0 + 1 = 1.',
    );
  });

  it('la velocidad dice si acaba de rebotar o si va a rebotar', () => {
    expect(pieza(tras(pasos(2)), 'particula-c/v').explicacion).toBe(
      'Va hacia la derecha. En el paso siguiente 9 + 1 = 10 cae fuera, así que cambiará a −1.',
    );
    expect(pieza(tras(pasos(3)), 'particula-c/v').explicacion).toBe(
      'Va hacia la izquierda. Acaba de cambiar, porque 9 + 1 = 10 caía fuera de la caja.',
    );
    expect(pieza(tras([]), 'particula-c/v').explicacion).toBe(
      'Va hacia la derecha y seguirá así mientras no se salga de la caja.',
    );
  });

  it('la que se sale deja de colgar de una casilla', () => {
    const fuera = tras(pasos(3), { rebote: false });
    expect(pieza(fuera, 'particula-c')).toMatchObject({ padre: null, valor: 'casilla 10, +1' });
    expect(motor.piezas(fuera)).toContain('particula-c');
    expect(motor.piezas(tras(pasos(3)))).not.toContain('particula-c');
  });

  it('la nota lleva los ocho números que hacen falta para seguir', () => {
    expect(pieza(tras(pasos(1)), 'nota').valor).toBe('A 1 +1, B 2 −1, C 8 +1, D 8 −1');
  });

  it('la hoja tiene una fila por instante', () => {
    const hoja = pieza(tras(pasos(2)), 'hoja');
    expect(hoja.partes).toEqual(['hoja/t-0', 'hoja/t-1', 'hoja/t-2']);
    expect(pieza(tras(pasos(2)), 'hoja/t-1').valor).toBe('.oo.....o.');
    expect(motor.examinar(tras(pasos(2)), 'hoja/t-3')).toBeNull();
  });

  it('la frase y su prueba solo están cuando se examina una', () => {
    expect(motor.piezas(tras([]))).toEqual(['caja', 'regla', 'nota', 'hoja']);
    expect(motor.piezas(tras([], { conjetura: 'bandos' }))).toEqual(['caja', 'regla', 'frase']);
    expect(motor.examinar(tras([]), 'frase')).toBeNull();
    expect(motor.examinar(tras([]), 'no-existe')).toBeNull();
  });
});

describe('poner a prueba una frase', () => {
  const probar: Accion = { tipo: 'probar' };
  const prueba = (cuantas: number, conjetura: Configuracion['conjetura']) =>
    contar(
      Array.from({ length: cuantas }, () => probar),
      { conjetura },
    ).join(' ');

  it('los pares y los impares pasan los tres pasos', () => {
    expect(prueba(1, 'bandos')).toBe('Primer paso. En t = 0 la frase es cierta.');
    expect(prueba(2, 'bandos')).toContain('Segundo paso. La conserva.');
    expect(prueba(3, 'bandos')).toBe(
      'Tercer paso. De la frase sale lo que se quería. En ningún estado que la cumpla comparte A su casilla.',
    );
  });

  it('«A no comparte casilla» falla en el segundo, con un estado al que esta caja no llega', () => {
    expect(prueba(2, 'a-sola')).toBe(
      'Segundo paso. No la conserva. `o.o....o.o` la cumple y un paso después, en `.o......o.`, ya no. Esta caja no pasa nunca por ese estado, pero la frase no lo sabe.',
    );
  });

  it('«la suma es la del principio» falla en la propia caja', () => {
    expect(prueba(2, 'suma-fija')).toBe(
      'Segundo paso. No la conserva. `.oo....o.o` la cumple y un paso después, en `o..o..o.o.`, ya no. Le pasa a esta misma caja, en t = 3.',
    );
  });

  it('«la suma es impar» se conserva y se queda corta en el tercero', () => {
    expect(prueba(3, 'suma-impar')).toBe(
      'Tercer paso. La frase se queda corta. `o.....o..o` la cumple, y en ese estado A está con B en la casilla 0.',
    );
  });

  it('solo hay tres pasos', () => {
    const acabada = tras([probar, probar, probar], { conjetura: 'bandos' });
    expect(motor.siguiente(acabada)).toBeNull();
    expect(motor.reducir(acabada, probar).estado).toBe(acabada);
  });

  it('cambiar de frase empieza su prueba desde el primer paso', () => {
    const otra = tras([probar, probar, { tipo: 'proponer', conjetura: 'suma-impar' }], {
      conjetura: 'bandos',
    });
    expect(otra).toMatchObject({ conjetura: 'suma-impar', probados: 0 });
    expect(pieza(otra, 'frase').valor).toBe('La suma de las cuatro posiciones es impar');
    expect(pieza(otra, 'frase/conservar').valor).toBe('sin probar');
  });
});

describe('quién se sale primero', () => {
  it('es C, en t = 3', () => {
    expect(primeraSalida(tras(pasos(6), { rebote: false }))).toEqual({ nombres: ['C'], t: 3 });
  });

  it('con rebote no se sale nadie', () => {
    expect(primeraSalida(tras(pasos(6)))).toBeNull();
  });
});
