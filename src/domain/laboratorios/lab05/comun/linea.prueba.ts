import { describe, expect, it } from 'vitest';
import { tiposDeLosParametros } from './deduccion.ts';
import { estudiarLinea } from './linea.ts';
import { escribirTipo } from './tipos.ts';

const V =
  'extern int i; extern const int ci; extern int *p; extern int a[3]; extern double d; int g(double); extern std::vector<int> v;';

/** Los parámetros ya escritos de la que gana; o si no hay ninguna, de qué clase es el fallo y quién lo dice. */
function respuesta(cabecera: string, linea: string): string {
  const estudiada = estudiarLinea(`${V} ${cabecera}`, linea);
  if (estudiada.clase === 'fallo') return enUna(estudiada.fallo);
  if (estudiada.clase === 'copia') return escribirTipo(estudiada.tipo);
  const { candidatas, eleccion, construccion } = estudiada;
  const limite = candidatas.find(({ fallo }) => fallo?.clase === 'limite')?.fallo;
  if (limite !== undefined && limite !== null) return enUna(limite);
  if (eleccion.clase === 'ambigua') return 'empatan';
  const elegida = eleccion.clase === 'una' ? candidatas[eleccion.cual] : undefined;
  if (elegida === undefined) {
    const fallo = candidatas.at(-1)?.fallo ?? null;
    return fallo === null ? 'ninguna' : enUna(fallo);
  }
  if (construccion !== null) {
    const { suya } = construccion;
    return construccion.clase === 'sale' ? escribirTipo(suya) : enUna(construccion);
  }
  return tiposDeLosParametros(elegida)
    .map((tipo) => escribirTipo(tipo))
    .join(', ');
}

const enUna = ({ clase, regla }: { readonly clase: string; readonly regla: string | null }): string =>
  regla === null ? clase : `${clase === 'limite' ? 'limite' : 'no'}: ${regla}`;

describe('los paquetes', () => {
  it.each([
    ['template <class... Ts> void f(Ts... xs, int y);', 'f(3);', 'int'],
    ['template <class... Ts> void f(Ts... xs);', 'f(3, 2.5);', 'int, double'],
    ['template <class... Ts> void f(Ts... xs);', 'f<int, double>(1, 2, 3);', 'int, double, int'],
    ['template <class T, class... Ts> void f(T x, Ts &&... xs);', 'f(i, i, 3);', 'int, int &, int &&'],
    ['void f(auto... xs);', 'f(i, p);', 'int, int *'],
    ['void f(auto &&... xs);', 'f(i, 3);', 'int &, int &&'],
  ])('%s con %s', (cabecera, linea, esperado) => {
    expect(respuesta(cabecera, linea)).toBe(esperado);
  });

  it('uno que no va al final no se deduce', () => {
    expect(respuesta('template <class... Ts> void f(Ts... xs, int y);', 'f(1, 2);')).toMatch(/^no: /u);
  });
});

describe('un alias se deshace antes de comparar', () => {
  it.each([
    ['template <class T> using P = T *; template <class T> void f(P<T> x);', 'f(p);', 'int *'],
    [
      'template <class T> using V = std::vector<T>; template <class T> void f(V<T> x);',
      'f(v);',
      'std::vector<int>',
    ],
    ['template <class T> using Id = T; template <class T> void f(Id<T> x);', 'f(d);', 'double'],
    ['using Numero = int; template <class T> void f(T x, Numero y);', 'f(d, 3);', 'double, int'],
  ])('%s con %s', (cabecera, linea, esperado) => {
    expect(respuesta(cabecera, linea)).toBe(esperado);
  });

  it('dentro de `std::type_identity_t` hay un `::type`, y de ahí no se deduce', () => {
    expect(respuesta('template <class T> void f(std::type_identity_t<T> x);', 'f(3);')).toMatch(/^no: /u);
  });
});

describe('una condición detrás de los parámetros los puede usar', () => {
  it.each([
    ['requires requires { x + 1; }', 'f(i);', 'int'],
    ['requires requires { *x; }', 'f(p);', 'int *'],
    ['requires requires { *x; }', 'f(i);', 'no: [temp.deduct.general] ¶5'],
    ['requires (!requires { *x; })', 'f(i);', 'int'],
    ['requires std::same_as<decltype(x), int>', 'f(i);', 'int'],
    ['requires std::same_as<decltype((x)), int &>', 'f(i);', 'int'],
    ['requires (sizeof(T))', 'f(i);', 'no: [temp.deduct.general] ¶5'],
    ['requires std::three_way_comparable<T>', 'f(i);', 'limite'],
    ['requires std::same_as<std::common_type_t<T, int>, int>', 'f(i);', 'limite'],
  ])('`void f(T x) %s` con %s', (condicion, linea, esperado) => {
    expect(respuesta(`template <class T> void f(T x) ${condicion};`, linea)).toBe(esperado);
  });
});

