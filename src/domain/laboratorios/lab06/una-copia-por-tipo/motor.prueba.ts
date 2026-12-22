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
