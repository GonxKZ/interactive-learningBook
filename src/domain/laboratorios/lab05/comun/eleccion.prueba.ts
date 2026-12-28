import { describe, expect, it } from 'vitest';
import { estudiarLinea } from './linea.ts';

/** Cuál se queda con la llamada, contando desde 1, y con qué párrafo; o por qué ninguna. */
function eleccionDe(cabecera: string, linea: string): string {
  const estudiada = estudiarLinea(cabecera, linea);
  if (estudiada.clase !== 'deduccion') return estudiada.clase;
  const { eleccion } = estudiada;
  switch (eleccion.clase) {
    case 'una':
      return `${eleccion.cual + 1} por ${eleccion.regla}. ${eleccion.porque}`;
    case 'ambigua':
      return `empatan. ${eleccion.porque}`;
    case 'limite':
      return `no se sabe. ${eleccion.mensaje}`;
    case 'ninguna':
      return 'ninguna';
  }
}

const V = 'extern int i; extern const int ci; extern int *p; extern double d; int g(double);';
const una = (...parametros: readonly string[]): string =>
  `${V} ${parametros.map((uno, cual) => `template <class T> ${cual === 0 ? 'int' : 'long'} f(${uno});`).join(' ')}`;

describe('primero, la que recibe mejor los argumentos', () => {
  it.each([
    [
      'T x, int y',
      'T x, double y',
      'f(i, 3);',
      1,
      'aquí llega sin cambiar de tipo, y en la otra se convierte en `double`',
    ],
    [
      'T x, int y',
      'T x, double y',
      "f(i, 'a');",
      1,
      'aquí se agranda a `int`, y en la otra se convierte en `double`',
    ],
    ['T x, bool y', 'T x, const void *y', 'f(i, p);', 2, 'la otra convierte un puntero en `bool`'],
    ['T x, const int *y', 'T x, int *y', 'f(i, p);', 2, 'la otra le añade un `const` por dentro'],
    ['T x, const int &y', 'T x, int &y', 'f(i, i);', 2, 'la otra promete no cambiarlo'],
    ['T x, const int &y', 'T x, int &&y', 'f(i, 3);', 2, 'es un rvalue'],
    ['T x, int (&&y)(double)', 'T x, int (&y)(double)', 'f(i, g);', 2, 'a una función se le liga mejor'],
    ['T x, ...', 'T x, double y', 'f(i, 3);', 2, 'en la otra cae en los `...`'],
  ])('entre `f(%s)` y `f(%s)`, `%s`', (primera, segunda, linea, cual, porque) => {
    const suya = eleccionDe(una(primera, segunda), linea);
    expect(suya).toContain(`${cual} por [over.match.best.general] ¶2.1.`);
    expect(suya).toContain(porque);
  });

  it('un objeto que se construye pierde contra una conversión del lenguaje', () => {
    const cabecera = `struct De { De(int); }; ${una('T x, De y', 'T x, double y')}`;
    expect(eleccionDe(cabecera, 'f(i, 3);')).toContain('en la otra sirve para construir un `De`');
  });

  it('si cada una recibe mejor un argumento, empatan', () => {
    expect(eleccionDe(una('T *x, int y, double z', 'T *x, double y, int z'), 'f(p, 1, 2);')).toBe(
      'empatan. Una recibe mejor el argumento 2, `1`, y otra, el 3, `2`.',
    );
  });

  it('de una lista que cada una recibe a su manera no se dice nada', () => {
    const listas = una('T x, std::initializer_list<int> y', 'T x, std::initializer_list<double> y');
    expect(eleccionDe(listas, 'f(i, {1, 2});')).toMatch(/^no se sabe\./u);
    const iguales = una('T *x, std::initializer_list<int> y', 'T x, std::initializer_list<int> y');
    expect(eleccionDe(iguales, 'f(p, {1, 2});')).toMatch(/^1 por/u);
  });
});

