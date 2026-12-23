import { describe, expect, it } from 'vitest';
import { escribir, leer, seLee } from './expresion.ts';
import { AL_EMPEZAR, motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { ARGUMENTOS, FUERA, preparar } from './procedimientos.ts';

function historia(configuracion: Partial<Configuracion>) {
  const procedimiento = configuracion.procedimiento ?? 'suma';
  let estado: Estado = motor.iniciar({
    procedimiento,
    argumentos: ARGUMENTOS[procedimiento],
    porValor: [],
    renombra: true,
    ...configuracion,
  });
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos };
}

const texto = (llamada: Configuracion): string => {
  const preparado = preparar(llamada);
  return preparado.tipo === 'no-se-lee'
    ? preparado.porque
    : preparado.lineas
        .map(({ nivel, trozos }) => '  '.repeat(nivel) + trozos.map((trozo) => trozo.texto).join(''))
        .join('\n');
};

describe('los argumentos', () => {
  it.each([
    ['v[i]', 'v[i]'],
    ['v[i]*v[i]', 'v[i] × v[i]'],
    ['1 / i', '1 / i'],
    ['(i + 1) × 2', '(i + 1) × 2'],
    ['i - (t - 1)', 'i - (t - 1)'],
    ['v[v[1] + 1]', 'v[v[1] + 1]'],
  ])('%s', (escrito, igual) => {
    const leido = leer(escrito, FUERA);
    expect(seLee(leido) ? escribir(leido) : leido.porque).toBe(igual);
  });

  it.each([
    ['', 'Se acaba el texto y falta algo'],
    ['q', 'Quien llama no tiene ninguna variable que se llame `q`'],
    ['v', '`v` es un array, y hay que decir qué elemento, como en `v[1]`'],
    ['v[i', 'Falta un `]`'],
    ['i i', 'Sobra algo a partir de `i`'],
    ['+ 3', '`+` no puede ir ahí'],
  ])('«%s» no se lee', (escrito, porque) => {
    expect(leer(escrito, FUERA)).toEqual({ tipo: 'no-se-lee', porque });
  });
});

describe('lo que queda después de sustituir', () => {
  it('por nombre, la fórmula se escribe en el sitio del parámetro', () => {
    expect(
      texto({
        procedimiento: 'suma',
        argumentos: { k: 'i', x: 'v[i] - 1', n: '4' },
        porValor: ['n'],
        renombra: true,
      }),
    ).toBe(
      [
        'begin integer n;',
        '  n := 4;',
        '  begin real s;',
        '    s := 0;',
        '    for i := 1 step 1 until n do',
        '      s := s + (v[i] - 1);',
        '    suma := s',
        '  end',
        'end',
      ].join('\n'),
    );
  });

  it('una variable de dentro que se llame igual que algo de fuera cambia de nombre', () => {
    const llamada = {
      procedimiento: 'cambia',
      argumentos: { x: 't', y: 'i' },
      porValor: [],
      renombra: true,
    } as const;
    expect(texto(llamada)).toBe('begin integer t1;\n  t1 := t;\n  t := i;\n  i := t1\nend');
    expect(texto({ ...llamada, renombra: false })).toBe(
      'begin integer t;\n  t := t;\n  t := i;\n  i := t\nend',
    );
  });

  it('no se puede dar un valor a una cuenta', () => {
    expect(
      texto({ procedimiento: 'cambia', argumentos: { x: 'i + 1', y: 't' }, porValor: [], renombra: true }),
    ).toBe('El procedimiento le da valores a `x`, y a `i + 1` no se le puede dar ninguno');
  });
});

describe('lo que da cada llamada', () => {
  it.each([
    [{ x: 'v[i]' }, [], 10, 4],
    [{ x: 'v[i]' }, ['x'], 4, 1],
    [{ x: 'i × i' }, ['n'], 30, 4],
    [{ x: '1' }, ['k', 'n'], 4, 4],
  ])('suma con %o y %o por valor', (nuevo, porValor, da, calculado) => {
    const { estado } = historia({ argumentos: { ...ARGUMENTOS.suma, ...nuevo }, porValor });
    expect(estado.fin).toBe('bien');
    expect(estado.memoria.dentro['suma']).toBe(da);
    expect(estado.veces['x']).toBe(calculado);
  });

  it('por nombre, el bucle cambia la variable de quien llama', () => {
    expect(historia({}).estado.memoria.variables['i']).toBe(5);
    expect(historia({ porValor: ['k', 'x', 'n'] }).estado.memoria.variables['i']).toBe(3);
  });

  it('cambiar `i` y `v[i]` escribe en otro elemento', () => {
    const { memoria } = historia({ procedimiento: 'cambia' }).estado;
    expect(memoria.variables['i']).toBe(1);
    expect(memoria.v).toEqual([3, 4, 1, 3]);
  });

  it('sin cambiar los nombres que chocan, la `t` de fuera no se entera', () => {
    const llamada = { procedimiento: 'cambia', argumentos: { x: 't', y: 'i' } } as const;
    expect(historia(llamada).estado.memoria.variables).toEqual({ i: 7, t: 3 });
    expect(historia({ ...llamada, renombra: false }).estado).toMatchObject({
      fin: { porque: '`t` no vale nada todavía' },
      memoria: { variables: AL_EMPEZAR.variables },
    });
  });

  it.each([
    [{ x: 'v[i + 1]' }, 'No hay ningún `v[5]`. Van del 1 al 4'],
    [{ x: '1 / (i - 2)' }, 'Hay que dividir entre cero'],
  ])('se para con %o', (nuevo, porque) => {
    const { estado, textos } = historia({ argumentos: { ...ARGUMENTOS.suma, ...nuevo } });
    expect(estado.fin).toEqual({ tipo: 'tropiezo', porque });
    expect(textos.at(-1)).toBe(`${porque}. El programa se para.`);
  });

  it('un bucle que no llega nunca se corta', () => {
    expect(historia({ argumentos: { ...ARGUMENTOS.suma, x: '1', n: 'i + 1' } }).estado.fin).toBe('no-acaba');
  });
});

describe('lo que se cuenta', () => {
  it('de una suma por nombre', () => {
    expect(historia({ argumentos: { ...ARGUMENTOS.suma, n: '1' }, porValor: ['n'] }).textos).toEqual([
      'Antes de empezar se calcula `1`, que da 1, y se guarda en `n`.',
      '`s` pasa a valer 0.',
      'Empieza el bucle, y `i` pasa a valer 1. Para eso se ha calculado el argumento de `k` una vez.',
      'Se compara `i` con 1 para saber si queda otra vuelta. Para eso se ha calculado el argumento de `k` una vez.',
      '`s` pasa a valer 2. Para eso se ha calculado el argumento de `x` una vez.',
      'Se suma uno, y `i` pasa a valer 2. Para eso se ha calculado el argumento de `k` una vez.',
      'Se compara `i` con 1 para saber si queda otra vuelta. Para eso se ha calculado el argumento de `k` una vez.',
      '`suma` pasa a valer 2. Con eso acaba.',
    ]);
  });

  it('las acciones que no van a ninguna parte se explican', () => {
    const { estado } = historia({ procedimiento: 'cuadrado' });
    const hace = (accion: Accion): string =>
      motor
        .reducir(estado, accion)
        .sucesos.map((suceso) => motor.narrar(suceso).texto)
        .join(' ');
    expect(hace({ tipo: 'sigue' })).toBe('No queda nada por hacer.');
    expect(hace({ tipo: 'cambia-el-modo', parametro: 'y' })).toBe(
      'Este procedimiento no tiene ningún parámetro `y`.',
    );
  });
});
