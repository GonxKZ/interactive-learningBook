import { describe, expect, it } from 'vitest';
import { estudioDe } from './hechos.ts';
import type { Accion, Estado } from './modelo.ts';
import { motorDeDeduccion as motor } from './motor.ts';
import { compila } from './piezas.ts';

const TERMINAR: Accion = { tipo: 'terminar' };
const ELEGIR = (pieza: string): Accion => ({ tipo: 'elegir', pieza });
const DOS = 'template <class T, class U> void f(const T *a, U &b);\nextern const char *p;\nextern int i;';

const encajar = (linea: string, cabecera = DOS): Estado =>
  motor.iniciar({ actividad: 'encajar', cabecera, linea });
const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((uno, accion) => motor.reducir(uno, accion).estado, estado);
const texto = (estado: Estado, accion: Accion): string => {
  const [suceso] = motor.reducir(estado, accion).sucesos;
  return suceso === undefined ? '' : motor.narrar(suceso).texto;
};
const rotos = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
const valor = (estado: Estado, pieza: string): string => motor.examinar(estado, pieza)?.valor ?? 'no existe';

describe('el orden de los pasos', () => {
  it('cada pareja va por su lado, y se puede empezar por la segunda', () => {
    const inicio = encajar('f(p, i);');
    const otra = hacer(inicio, ELEGIR('pareja-1-2'), ELEGIR('pareja-1-2'));
    expect(valor(otra, 'pareja-1-2')).toBe('Encaja');
    expect(valor(otra, 'pareja-1-1')).toBe('Sin encajar');
    expect(valor(otra, 'hueco-1-2')).toBe('Se dice `int`');
    expect(valor(otra, 'hueco-1-1')).toBe('Vacío');
    expect(hacer(otra, TERMINAR)).not.toEqual(hacer(inicio, TERMINAR));
    expect(motor.examinar(hacer(otra, TERMINAR), 'linea')).toEqual(
      motor.examinar(hacer(inicio, TERMINAR), 'linea'),
    );
  });

  it('una capa espera a la de fuera, y un hueco, a todas las parejas', () => {
    const inicio = encajar('f(p, i);');
    expect(texto(inicio, ELEGIR('capa-1-1-2'))).toBe('Antes hay que hacer otra cosa: apoyar `*` sobre `*`.');
    expect(texto(inicio, ELEGIR('hueco-1-1'))).toBe(
      'Antes hay que hacer otra cosa: apoyar `const T` sobre `const char`.',
    );
    expect(texto(inicio, ELEGIR('llegada-1-1'))).toBe(
      'Antes hay que hacer otra cosa: escribir la función que sale.',
    );
    expect(texto(inicio, ELEGIR('nada'))).toBe('Ahí no hay nada que encajar.');
    expect(texto(inicio, ELEGIR('capa-1-9-1'))).toBe('Ahí no hay nada que encajar.');
  });

  it('lo que ya está hecho no se repite', () => {
    const inicio = encajar('f(p, i);');
    const hecha = hacer(inicio, ELEGIR('pareja-1-2'), ELEGIR('pareja-1-2'));
    expect(texto(hecha, ELEGIR('pareja-1-2'))).toBe('A esa pieza ya no le queda nada por hacer.');
    const fin = hacer(inicio, TERMINAR);
    const YA = 'Ya está todo hecho. Cambia la línea para empezar otra vez.';
    for (const accion of [TERMINAR, ELEGIR('pareja-1-1'), { tipo: 'seguir' } as const]) {
      expect(texto(fin, accion)).toBe(YA);
      expect(motor.reducir(fin, accion).estado).toBe(fin);
    }
    expect(motor.siguiente(fin)).toBeNull();
  });

  it('cuenta lo que va a hacer antes de hacerlo', () => {
    const inicio = encajar('f(p, i);');
    expect(motor.describir({ tipo: 'seguir' }, inicio)).toBe('Apoyar `*` sobre `*`');
    expect(motor.describir(TERMINAR, inicio)).toBe('Deducir todo lo que falta');
    expect(motor.describir(ELEGIR('pareja-1-2'), inicio)).toBe('Preparar la pareja `U &b` sobre `i`');
    expect(motor.describir(ELEGIR('nada'), inicio)).toBe('Seguir encajando');
    const tabla = motor.iniciar({ actividad: 'colapsar', tipo: 'int' });
    expect(motor.describir({ tipo: 'seguir' }, tabla)).toBe('Poner `T = int` en `T`');
    expect(motor.describir(TERMINAR, tabla)).toBe('Destapar toda la tabla');
    expect(motor.describir(ELEGIR('casilla-2-3'), tabla)).toBe('Poner `T = int &` en `T &&`');
    expect(motor.describir(ELEGIR('casilla-4-1'), tabla)).toBe('Seguir con la tabla');
  });

  it('enciende solo las piezas que cambian', () => {
    const inicio = encajar('f(p, i);');
    const [suceso] = motor.reducir(inicio, ELEGIR('pareja-1-1')).sucesos;
    expect(suceso?.piezas).toEqual(['pareja-1-1', 'capa-1-1-1', 'linea']);
    expect(motor.reducir(inicio, ELEGIR('nada')).sucesos[0]?.piezas).toEqual([]);
  });
});

describe('los invariantes de la mesa', () => {
  it('nada ocurre antes que lo que necesita, ni dos veces', () => {
    const fin = hacer(encajar('f(p, i);'), TERMINAR);
    if (fin.actividad !== 'encajar') throw new Error('La actividad no cambia');
    const ORDEN = ['nada ocurre antes que lo que necesita, ni dos veces'];
    expect(rotos(fin)).toEqual([]);
    expect(rotos({ ...fin, hechos: fin.hechos.toReversed() })).toEqual(ORDEN);
    expect(rotos({ ...fin, hechos: [...fin.hechos, ...fin.hechos] })).toEqual(ORDEN);
    expect(rotos({ ...fin, hechos: fin.hechos.slice(1) })).toEqual(ORDEN);
    expect(rotos({ ...fin, hechos: fin.hechos.slice(0, -1) })).toEqual([]);
  });
});

describe('en qué acaba la línea', () => {
  const acaba = (linea: string, cabecera: string): boolean | null =>
    compila(estudioDe({ cabecera, linea }).linea);

  it.each([
    ['f(3);', 'template <class T> void f(T);', true],
    ['f(3);', 'template <class T> void f(T *);', false],
    ['f(3);', 'template <class T> void f(T); template <class T> void f(T &&);', false],
    ['f(3);', 'template <class T> void f(T, std::string = "");', true],
    ['f(3, S{});', 'struct S { }; template <class T> void f(T, std::string);', false],
    ['f(3, S{});', 'struct S { }; template <class T> void f(T, std::optional<int>);', null],
    ['decltype(auto) x = 3;', '', true],
    ['auto x = 3 +;', '', false],
    ['3;', '', null],
    ['Caja c(3);', 'template <class T> struct Caja { Caja(T); };', true],
    ['Caja c(3);', 'template <class T> struct Caja { Caja(T); Caja(int); };', false],
    [
      'Caja c(3, S{});',
      'struct S { }; template <class T> struct Caja { Caja(T, std::optional<int>); };',
      null,
    ],
  ])('%s con %s', (linea, cabecera, esperado) => {
    expect(acaba(linea, cabecera)).toBe(esperado);
  });
});