describe('después, la que no es una plantilla y la más concreta', () => {
  it.each([
    ['template <class T> int f(T x); long f(int x);', 'f(i);', '2 por [over.match.best.general] ¶2.4'],
    [
      'template <class T> int f(T x); template <class T> long f(T *x);',
      'f(p);',
      '2 por [over.match.best.general] ¶2.5',
    ],
    [
      'template <class T> int f(T &x); template <class T> long f(T &&x);',
      'f(i);',
      '1 por [temp.deduct.partial] ¶9',
    ],
    [
      'template <class T> int f(T &x); template <class T> long f(const T &x);',
      'f(ci);',
      '2 por [temp.deduct.partial] ¶9',
    ],
    [
      'template <class T, class... R> int f(T x, R... r); template <class T> long f(T x);',
      'f(i);',
      '2 por [temp.deduct.partial] ¶11',
    ],
    [
      'template <class T> int f(T x); template <class T> long f(std::type_identity_t<T> x);',
      'f<int>(i);',
      '2 por [over.match.best.general] ¶2.5',
    ],
    [
      'template <class T> concept C = true; template <class T> int f(T x); template <C T> long f(T x);',
      'f(i);',
      '2 por [temp.func.order] ¶6. ',
    ],
  ])('%s con %s', (cabecera, linea, esperado) => {
    expect(eleccionDe(`${V} ${cabecera}`, linea)).toContain(esperado);
  });

  it('si ninguna es más concreta, se dice si encajan o si no', () => {
    expect(eleccionDe(una('T x', 'const T &x'), 'f(i);')).toContain(
      'el patrón de cada una encaja sobre el de la otra',
    );
    expect(eleccionDe(una('T x, int y', 'int x, T y'), 'f(1, 2);')).toContain('ni al revés');
  });

  it('un paquete frente a un parámetro con valor por omisión no desempata', () => {
    const cabecera =
      'template <class T, class... R> int f(T x, R... r); template <class T> long f(T x, int y = 0);';
    expect(eleccionDe(cabecera, 'f(3);')).toMatch(/^empatan/u);
    expect(eleccionDe(cabecera, 'f(3, 4);')).toMatch(/^2 por/u);
  });

  it('dos que solo se distinguen en lo que exigen se quedan sin contestar', () => {
    const cabecera = 'template <std::integral T> int f(T x); template <std::signed_integral T> long f(T x);';
    expect(eleccionDe(cabecera, 'f(3);')).toMatch(/^no se sabe\./u);
  });

  it('la misma función declarada dos veces es una sola', () => {
    const dos =
      'template <class T> int f(T x); template <class U> int f(const U x); template <class T> long f(T *x);';
    expect(eleccionDe(dos, 'f(3);')).toContain('Es la única que se puede llamar');
  });
});

/** Por qué no vale la primera que hay. */
function porQueNo(cabecera: string, linea: string): string {
  const estudiada = estudiarLinea(cabecera, linea);
  if (estudiada.clase !== 'deduccion') return estudiada.clase;
  const fallo = estudiada.candidatas[0]?.fallo ?? null;
  return fallo === null ? 'vale' : `${fallo.clase}: ${fallo.mensaje}`;
}

