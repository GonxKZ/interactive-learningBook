import { describe, expect, it } from 'vitest';
import { escribir, leer, seLee } from './expresion.ts';
import { mesaDelPaso } from './instrumento.ts';
import { AL_EMPEZAR, delArgumento, dondeMira, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import {
  ARGUMENTOS,
  escribirLlamada,
  FUERA,
  leerLlamada,
  preparar,
  PROCEDIMIENTOS,
} from './procedimientos.ts';

function historia(configuracion: Partial<Configuracion>) {
  const procedimiento = configuracion.procedimiento ?? 'suma';
  let estado: Estado = motor.iniciar({
    procedimiento,
    argumentos: ARGUMENTOS[procedimiento],
    porValor: [],
    renombra: true,
    ...configuracion,
  });
  const estados = [estado];
  const sucesos: Suceso[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    sucesos.push(...paso.sucesos);
    estado = paso.estado;
    estados.push(estado);
  }
  return { estado, estados, sucesos, textos: sucesos.map((suceso) => motor.narrar(suceso).texto) };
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
    expect(delArgumento(estado, 'x')).toHaveLength(calculado);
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

  it('por valor se calcula antes de que existan las variables de dentro', () => {
    const llamada = { procedimiento: 'cambia', argumentos: { x: 't', y: 'i' }, porValor: ['x'] } as const;
    for (const renombra of [true, false]) {
      const { fin, memoria } = historia({ ...llamada, renombra }).estado;
      expect(fin).toBe('bien');
      expect(memoria.variables).toEqual({ i: 7, t: 7 });
    }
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

describe('las veces que se calcula un argumento', () => {
  const de = (cual: string, configuracion: Partial<Configuracion>) =>
    delArgumento(historia(configuracion).estado, cual).map(({ valor, sitio }) => sitio ?? valor);

  it('por nombre da un número en cada vuelta, y por valor, uno solo', () => {
    expect(de('x', { porValor: ['n'] })).toEqual([2, 4, 1, 3]);
    expect(de('x', { porValor: ['x', 'n'] })).toEqual([1]);
  });

  it('si es donde se guarda, se apunta el sitio que es en ese momento', () => {
    expect(de('x', { procedimiento: 'cambia' })).toEqual([3, 'i']);
    expect(de('y', { procedimiento: 'cambia' })).toEqual([1, 'v[1]']);
  });

  it('cada paso dice en qué variable ha escrito', () => {
    const escritos = (configuracion: Partial<Configuracion>) =>
      historia(configuracion).sucesos.map((suceso) => (suceso.tipo === 'hace' ? suceso.destino : null));
    expect(escritos({ procedimiento: 'cambia' })).toEqual(['dentro/t', 'fuera/i', 'fuera/v/1']);
    expect(escritos({ procedimiento: 'cuadrado', porValor: ['x'] })).toEqual(['dentro/x', 'dentro/cuadrado']);
    // Mirar si queda otra vuelta no escribe nada.
    expect(escritos({ argumentos: { ...ARGUMENTOS.suma, n: '0' }, porValor: ['n'] })).toEqual([
      'dentro/n',
      'dentro/s',
      'fuera/i',
      null,
      'dentro/suma',
    ]);
  });
});

describe('las variables que mira un argumento', () => {
  const al = (configuracion: Partial<Configuracion>, cual: string) =>
    historia(configuracion).estados.map((estado) => dondeMira(estado, cual));

  it('la segunda de `cambia` se va a otro elemento en cuanto cambia la primera', () => {
    const i = [['fuera/i'], ['fuera/i'], ['fuera/i'], ['fuera/i']];
    expect(al({ procedimiento: 'cambia' }, 'x')).toEqual(i);
    expect(al({ procedimiento: 'cambia' }, 'y')).toEqual([
      ['fuera/v/3'],
      ['fuera/v/3'],
      ['fuera/v/1'],
      ['fuera/v/1'],
    ]);
  });

  it.each([
    ['v[i] + 1', ['fuera/v/3']],
    ['i × i - t', ['fuera/i', 'fuera/t']],
    ['v[v[4]]', ['fuera/v/3']],
    ['4', []],
    ['v[t]', []],
  ])('en `%s`', (x, donde) => {
    expect(al({ procedimiento: 'cuadrado', argumentos: { x } }, 'x')[0]).toEqual(donde);
  });

  it('por valor deja de mirar en cuanto se calcula, porque ya tiene la suya', () => {
    expect(al({ procedimiento: 'cuadrado', porValor: ['x'] }, 'x')).toEqual([['fuera/v/3'], [], []]);
  });

  it('sin cambiar los nombres que chocan, se queda con la de dentro', () => {
    const llamada = { procedimiento: 'cambia', argumentos: { x: 't', y: 'i' } } as const;
    expect(al(llamada, 'x')[0]).toEqual(['fuera/t']);
    expect(al({ ...llamada, renombra: false }, 'x')[0]).toEqual(['dentro/t']);
  });

  it('si la llamada no se lee, tampoco', () => {
    expect(al({ procedimiento: 'cuadrado', argumentos: { x: 'v[' } }, 'x')).toEqual([[]]);
  });
});

describe('las piezas', () => {
  const ver = (configuracion: Partial<Configuracion>, id: string) => {
    const pieza = motor.examinar(historia(configuracion).estados[0] ?? historia({}).estado, id);
    return pieza?.relaciones.map(({ tipo, hacia, explicacion }) => [tipo, hacia, explicacion]);
  };

  it('cada elemento del array se puede mirar', () => {
    const { estado } = historia({ procedimiento: 'cambia' });
    expect(motor.examinar(estado, 'fuera/v')?.partes).toEqual([1, 2, 3, 4].map((cual) => `fuera/v/${cual}`));
    expect(motor.examinar(estado, 'fuera/v/1')).toMatchObject({
      nombre: '`v[1]`',
      valor: '3',
      padre: 'fuera/v',
    });
    expect(motor.examinar(estado, 'fuera/v/5')).toBeNull();
    expect(motor.examinar(estado, 'fuera/i/1')).toBeNull();
  });

  it('un argumento por valor le da su número a una variable nueva', () => {
    const alimenta = ['alimenta', 'dentro/x', 'Se calcula al entrar y se guarda en una variable nueva.'];
    expect(ver({ procedimiento: 'cuadrado', porValor: ['x'] }, 'argumentos/x')).toEqual([
      alimenta,
      ['apunta', 'fuera/v/3', 'Hace falta para calcular `v[i] + 1`.'],
    ]);
    expect(
      ver({ procedimiento: 'cuadrado', argumentos: { x: 't' }, porValor: ['x'] }, 'argumentos/x'),
    ).toEqual([alimenta, ['apunta', 'fuera/t', 'Hace falta para calcular `t`.']]);
  });

  it('uno por nombre está en el programa y mira las variables de quien llama', () => {
    const enElPrograma = ['transforma', 'programa', 'Está escrito en todos los sitios donde ponía `x`.'];
    expect(ver({ procedimiento: 'cambia' }, 'argumentos/x')).toEqual([
      enElPrograma,
      ['apunta', 'fuera/i', 'Es esa misma variable, sin ninguna copia.'],
    ]);
    expect(ver({ procedimiento: 'cuadrado', argumentos: { x: 'v[i]' } }, 'argumentos/x')).toEqual([
      enElPrograma,
      ['apunta', 'fuera/v/3', 'Ahora mismo, `v[i]` es `v[3]`.'],
    ]);
    expect(ver({ procedimiento: 'cuadrado' }, 'argumentos/x')).toEqual([
      enElPrograma,
      ['apunta', 'fuera/v/3', 'Hace falta para calcular `v[i] + 1`.'],
    ]);
    expect(
      ver({ procedimiento: 'cambia', argumentos: { x: 't', y: 'i' }, renombra: false }, 'argumentos/x'),
    ).toEqual([
      enElPrograma,
      ['apunta', 'dentro/t', 'Quien llama tiene otra `t`, y aquí se confunde con esta.'],
    ]);
  });
});

describe('la llamada entera', () => {
  it.each([
    ['suma(i, v[i], 4)', 'suma', { k: 'i', x: 'v[i]', n: '4' }],
    [' Cuadrado ( v[i]*2 ) ', 'cuadrado', { x: 'v[i]×2' }],
    ['cambia((i + 1), v[(i)])', 'cambia', { x: '(i + 1)', y: 'v[(i)]' }],
  ])('%s', (texto, procedimiento, argumentos) => {
    expect(leerLlamada(texto)).toEqual({ procedimiento, argumentos });
  });

  it.each([
    ['suma', 'Se escribe el procedimiento y, entre paréntesis, los argumentos, como en `suma(i, v[i], 4)`'],
    ['resta(i)', 'No hay ningún procedimiento que se llame `resta`. Están `suma`, `cuadrado` y `cambia`'],
    ['cambia(i)', '`cambia` lleva 2 argumentos, y aquí hay 1'],
    ['cuadrado(i, t)', '`cuadrado` lleva 1 argumento, y aquí hay 2'],
    ['cuadrado(1 + 1 + 1 + 1 + 1 + 1 + 1)', 'En un argumento caben 24 letras'],
  ])('«%s» no se lee', (texto, porque) => {
    expect(leerLlamada(texto)).toEqual({ tipo: 'no-se-lee', porque });
  });

  it('se escribe como se lee', () => {
    const argumentos = ARGUMENTOS.suma;
    expect(escribirLlamada({ procedimiento: 'suma', argumentos })).toBe('suma(i, v[i], 4)');
    expect(leerLlamada('suma(i, v[i], 4)')).toEqual({ procedimiento: 'suma', argumentos });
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

describe('las escenas', () => {
  /** Los pasos que hay hasta que no queda nada por ocurrir. */
  const hastaElFinal = (desde: Estado): readonly [Estado, number] => {
    let [estado, pasos] = [desde, 0];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      estado = motor.reducir(estado, accion).estado;
      pasos += 1;
    }
    return [estado, pasos];
  };

  it.each(mesaDelPaso.escenarios)(
    'en «$id», tocar una pestaña al acabar da para llegar otra vez al final',
    ({ configuracion, comparar, horizonte }) => {
      const tocadas = [configuracion, comparar?.configuracion ?? configuracion].flatMap((una) => {
        const [acabada, pasos] = hastaElFinal(motor.iniciar(una));
        return PROCEDIMIENTOS[una.procedimiento].parametros.map((parametro) => {
          const tocada = motor.reducir(acabada, { tipo: 'cambia-el-modo', parametro }).estado;
          return pasos + 1 + hastaElFinal(tocada)[1];
        });
      });
      expect(Math.max(...tocadas)).toBeLessThanOrEqual(horizonte);
    },
  );
});
