import { describe, expect, it } from 'vitest';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDelContador } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const PROBAR: Accion = { tipo: 'probar' };

const configuracion: Configuracion = {
  algoritmo: 'insercion',
  entrada: 'al-reves',
  desde: 125,
  hasta: 1000,
  avance: 'doblar',
  semilla: 7,
};

const con = (cambios: Partial<Configuracion>): Estado => motor.iniciar({ ...configuracion, ...cambios });

const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const relato = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

function escena(id: string): Escenario<Configuracion, Estado, Accion> {
  const encontrada = mesaDelContador.escenarios.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return encontrada;
}

/** La escena jugada hasta donde llega. */
function final({ configuracion: cual, horizonte }: Escenario<Configuracion, Estado, Accion>): Estado {
  let estado = motor.iniciar(cual);
  for (let paso = 0; paso < horizonte; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = dar(estado, accion);
  }
  return estado;
}

describe('avanzar', () => {
  it('prueba el primer tamaño y después lo va doblando', () => {
    const estado = dar(con({}), PROBAR, PROBAR, PROBAR);
    expect(estado.filas).toEqual([
      { n: 125, pasos: 7750 },
      { n: 250, pasos: 31_125 },
      { n: 500, pasos: 124_750 },
    ]);
  });

  it('o lo hace crecer de uno en uno', () => {
    const estado = dar(
      con({ algoritmo: 'fib-recursiva', desde: 5, hasta: 8, avance: 'sumar-uno' }),
      PROBAR,
      PROBAR,
    );
    expect(estado.filas).toEqual([
      { n: 5, pasos: 15 },
      { n: 6, pasos: 25 },
    ]);
  });

  it('se para en el tamaño mayor', () => {
    const todo = dar(con({}), PROBAR, PROBAR, PROBAR, PROBAR);
    expect(todo.filas.at(-1)?.n).toBe(1000);
    expect(motor.siguiente(todo)).toBeNull();
    expect(motor.reducir(todo, PROBAR).estado).toBe(todo);
    expect(relato(todo, PROBAR)).toEqual(['La escena acaba con `n` igual a 1000.']);
  });

  it('cuenta cuántas veces más pasos ha dado', () => {
    const estado = dar(con({}), PROBAR);
    expect(relato(con({}), PROBAR)).toEqual(['Con `n` igual a 125 hace 7750 comparaciones.']);
    expect(relato(estado, PROBAR)).toEqual([
      'Con `n` igual a 250 hace 31\u202F125 comparaciones. Son 4,02 veces las que hizo con 125.',
    ]);
  });

  it('no dice «1 vez» cuando salen casi las mismas', () => {
    const estado = dar(con({}), { tipo: 'probar-con', n: 999 });
    expect(relato(estado, { tipo: 'probar-con', n: 1000 })).toEqual([
      'Con `n` igual a 1000 hace 499\u202F500 comparaciones. Vienen a ser las que hizo con 999.',
    ]);
  });

  it('nombra lo que cuenta cada algoritmo', () => {
    expect(relato(con({ algoritmo: 'uno-a-uno', desde: 1 }), PROBAR)).toEqual([
      'Con `n` igual a 1 mira 1 número.',
    ]);
    expect(relato(con({ algoritmo: 'por-mitades' }), PROBAR)).toEqual([
      'Con `n` igual a 125 mira 7 números.',
    ]);
    expect(relato(con({ algoritmo: 'fib-recursiva', desde: 5 }), PROBAR)).toEqual([
      'Con `n` igual a 5 hace 15 llamadas.',
    ]);
    expect(relato(con({ algoritmo: 'fib-con-tabla', desde: 2 }), PROBAR)).toEqual([
      'Con `n` igual a 2 hace 1 suma.',
    ]);
  });
});