describe('por qué un valor no llega a una referencia', () => {
  it.each([
    ['int &', 'd', 'es un lvalue de tipo `double`. Un `&` sin `const` pide un lvalue de su mismo tipo.'],
    [
      'int &',
      'ci',
      'es un lvalue de tipo `const int`. Por la referencia se podría cambiar lo que no se puede.',
    ],
    ['const int &', 'vi', 'es un lvalue de tipo `volatile int`. A la referencia le falta el `volatile`.'],
    ['int &&', 'i', 'es un lvalue de tipo `int`. Un `&&` no se liga a un lvalue.'],
    [
      'const volatile int &',
      '3',
      'es un prvalue de tipo `int`. Un `&` con `volatile` pide un lvalue de su mismo tipo.',
    ],
    // Estas se ligarían a un temporal, y lo que falla es hacerlo.
    ['const int &', 'p', 'que es un lvalue de tipo `int *`, no se convierte en `int`.'],
    ['int &&', 'p', 'que es un lvalue de tipo `int *`, no se convierte en `int`.'],
    ['const S &', '3', 'que es un prvalue de tipo `int`, no se convierte en `S`.'],
  ])('a `%s` no se llega con `%s`', (parametro, dado, porque) => {
    const suyo = porQueNo(
      `${V} extern volatile int vi; struct S { }; template <class T> void f(T x, ${parametro} y);`,
      `f(i, ${dado});`,
    );
    expect(suyo).toMatch(/^ligadura: El parámetro queda en /u);
    expect(suyo.endsWith(porque), suyo).toBe(true);
  });
});

