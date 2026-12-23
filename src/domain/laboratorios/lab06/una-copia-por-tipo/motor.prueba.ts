import { describe, expect, it } from 'vitest';
import { copiasDe, copiasEnlazadas, sumarBytes } from './estado.ts';
import type { Estado } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Suceso } from './sucesos.ts';
import type { Configuracion, Tipo } from './tipos.ts';

const PASO: Accion = { tipo: 'paso' };
const TODOS = ['cpp', 'rust', 'java'] as const;

const con = (...usos: readonly (readonly [number, Tipo])[]): Configuracion => ({
  compiladores: TODOS,
  usos: usos.map(([archivo, tipo]) => ({ archivo, tipo })),
});

function seguir(configuracion: Configuracion, acciones: readonly Accion[]) {
  let estado = motor.iniciar(configuracion);
  let sucesos: readonly Suceso[] = [];
  for (const accion of acciones) ({ estado, sucesos } = motor.reducir(estado, accion));
  return { estado, sucesos, textos: sucesos.map((suceso) => motor.narrar(suceso).texto) };
}

function terminar(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const ids = (copias: readonly { readonly id: string }[]): readonly string[] => copias.map(({ id }) => id);

describe('las copias', () => {
  it('son una por tipo y archivo en C++, una por tipo en Rust y ninguna en Java', () => {
    const estado = terminar(con([1, 'int'], [1, 'int'], [2, 'int'], [2, 'double']));
    expect(ids(copiasDe(estado, 'cpp'))).toEqual([
      'cpp/archivo-1/int',
      'cpp/archivo-2/int',
      'cpp/archivo-2/double',
    ]);
    expect(ids(copiasDe(estado, 'rust'))).toEqual(['rust/copias/int', 'rust/copias/double']);
    expect(copiasDe(estado, 'java')).toEqual([]);
  });

  it('quedan en el programa de una en una', () => {
    const estado = terminar(con([1, 'int'], [2, 'int'], [2, 'double']));
    expect(ids(copiasEnlazadas(estado, 'cpp'))).toEqual(['cpp/programa/int', 'cpp/programa/double']);
    expect(sumarBytes(copiasDe(estado, 'cpp')) - sumarBytes(copiasEnlazadas(estado, 'cpp'))).toBe(12);
  });
});

describe('compilar una llamada', () => {
  it('cuenta lo que hace cada compilador', () => {
    const usos = con([1, 'int'], [1, 'int'], [2, 'int'], [2, 'texto']);
    expect(seguir(usos, [PASO]).textos).toEqual([
      'En el archivo 1 se llama a `maximo` con `int`. C++ escribe una copia nueva de 12 bytes, `_Z6maximoIiET_S0_S0_`. Rust escribe una copia nueva de 8 bytes, `maximo::<i32>`. Java llama al método de siempre: antes mete los dos números en cajas y, al volver, comprueba que le han dado un `Integer` y saca el número.',
    ]);
    const hace = (pasos: number) => {
      const [suceso] = seguir(
        usos,
        Array.from({ length: pasos }, () => PASO),
      ).sucesos;
      return suceso?.tipo === 'compila' ? suceso.resultados.map((uno) => uno.hace) : null;
    };
    expect(hace(2)).toEqual(['reutiliza', 'reutiliza', 'convierte']);
    expect(hace(3)).toEqual(['copia', 'reutiliza', 'convierte']);
    expect(seguir(usos, [PASO, PASO, PASO, PASO]).textos[0]).toContain(
      'Java llama al método de siempre y, al volver, comprueba que le han dado un `String`.',
    );
  });
});

describe('hacer el programa', () => {
  it('no se puede con llamadas sin compilar', () => {
    const { estado, textos } = seguir(con([1, 'int'], [1, 'long']), [PASO, { tipo: 'enlazar' }]);
    expect(estado.enlazado).toBe(false);
    expect(textos).toEqual(['Todavía no se puede hacer el programa: queda 1 llamada por compilar.']);
    expect(seguir(con([1, 'int'], [1, 'long']), [{ tipo: 'enlazar' }]).textos[0]).toContain(
      'quedan 2 llamadas',
    );
  });

  it('es lo que viene después de la última llamada, también con otro paso', () => {
    const usos = con([1, 'int'], [2, 'int'], [3, 'int']);
    const { estado } = seguir(usos, [PASO, PASO, PASO]);
    expect(motor.siguiente(estado)).toEqual({ tipo: 'enlazar' });
    expect(motor.reducir(estado, PASO)).toEqual(motor.reducir(estado, { tipo: 'enlazar' }));
    expect(seguir(usos, [PASO, PASO, PASO, PASO]).textos).toEqual([
      'Se juntan los archivos. En C++ había 3 copias y queda 1: las que tienen el mismo símbolo son la misma función, y se tiran 24 bytes. En Rust, la copia pasa al programa tal como estaba. Java no junta nada ahora: la máquina virtual busca la clase de `maximo` la primera vez que la necesita.',
    ]);
    expect(seguir(usos, [PASO, PASO, PASO, PASO, PASO]).sucesos).toEqual([{ tipo: 'acabado' }]);
  });
});

describe('escribir otra llamada', () => {
  it('deshace el programa y deja una por compilar', () => {
    const hecho = terminar(con([1, 'int']));
    const { estado, sucesos } = motor.reducir(hecho, { tipo: 'usar', archivo: 2, con: 'float' });
    expect(estado).toMatchObject({ enlazado: false, compilados: 1 });
    expect(sucesos).toEqual([{ tipo: 'escribe', archivo: 2, con: 'float', desenlaza: true }]);
    expect(motor.siguiente(estado)).toEqual(PASO);
  });

  it('se niega si el archivo no existe o si no cabe otra', () => {
    const estado = motor.iniciar(con([1, 'int']));
    for (const archivo of [0, 13, 1.5]) {
      expect(motor.reducir(estado, { tipo: 'usar', archivo, con: 'int' })).toEqual({
        estado,
        sucesos: [{ tipo: 'no-se-puede', archivo }],
      });
    }
    const lleno = motor.iniciar(con(...Array.from({ length: 30 }, () => [12, 'int'] as const)));
    expect(lleno.configuracion.usos).toHaveLength(24);
    expect(motor.reducir(lleno, { tipo: 'usar', archivo: 1, con: 'int' })).toEqual({
      estado: lleno,
      sucesos: [{ tipo: 'lleno', maximo: 24 }],
    });
  });
});

describe('una configuración imposible', () => {
  it('pierde los archivos que no existen y los compiladores repetidos', () => {
    const { configuracion } = motor.iniciar({
      compiladores: ['cpp', 'java', 'cpp', 'java'],
      usos: [
        { archivo: 0, tipo: 'int' },
        { archivo: 3, tipo: 'long' },
      ],
    });
    expect(configuracion).toEqual({ compiladores: ['cpp', 'java'], usos: [{ archivo: 3, tipo: 'long' }] });
  });

  it('sin llamadas, el programa se hace igual', () => {
    const estado = terminar(con());
    expect(estado.enlazado).toBe(true);
    expect(copiasEnlazadas(estado, 'cpp')).toEqual([]);
  });
});

describe('los invariantes', () => {
  it('notan un programa hecho sin haberlo compilado todo', () => {
    const estado = motor.iniciar({ compiladores: ['cpp'], usos: [{ archivo: 1, tipo: 'int' }] });
    const rotos = motor.invariantes.filter(({ seCumple }) => !seCumple({ ...estado, enlazado: true }));
    expect(rotos.map(({ nombre }) => nombre)).toContain(
      'solo hay programa cuando se han compilado todas las llamadas',
    );
  });
});

describe('lo que se dice antes de cada acción', () => {
  const ENLAZAR: Accion = { tipo: 'enlazar' };
  const decir = (accion: Accion, antes: readonly Accion[]): string =>
    motor.describir(accion, seguir(con([1, 'int'], [2, 'texto']), antes).estado);

  it('un paso compila la llamada que toca y, cuando no quedan, junta los archivos', () => {
    expect(decir(PASO, [])).toBe('Se compila la llamada con `int` del archivo 1');
    expect(decir(PASO, [PASO])).toBe('Se compila la llamada con textos del archivo 2');
    expect(decir(PASO, [PASO, PASO])).toBe('Se juntan los archivos en un programa');
    expect(decir(PASO, [PASO, PASO, ENLAZAR])).toBe('No queda nada que compilar');
  });

  it('avisa si se quiere hacer el programa antes de tiempo o ya está hecho', () => {
    expect(decir(ENLAZAR, [PASO])).toBe('Se intenta hacer el programa con llamadas sin compilar');
    expect(decir(ENLAZAR, [PASO, PASO])).toBe('Se juntan los archivos en un programa');
    expect(decir(ENLAZAR, [PASO, PASO, ENLAZAR])).toBe('El programa ya está hecho');
  });

  it('dice qué llamada se va a escribir y dónde', () => {
    expect(decir({ tipo: 'usar', archivo: 2, con: 'double' }, [])).toBe(
      'Se escribe otra llamada, con `double`, en el archivo 2',
    );
  });
});

describe('lo que se cuenta cuando no se compila nada', () => {
  const USAR: Accion = { tipo: 'usar', archivo: 2, con: 'float' };

  it('dice si la llamada nueva deja sin valor el programa', () => {
    const una = con([1, 'int']);
    expect(seguir(una, [USAR]).textos).toEqual([
      'Hay una llamada más en el archivo 2, con `float`. Falta compilarla.',
    ]);
    expect(seguir(una, [PASO, PASO, USAR]).textos).toEqual([
      'Hay una llamada más en el archivo 2, con `float`. El programa de antes ya no vale: hay que compilarla y volver a juntarlo todo.',
    ]);
  });

  it('explica por qué no se puede escribir otra o no queda nada que hacer', () => {
    expect(seguir(con(), [{ ...USAR, archivo: 13 }]).textos).toEqual(['Los archivos van del 1 al 12.']);
    const lleno = con(...Array.from({ length: 24 }, () => [1, 'int'] as const));
    expect(seguir(lleno, [USAR]).textos).toEqual(['Ya hay 24 llamadas, y no caben más en la mesa.']);
    expect(seguir(con([1, 'int']), [PASO, PASO, PASO]).textos).toEqual(['El programa ya está hecho.']);
  });

  it('sin llamadas no hay ninguna copia que juntar', () => {
    expect(seguir(con(), [PASO]).textos[0]).toContain(
      'En C++ no había ninguna copia. En Rust no había ninguna copia.',
    );
  });
});
