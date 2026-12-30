import { describe, expect, it } from 'vitest';
import { tiposDeLosParametros, valoresDe } from './deduccion.ts';
import { escribirValor } from './huecos.ts';
import { estudiarLinea } from './linea.ts';
import { respuestasDe } from './superponer.ts';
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

const PAR =
  'template <class A, class B> struct Par { A a; B b; }; extern Par<int, char> uno; extern Par<int, double> otro; extern Par<double, char> distinto;';

/** Lo que vale cada hueco y lo que ha dicho cada pareja, con el elemento del paquete del que habla. */
function loQueSeDice(plantilla: string, linea: string) {
  const estudiada = estudiarLinea(`${V} ${plantilla}`, linea);
  const suya = estudiada.clase === 'deduccion' ? estudiada.candidatas[0] : undefined;
  if (suya === undefined) throw new Error(`${linea} no llega a deducir nada`);
  return {
    valores: [...valoresDe(suya)].map(([hueco, valor]) => `${hueco} = ${escribirValor(valor)}`),
    respuestas: suya.parejas
      .flatMap(({ puesta }) => (puesta === null ? [] : respuestasDe(puesta)))
      .map(
        ({ hueco, valor, posicion }) =>
          `${hueco}${posicion === null ? '' : `[${posicion}]`} = ${escribirValor(valor)}`,
      ),
  };
}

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

  it('lo que se escribe a mano va delante, y lo que se deduce de cada argumento es el elemento que le toca', () => {
    expect(loQueSeDice('template <class... Ts> void f(Ts... xs);', 'f<double, int>(2.5, i, d);')).toEqual({
      valores: ['Ts = <double, int, double>'],
      respuestas: ['Ts[2] = double'],
    });
    expect(
      loQueSeDice(
        'template <class T, class U, class... Ts> void f(T &&t, U u, Ts &&... xs);',
        'f<double, int>(2.5, i, i);',
      ),
    ).toEqual({ valores: ['T = double', 'U = int', 'Ts = <int &>'], respuestas: ['Ts[0] = int &'] });
  });

  it('un hueco corriente dentro de un paquete es el mismo en todos los elementos', () => {
    const cabecera = `${PAR} template <class T, class... Ts> void f(Par<T, Ts>... xs);`;
    expect(respuesta(cabecera, 'f(uno, otro);')).toBe('Par<int, char>, Par<int, double>');
    expect(respuesta(cabecera, 'f(uno, distinto);')).toBe('no: [temp.deduct.type] ¶2');
  });
});

describe('lo que se deduce se puede escribir a mano', () => {
  it.each([
    ['f<char>(uno);', 'f<char, int>(uno);'],
    ['f(uno);', 'f<char, int>(uno);'],
  ])('`%s` y `%s` son la misma función, también con un alias que cambia el orden', (corta, larga) => {
    const cabecera = `${PAR} template <class A, class B> using Vuelta = Par<B, A>; template <class T, class U> void f(Vuelta<T, U> x);`;
    expect(respuesta(cabecera, corta)).toBe('Par<int, char>');
    expect(respuesta(cabecera, larga)).toBe('Par<int, char>');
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

describe('un tipo que una clase no enseña no se puede nombrar desde fuera', () => {
  const PA = 'class Pa { using tipo = int; struct Den {}; public: using abierto = int; }; extern Pa pa;';
  it.each(['template <class T> typename T::tipo f(T x);', 'template <class T> typename T::Den *f(T x);'])(
    '%s',
    (plantilla) => {
      const estudiada = estudiarLinea(`${PA} ${plantilla}`, 'f(pa);');
      const fallo = estudiada.clase === 'deduccion' ? estudiada.candidatas[0]?.fallo : null;
      expect(fallo?.clase).toBe('sustitucion');
      expect(fallo?.mensaje).toContain('no es público: solo se puede usar desde dentro de su clase');
    },
  );

  it('el que sí enseña, sí', () => {
    expect(respuesta(`${PA} template <class T> void f(T x, typename T::abierto y);`, 'f(pa, 3);')).toBe(
      'Pa, int',
    );
  });

  it('si la clase tiene plantillas propias o es ella la que está escondida, no se sabe quién pregunta', () => {
    const conPropias =
      'class Pl { using tipo = int; public: template <class T> void mia(T x); }; extern Pl pl; template <class T> typename T::tipo f(T x);';
    expect(respuesta(conPropias, 'f(pl);')).toBe('limite');
    const escondida =
      'class Fu { class Ce { public: using tipo = int; }; public: using sale = Ce; }; extern Fu::sale ce; template <class T> typename T::tipo f(T x);';
    expect(respuesta(escondida, 'f(ce);')).toBe('limite');
  });

  describe('si se nombra sin pasar por el hueco, esta mesa no lo contesta', () => {
    const CAJAS =
      'template <class T> struct Caja { T t; }; template <class T> class Ca { using tipo = T; public: using abre = T; };';
    const DOBLE =
      'struct Fu { class De { public: using tipo = int; }; private: class Ce { public: using tipo = int; }; };';
    it.each([
      ['un parámetro', 'template <class T> void f(T x, Pa::tipo y);', 'f(pa, 3);'],
      ['el tipo que devuelve', 'template <class T> Pa::tipo f(T x);', 'f(pa);'],
      ['una clase de dentro', 'template <class T> void f(T x, Pa::Den *y);', 'f(pa, nullptr);'],
      ['un argumento escrito a mano', 'template <class T> void f(T x);', 'f<Pa::tipo>(3);'],
      ['un molde', 'template <class T> void f(T x);', 'f(static_cast<Pa::tipo>(3));'],
      ['el tipo de una variable', '', 'auto y = Pa::tipo(3);'],
      ['dentro de otro tipo', 'template <class T> void f(T x, Caja<Pa::tipo> *y);', 'f(pa, nullptr);'],
      ['de una plantilla de clase', 'template <class T> void f(T x, Ca<int>::tipo y);', 'f(pa, 3);'],
      ['a través de una clase escondida', 'template <class T> void f(T x, Fu::Ce::tipo y);', 'f(pa, 3);'],
    ])('%s', (_, plantilla, linea) => {
      const estudiada = estudiarLinea(`${PA} ${CAJAS} ${DOBLE} ${plantilla}`, linea);
      expect(estudiada.clase).toBe('fallo');
      if (estudiada.clase !== 'fallo') return;
      expect(estudiada.fallo.clase).toBe('limite');
      expect(estudiada.fallo.mensaje).toContain('no es público');
    });

    it.each([
      ['el público, sí', 'template <class T> void f(T x, Pa::abierto y);', 'f(pa, 3);', 'Pa, int'],
      [
        'el de una clase pública de otra',
        'template <class T> void f(T x, Fu::De::tipo y);',
        'f(pa, 3);',
        'Pa, int',
      ],
      [
        'el público de una plantilla',
        'template <class T> void f(T x, Ca<int>::abre y);',
        'f(pa, 3);',
        'Pa, int',
      ],
      [
        'el escondido, desde su propia clase',
        'class Yo { using tipo = int; public: Yo::tipo m; }; extern Yo yo; template <class T> void f(T x);',
        'f(yo);',
        'Yo',
      ],
    ])('%s', (_, plantilla, linea, sale) => {
      expect(respuesta(`${PA} ${CAJAS} ${DOBLE} ${plantilla}`, linea)).toBe(sale);
    });
  });

  it('dentro de un `decltype` no se busca nada', () => {
    expect(respuesta('', 'decltype(v)::value_type x = 3;')).toBe('limite');
  });
});