describe('con `nullptr` y con los textos de la biblioteca', () => {
  const TEXTOS = `${V} extern std::string cad; extern std::string_view vis;`;
  const conEl = (parametro: string) => `${TEXTOS} template <class T> int f(T x, ${parametro} y);`;

  it.each([
    // La trampa de siempre: un puntero pasa a `bool` sin constructor, y a un `std::string` no.
    ['T x, std::string_view y', 'T x, bool y', 'f(i, "hola");', 2],
    ['T x, std::string_view y', 'T x, bool y', 'f(i, cad);', 1],
    ['T x, std::string y', 'T x, std::string_view y', 'f(i, cad);', 1],
    ['T x, std::string y', 'T x, std::string_view y', 'f(i, vis);', 2],
    ['T x, bool y', 'T x, int *y', 'f(i, nullptr);', 2],
    ['T x, std::nullptr_t y', 'T x, int *y', 'f(i, nullptr);', 1],
  ])('entre `f(%s)` y `f(%s)`, `%s`', (primera, segunda, linea, cual) => {
    expect(eleccionDe(`${TEXTOS} ${una(primera, segunda)}`, linea)).toMatch(new RegExp(`^${cual} por`, 'u'));
  });

  it('un texto entre comillas llega igual de bien a un `std::string` que a un `std::string_view`', () => {
    const dos = `${TEXTOS} ${una('T x, const std::string &y', 'T x, std::string_view y')}`;
    expect(eleccionDe(dos, 'f(i, "hola");')).toMatch(/^empatan/u);
  });

  it('`nullptr` no pasa a `bool` en una llamada, y se dice qué lo distingue de un puntero', () => {
    const deUnPuntero = 'Un puntero sí lo haría, pero `std::nullptr_t` es un tipo aparte.';
    expect(porQueNo(conEl('bool'), 'f(i, nullptr);')).toBe(
      `ligadura: \`nullptr\` es un prvalue de tipo \`std::nullptr_t\`, y no se convierte en \`bool\`. ${deUnPuntero}`,
    );
    expect(porQueNo(conEl('const bool &'), 'f(i, nullptr);')).toBe(
      `ligadura: El parámetro queda en \`const bool &\`, y \`nullptr\`, que es un prvalue de tipo \`std::nullptr_t\`, no se convierte en \`bool\`. ${deUnPuntero}`,
    );
    expect(porQueNo(conEl('bool'), 'f(i, p);')).toBe('vale');
  });

  it.each([
    ['int', 'nullptr', '`std::nullptr_t`, y no se convierte en `int`.'],
    ['std::nullptr_t', 'p', '`int *`, y no se convierte en `std::nullptr_t`.'],
    ['std::string', '7', '`int`, y no se convierte en `std::string`.'],
    ['std::string', 'vis', '`std::string_view`, y no se convierte en `std::string`.'],
    ['const char *', 'cad', '`std::string`, y no se convierte en `const char *`.'],
    ['const std::string &', '7', '`int`, no se convierte en `std::string`.'],
    ['std::string &&', 'i', '`int`, no se convierte en `std::string`.'],
    ['std::string &&', 'cad', '`std::string`. Un `&&` no se liga a un lvalue.'],
    ['std::string_view &', 'cad', '`std::string`. Un `&` sin `const` pide un lvalue de su mismo tipo.'],
    ['std::byte', '7', '`int`, y no se convierte en `std::byte`.'],
  ])('a `%s` no se llega con `%s`', (parametro, dado, porque) => {
    const suyo = porQueNo(conEl(parametro), `f(i, ${dado});`);
    expect(suyo).toMatch(/^ligadura: /u);
    expect(suyo.endsWith(porque), suyo).toBe(true);
  });

  /** Lo que se dice de la elegida, si no se puede usar. */
  function alUsarla(cabecera: string, linea: string): string | null {
    const estudiada = estudiarLinea(`${TEXTOS} extern std::nullptr_t nada; ${cabecera}`, linea);
    if (estudiada.clase !== 'deduccion') return estudiada.clase;
    return estudiada.eleccion.clase === 'una' ? (estudiada.uso?.mensaje ?? null) : estudiada.eleccion.clase;
  }

  it.each(['nullptr', '0', 'nada'])('un texto se elige para `%s`, y en C++23 no se puede hacer', (dado) => {
    expect(alUsarla(una('T x, std::string y', 'T x, ...'), `f(i, ${dado});`)).toBe(
      'Un `std::string` no se puede hacer con un puntero nulo. Hasta C++20 compilaba y fallaba al ejecutarse, y desde C++23 hay para ese caso un constructor borrado, así que la línea no compila.',
    );
    expect(alUsarla(una('T x, const std::string_view &y', 'T x, ...'), `f(i, ${dado});`)).toContain(
      'Un `std::string_view` no se puede hacer con un puntero nulo.',
    );
    // Si gana otra, da igual cómo se haga el texto.
    expect(alUsarla(una('T x, int *y', 'T x, std::string y'), `f(i, ${dado});`)).toBeNull();
    expect(alUsarla(una('T x, std::string y', 'T x, std::string_view y'), `f(i, ${dado});`)).toBe('ambigua');
  });

  it('a una referencia sin `const` a un texto no se llega con `nullptr` en ninguna edición', () => {
    expect(porQueNo(conEl('std::string &'), 'f(i, nullptr);')).toMatch(/^ligadura: /u);
  });

  it('dentro de una lista se mira lo mismo', () => {
    const lista = conEl('std::initializer_list<std::string_view>');
    expect(porQueNo(lista, 'f(i, {"a", cad, vis});')).toBe('vale');
    expect(porQueNo(lista, 'f(i, {"a", 7});')).toBe('ligadura: `7` no se convierte en `std::string_view`.');
    expect(alUsarla(conEl('std::initializer_list<std::string>'), 'f(i, {"a", nullptr});')).toContain(
      'constructor borrado',
    );
  });

  it('de las demás clases de la biblioteca sigue sin saberse', () => {
    for (const [parametro, dado] of [
      ['std::optional<int>', '7'],
      ['std::initializer_list<std::optional<int>>', '{7}'],
    ] as const)
      expect(porQueNo(conEl(parametro), `f(i, ${dado});`)).toBe(
        'limite: Esta mesa no sabe si un `int` se convierte en `std::optional<int>`.',
      );
  });
});

describe('entre las guías de una clase', () => {
  it.each([
    [
      'template <class T> struct Caja { Caja(T); }; template <class T> Caja(T) -> Caja<T *>;',
      'Caja c(3);',
      '¶2.11',
    ],
    [
      'template <class T> struct Caja { Caja(T, T, int); template <class U> Caja(int, T, U); };',
      'Caja c(1, 2, 3);',
      '¶2.13',
    ],
  ])('%s con %s', (cabecera, linea, parrafo) => {
    expect(eleccionDe(cabecera, linea)).toContain(`[over.match.best.general] ${parrafo}`);
  });
});