describe('probar el tamaño que uno quiera', () => {
  it('lo pone en su sitio de la tabla', () => {
    const estado = dar(con({}), PROBAR, PROBAR, { tipo: 'probar-con', n: 200 });
    expect(estado.filas.map(({ n }) => n)).toEqual([125, 200, 250]);
    expect(dar(estado, PROBAR).filas.map(({ n }) => n)).toEqual([125, 200, 250, 500]);
  });

  it('sin repetir el que ya está', () => {
    const estado = dar(con({}), PROBAR);
    expect(motor.reducir(estado, { tipo: 'probar-con', n: 125 }).estado).toBe(estado);
    expect(relato(estado, { tipo: 'probar-con', n: 125 })).toEqual([
      'Con `n` igual a 125 ya está hecho. Son 7750 comparaciones.',
    ]);
  });

  it('ni aceptar los que no valen', () => {
    for (const n of [0, -3, 2.5, 1001, Number.NaN]) {
      const partida = con({});
      expect(motor.reducir(partida, { tipo: 'probar-con', n }).estado).toBe(partida);
      expect(relato(partida, { tipo: 'probar-con', n })).toEqual([
        'Tiene que ser un número entero entre 1 y 1000.',
      ]);
    }
  });

  it('dice lo que va a hacer', () => {
    expect(motor.describir(PROBAR, con({}))).toBe('Probar con `n` igual a 125');
    expect(motor.describir(PROBAR, dar(con({}), PROBAR))).toBe('Doblar `n`, de 125 a 250');
    expect(motor.describir(PROBAR, dar(con({ avance: 'sumar-uno' }), PROBAR))).toBe(
      'Sumar uno a `n`, de 125 a 126',
    );
    expect(motor.describir({ tipo: 'probar-con', n: 30 }, con({}))).toBe('Probar con `n` igual a 30');
    expect(motor.describir(PROBAR, dar(con({ hasta: 125 }), PROBAR))).toBe('No caben tamaños mayores');
  });
});

describe('las piezas', () => {
  const estado = dar(con({}), PROBAR, PROBAR);

  it('son el algoritmo, la entrada y la tabla', () => {
    expect(motor.piezas(estado)).toEqual(['algoritmo', 'entrada', 'tabla']);
    expect(motor.examinar(estado, 'algoritmo')).toMatchObject({
      nombre: 'El algoritmo',
      valor: 'ordenar por inserción',
      cifras: [{ nombre: 'qué se cuenta', valor: 'comparaciones' }],
    });
    expect(motor.examinar(estado, 'entrada')).toMatchObject({ valor: 'al revés' });
  });

  it('a los que no ordenan les da igual cómo venga la lista', () => {
    expect(motor.examinar(con({ algoritmo: 'por-mitades' }), 'entrada')).toMatchObject({
      valor: 'un número que no está',
    });
    expect(motor.examinar(con({ algoritmo: 'fib-recursiva' }), 'entrada')).toMatchObject({
      valor: 'el número `n`',
    });
  });

  it('cada fila sabe cuántas veces más que la anterior', () => {
    expect(motor.examinar(estado, 'tabla')?.partes).toEqual(['tabla/125', 'tabla/250']);
    expect(motor.examinar(estado, 'tabla/250')).toMatchObject({
      padre: 'tabla',
      nombre: '`n` = 250',
      valor: '31\u202F125 comparaciones',
      cifras: [{ nombre: 'veces las que hizo con 125', valor: '4,02' }],
      relaciones: [expect.objectContaining({ tipo: 'necesita', hacia: 'tabla/125' })],
    });
    expect(motor.examinar(estado, 'tabla/125')?.cifras).toEqual([]);
  });

  it('no hay piezas inventadas', () => {
    for (const id of ['', 'tabla/', 'tabla/126', 'tabla/125/1', 'algoritmo/1', 'nada']) {
      expect(motor.examinar(estado, id)).toBeNull();
    }
  });
});

describe('las escenas', () => {
  it('inserción contra mezcla: las dos ordenan listas igual de largas', () => {
    const una = escena('insercion-contra-mezcla');
    expect(final(una).filas.map(({ n }) => n)).toEqual([125, 250, 500, 1000, 2000]);
    expect(una.comparar?.configuracion).toEqual({ ...una.configuracion, algoritmo: 'mezcla' });
  });

  it('en orden o al revés: lineal contra cuadrático', () => {
    const una = escena('en-orden-o-al-reves');
    const ultimas = final(una)
      .filas.slice(-2)
      .map(({ pasos }) => pasos);
    expect(ultimas).toEqual([999, 1999]);
    expect(una.comparar?.configuracion.entrada).toBe('al-reves');
  });

  it('Fibonacci crece 1,6 veces cada vez que `n` sube uno', () => {
    const filas = final(escena('fib-uno-a-uno')).filas;
    const [penultima, ultima] = filas.slice(-2);
    expect((ultima?.pasos ?? 0) / (penultima?.pasos ?? 1)).toBeCloseTo(1.618, 3);
  });
});