describe('varias variables en la misma línea', () => {
  it.each([
    ['auto x = 5, y = 6;', 'int'],
    ['auto x = i, *y = p;', 'int'],
    ['auto x = 5, y = 2.5;', 'no'],
    ['auto x = 5, y = {1, 2};', 'no'],
    ['decltype(auto) x = i, y = (i);', 'limite'],
  ])('%s', (linea, esperado) => {
    expect(respuesta('', linea)).toMatch(new RegExp(`^${esperado}`, 'u'));
  });
});

describe('`decltype(auto)` copia el tipo, y después hay que poder dar el valor', () => {
  it.each([
    ['decltype(auto) x = i;', 'int'],
    ['decltype(auto) x = (i);', 'int &'],
    ['decltype(auto) x = std::move(i);', 'int &&'],
    ['decltype(auto) x = a;', 'no'],
    ['decltype(auto) x = (a);', 'int (&)[3]'],
    ['decltype(auto) x = g;', 'no'],
  ])('%s', (linea, esperado) => {
    const suyo = respuesta('', linea);
    if (esperado === 'no') expect(suyo).toMatch(/^(?:no|error)/u);
    else expect(suyo).toBe(esperado);
  });
});

describe('una clase sin sus `<…>`', () => {
  it.each([
    [
      'template <class T> struct Caja { T x; }; template <class T> Caja(T) -> Caja<T>;',
      'Caja c{3};',
      'Caja<int>',
    ],
    ['template <class T> struct Caja { T x; };', 'Caja c{3};', 'Caja<int>'],
    ['template <class T> struct Caja { T x[2]; };', 'Caja c{1, 2};', 'limite'],
    ['template <class T> struct Caja { T x; int y; };', 'Caja c{3, 4.5};', 'no: [dcl.init.aggr] ¶4.2'],
    ['template <class T> struct Caja { Caja(T, int); };', 'Caja c{3, 4.5};', 'no: [dcl.init.list] ¶3.7'],
    ['template <class T> struct Caja { Caja(T, int); };', 'Caja c(3, 4.5);', 'Caja<int>'],
    ['template <class T> struct Caja { Caja(T); };', 'Caja c(1), k(2);', 'limite'],
    [
      'template <class T> struct Caja { Caja(const Caja<T> &); Caja(T); }; extern Caja<int> k;',
      'Caja c(k);',
      'Caja<int>',
    ],
  ])('%s con %s', (cabecera, linea, esperado) => {
    expect(respuesta(cabecera, linea)).toBe(esperado);
  });
});

describe('los métodos', () => {
  const M = 'struct M { int n; template <class Yo> void yo(this Yo &&yo); }; extern M m; extern const M cm;';
  it.each([
    ['m.yo();', 'M &'],
    ['cm.yo();', 'const M &'],
    ['std::move(m).yo();', 'M &&'],
    ['m.otro();', 'no: [basic.lookup.general] ¶1'],
    ['i.yo();', 'no: [expr.ref] ¶4'],
    ['v.push_back(3);', 'limite'],
  ])('%s', (linea, esperado) => {
    expect(respuesta(M, linea)).toBe(esperado);
  });

  it('de lo que se hereda no se dice nada', () => {
    const hereda = `${M} struct D : M { }; extern D dd;`;
    expect(respuesta(hereda, 'dd.yo();')).toBe('limite');
    expect(respuesta(`${hereda} template <class T> void f(T x, const M &y);`, 'f(3, dd);')).toBe('limite');
    expect(respuesta(`${hereda} template <class T> void f(T x, const M *y);`, 'f(3, &dd);')).toBe('limite');
  });
});

describe('lo que pide otra deducción', () => {
  it('dentro de un argumento o detrás del `=`, se queda sin contestar', () => {
    const f = 'template <class T> T f(T x);';
    expect(respuesta(f, 'f(f(3));')).toBe('limite');
    expect(respuesta(f, 'auto x = f(3);')).toBe('limite');
  });

  it('una coma sin nada detrás es un error de escritura', () => {
    expect(respuesta('template <class T> void f(T x);', 'f(i, );')).toMatch(/^(?:no|error)/u);
    expect(respuesta('template <class T, class U> void f(T x);', 'f<int, >(i);')).toMatch(/^(?:no|error)/u);
  });
});
