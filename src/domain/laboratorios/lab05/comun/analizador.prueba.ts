import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import type { Analisis } from './analizador.ts';
import type { Declarador, Sentencia } from './arbol.ts';
import { noSeLee } from './consejos.ts';

/** El declarador en forma de lista, de fuera hacia dentro: `(puntero (array 3 a))`. */
function resumir(texto: string, declarador: Declarador): string {
  const trozo = ({ desde, hasta }: { desde: number; hasta: number }) => texto.slice(desde, hasta);
  switch (declarador.forma) {
    case 'nombre':
      return `${declarador.paquete ? '...' : ''}${declarador.nombre}`;
    case 'hueco':
      return declarador.paquete ? '...' : '·';
    case 'parentesis':
      return `(grupo ${resumir(texto, declarador.dentro)})`;
    case 'puntero':
      return `(puntero${declarador.calificadores.map((cual) => ` ${cual}`).join('')} ${resumir(texto, declarador.dentro)})`;
    case 'referencia':
      return `(${declarador.valor === 'lvalue' ? '&' : '&&'} ${resumir(texto, declarador.dentro)})`;
    case 'miembro':
      return `(miembro ${declarador.clase}${declarador.calificadores.map((cual) => ` ${cual}`).join('')} ${resumir(texto, declarador.dentro)})`;
    case 'array':
      return `(array ${declarador.limite === null ? '?' : trozo(declarador.limite)} ${resumir(texto, declarador.dentro)})`;
    case 'funcion': {
      const partes = [
        `«${declarador.parametros.map(trozo).join('|')}${declarador.variadica ? '|...' : ''}»`,
        ...declarador.calificadores,
        ...(declarador.referencia === null ? [] : [declarador.referencia === 'lvalue' ? '&' : '&&']),
        ...(declarador.noexcept === null ? [] : [declarador.noexcept.escrito]),
        ...(declarador.retornoFinal === null ? [] : [`-> ${trozo(declarador.retornoFinal)}`]),
      ];
      return `(funcion ${partes.join(' ')} ${resumir(texto, declarador.dentro)})`;
    }
  }
}

const sentencias = (analisis: Analisis): readonly Sentencia[] => {
  expect(analisis.errores).toEqual([]);
  return analisis.sentencias;
};

/** Los declaradores de la última sentencia, que tiene que ser una declaración. */
function declaradores(texto: string, lenguaje: 'c' | 'cpp' = 'cpp'): string[] {
  const ultima = sentencias(analizar(texto, lenguaje)).at(-1);
  if (ultima?.clase !== 'declaracion') throw new Error(`«${texto}» no acaba en una declaración`);
  return ultima.declaradores.map(({ declarador }) => resumir(texto, declarador));
}

describe('el analizador de declaraciones', () => {
  it('desmonta los declaradores de fuera hacia dentro, como la gramática', () => {
    expect(declaradores('int *p;')).toEqual(['(puntero p)']);
    expect(declaradores('int *a[3];')).toEqual(['(puntero (array 3 a))']);
    expect(declaradores('int (*a)[3];')).toEqual(['(array 3 (grupo (puntero a)))']);
    expect(declaradores('int* m[2][3];')).toEqual(['(puntero (array 3 (array 2 m)))']);
    expect(declaradores('int const* (*crear(int))(double);')).toEqual([
      '(puntero (funcion «double» (grupo (puntero (funcion «int» crear)))))',
    ]);
    expect(declaradores('void (*signal(int sig, void (*func)(int)))(int);')).toEqual([
      '(funcion «int» (grupo (puntero (funcion «int sig|void (*func)(int)» signal))))',
    ]);
  });

  it('cada nombre de una declaración tiene su propio declarador', () => {
    expect(declaradores('int* a, b, *const c;')).toEqual(['(puntero a)', 'b', '(puntero const c)']);
    expect(declaradores('int a[3], b, c;')).toEqual(['(array 3 a)', 'b', 'c']);
  });

  it('lee referencias, punteros a miembro y calificadores de función', () => {
    expect(declaradores('extern int &r, &&s;')).toEqual(['(& r)', '(&& s)']);
    expect(declaradores('struct S; int S::*pm;')).toEqual(['(miembro S pm)']);
    expect(declaradores('struct S; int (S::*pmf)(double) const & noexcept;')).toEqual([
      '(funcion «double» const & noexcept (grupo (miembro S pmf)))',
    ]);
    expect(declaradores('void (*fp)() noexcept(false);')).toEqual([
      '(funcion «» noexcept(false) (grupo (puntero fp)))',
    ]);
  });

  it('lee el retorno final y los tipos sin nombre', () => {
    expect(declaradores('auto f() -> int(*)[3];')).toEqual(['(funcion «» -> int(*)[3] f)']);
    const [alias] = sentencias(analizar('using Manejador = void (*)(int);', 'cpp'));
    expect(alias?.clase).toBe('alias');
    if (alias?.clase === 'alias') {
      expect(alias.nombre.nombre).toBe('Manejador');
      expect(resumir('using Manejador = void (*)(int);', alias.tipo.declarador)).toBe(
        '(funcion «int» (grupo (puntero ·)))',
      );
    }
  });

  it('distingue un paréntesis que agrupa de uno que abre parámetros', () => {
    expect(declaradores('void f(int (*)(char), int (*p)[2], int (C));')).toEqual([
      '(funcion «int (*)(char)|int (*p)[2]|int (C)» f)',
    ]);
    expect(declaradores('class C; void g(int (C));')).toEqual(['(funcion «int (C)» g)']);
    const texto = 'class C; void g(int (C));';
    const ultima = sentencias(analizar(texto, 'cpp')).at(-1);
    if (ultima?.clase === 'declaracion') {
      const [completo] = ultima.declaradores;
      const funcion = completo?.declarador;
      if (funcion?.forma === 'funcion') {
        const [parametro] = funcion.parametros;
        expect(parametro === undefined ? '' : resumir(texto, parametro.declarador)).toBe('(funcion «C» ·)');
      }
    }
  });

  it('prefiere una declaración de función a una variable con inicializador cuando puede serlo', () => {
    expect(declaradores('int x(int);')).toEqual(['(funcion «int» x)']);
    const ultima = sentencias(analizar('int y(3);', 'cpp')).at(-1);
    expect(ultima?.clase === 'declaracion' ? ultima.declaradores[0]?.inicializador?.forma : null).toBe(
      'parentesis',
    );
  });

  it('decide si `T * x;` declara o multiplica según lo que nombra `T`', () => {
    const declara = sentencias(analizar('using T = int;\nT * x;', 'cpp'));
    expect(declara.map(({ clase }) => clase)).toEqual(['alias', 'declaracion']);
    const multiplica = sentencias(analizar('int T = 2, x = 3;\nT * x;', 'cpp'));
    expect(multiplica.map(({ clase }) => clase)).toEqual(['declaracion', 'expresion']);
    const ultima = multiplica.at(-1);
    expect(ultima?.clase === 'expresion' ? ultima.expresion.clase : null).toBe('binaria');
  });

  it.each([
    // Lo de dentro del paréntesis no puede ser un declarador: se hace un valor y se tira.
    ['T(5);', 'expresion'],
    ['T{};', 'expresion'],
    ['T();', 'expresion'],
    ['T(a.n);', 'expresion'],
    ['T((a = b));', 'expresion'],
    ['T(f(a));', 'expresion'],
    ['T(f(T(5)));', 'expresion'],
    ['T(T(6));', 'expresion'],
    ['T(a) + 1;', 'expresion'],
    ['T(a).n;', 'expresion'],
    ['int(3);', 'expresion'],
    // Y si puede serlo, declara ([stmt.ambig] ¶1).
    ['T(x);', 'declaracion'],
    ['T(*x);', 'declaracion'],
    ['T(x) = a;', 'declaracion'],
    ['T(x), y;', 'declaracion'],
    ['T(x)[3];', 'declaracion'],
    ['T(x[3]);', 'declaracion'],
    ['T(x());', 'declaracion'],
    ['T(x(int));', 'declaracion'],
  ])('`%s` es una %s', (texto, clase) => {
    const antes = 'struct T { int n; T(int); };\nT f(T);\nextern T a, b;\n';
    expect(sentencias(analizar(antes + texto, 'cpp')).at(-1)?.clase).toBe(clase);
  });

  it.each([
    ['(T{1})++', 'sufija'],
    ['(T(1)) + a', 'binaria'],
    ['(T(T(1))) + a', 'binaria'],
    ['(T)+a', 'molde'],
    ['(int (*)(int))p', 'molde'],
    ['(int T::*)p', 'molde'],
    // Dentro, `T()` podría ser una función que devuelve un `T`. Lo que le sigue dice que es un objeto.
    ['(T().n)', 'parentesis'],
    ['(T()->n)', 'parentesis'],
    ['(T()++)', 'parentesis'],
    ['(T()--)', 'parentesis'],
    ['(T().*pmf)()', 'llamada'],
    ['(T()->*pmf)()', 'llamada'],
  ])('en `%s`, el paréntesis encierra lo que parece', (texto, clase) => {
    const antes = 'struct T { int n; T(int); };\nextern T a;\nextern int* p;\n';
    const ultima = sentencias(analizar(`${antes}a, ${texto};`, 'cpp')).at(-1);
    const coma = ultima?.clase === 'expresion' ? ultima.expresion : null;
    expect(coma?.clase === 'binaria' ? coma.derecha.clase : null).toBe(clase);
  });

  it('lee plantillas, paquetes, conceptos y el parámetro explícito de objeto', () => {
    const [plantilla] = sentencias(analizar('template <class... Ts> void f(Ts&&... args);', 'cpp'));
    expect(plantilla?.clase).toBe('plantilla');
    if (plantilla?.clase === 'plantilla' && plantilla.declaracion.clase === 'declaracion') {
      expect(plantilla.parametros.map(({ nombre, paquete }) => [nombre, paquete])).toEqual([['Ts', true]]);
      const texto = 'template <class... Ts> void f(Ts&&... args);';
      const funcion = plantilla.declaracion.declaradores[0]?.declarador;
      if (funcion?.forma === 'funcion') {
        expect(funcion.parametros.map((parametro) => resumir(texto, parametro.declarador))).toEqual([
          '(&& ...args)',
        ]);
      }
    }
    const conRequisito = sentencias(
      analizar('template <class T> requires std::integral<T> T doble(T x);', 'cpp'),
    );
    expect(conRequisito[0]?.clase === 'plantilla' ? conRequisito[0].requisito?.clase : null).toBe('nombre');
    const objeto = sentencias(analizar('struct S { void f(this S& self, int n) const; };', 'cpp'));
    expect(objeto).toHaveLength(1);
  });

  it('entiende los tipos de varias palabras y los nombres de tipos con plantillas', () => {
    expect(declaradores('unsigned long long int n;')).toEqual(['n']);
    expect(declaradores('std::vector<std::vector<int>> v;')).toEqual(['v']);
    const [sentencia] = sentencias(analizar('std::vector<std::vector<int>> v;', 'cpp'));
    expect(
      sentencia?.clase === 'declaracion' ? sentencia.especificadores.map((uno) => uno.clase) : [],
    ).toEqual(['nombre']);
  });

  it('en C lee `restrict` y los corchetes de los parámetros, y rechaza lo que solo es de C++', () => {
    expect(declaradores('void f(int a[static 10], char *restrict s);', 'c')).toEqual([
      '(funcion «int a[static 10]|char *restrict s» f)',
    ]);
    expect(analizar('int &r;', 'c').errores).toEqual([
      {
        mensaje:
          'En C no hay referencias: `&` solo puede ser aquí el operador «dirección de» o «y bit a bit».',
        desde: 4,
        hasta: 5,
      },
    ]);
  });

  it('señala dónde falla la gramática y sigue con la sentencia siguiente', () => {
    const analisis = analizar('int *;\nint (*p[3];\nint ok;', 'cpp');
    expect(analisis.errores).toEqual([
      {
        mensaje: 'Aquí falta el nombre que se declara: detrás de `*` va un nombre o un `(`.',
        desde: 5,
        hasta: 6,
      },
      {
        mensaje: 'Falta el `)` que cierra el `(` de la línea 2, columna 5.',
        desde: 17,
        hasta: 18,
      },
    ]);
    expect(analisis.sentencias.map((sentencia) => sentencia.clase)).toEqual(['declaracion']);
  });

  it('anota cada paso del análisis, del tamaño de una idea', () => {
    const { pasos } = analizar('int *p;', 'cpp');
    expect(pasos.map(({ clase, simbolos }) => `${clase}:${simbolos.join(',')}`)).toEqual([
      'especificador:0',
      'prefijo:1',
      'nombre:2',
      'aplica-prefijo:',
      'fin-de-declarador:',
      'fin-de-sentencia:3',
    ]);
    const conGrupo = analizar('int (*a)[3];', 'cpp').pasos.map(({ clase }) => clase);
    expect(conGrupo).toEqual([
      'especificador',
      'abre-grupo',
      'prefijo',
      'nombre',
      'aplica-prefijo',
      'cierra-grupo',
      'array',
      'fin-de-declarador',
      'fin-de-sentencia',
    ]);
  });

  it('da a cada nodo un nombre estable y le atribuye sus propios símbolos', () => {
    const primera = analizar('int (*a)[3];', 'cpp');
    const segunda = analizar('int (*a)[3];', 'cpp');
    expect(primera.nodos).toEqual(segunda.nodos);
    const deCadaSimbolo = primera.simbolos.slice(0, -1).map((_, posicion) => primera.duenoDe[posicion]);
    const forma = (id: string | null | undefined) => {
      const nodo = id === undefined || id === null ? undefined : primera.nodos[id];
      if (nodo === undefined) return '?';
      return nodo.regla === 'declarador' ? `declarador:${nodo.forma}` : nodo.regla;
    };
    expect(deCadaSimbolo.map(forma)).toEqual([
      'especificador',
      'declarador:parentesis',
      'declarador:puntero',
      'declarador:nombre',
      'declarador:parentesis',
      'declarador:array',
      'expresion',
      'declarador:array',
      'sentencia',
    ]);
  });
});

describe('los miembros llamados por su nombre completo', () => {
  it.each([
    'int a = s.S::z;',
    'int a = p->S::z;',
    'int a = (s.~S(), 1);',
    'int a = (s.operator=(t), 1);',
    'int a = s.::S::z;',
  ])('`%s` puede estar bien, y dice que no se lee', (texto) => {
    const { errores } = analizar(texto, 'cpp');
    expect(errores.length).toBeGreaterThan(0);
    expect(errores.map(noSeLee)[0]).toBe(true);
  });

  it('en C, `operator` es un nombre como otro cualquiera', () => {
    expect(analizar('int a = s.operator;', 'c').errores).toEqual([]);
  });

  it('lo que no es un nombre sigue siendo un error', () => {
    const { errores } = analizar('int a = s.3;', 'cpp');
    expect(errores.map(noSeLee)).not.toContain(true);
    expect(errores).not.toEqual([]);
  });
});

describe('lo que no se conoce de la biblioteca', () => {
  it.each([
    ['template <class T> void f(T x) requires std::three_way_comparable<T>;', 'std::three_way_comparable'],
    ['template <class T> void f(T x) requires std::is_integral<T>::value;', 'std::is_integral'],
    ['template <class T> std::enable_if_t<true, T> f(T x);', 'std::enable_if_t'],
    ['template <class T> void f(std::common_type_t<T, int> x);', 'std::common_type_t'],
    ['template <std::regular_invocable T> void f(T x);', 'std::regular_invocable'],
    ['void f(std::regular_invocable auto x);', 'std::regular_invocable'],
    ['std::barrier b;', 'std::barrier'],
    ['int a = std::numeric_limits<int>::max();', 'std::numeric_limits'],
  ])('`%s` puede estar bien, y dice que no conoce `%s`', (texto, nombre) => {
    const [error] = analizar(texto, 'cpp').errores;
    expect(error?.mensaje).toContain(`Esta mesa no conoce \`${nombre}\``);
    expect(error?.limite).toBe(true);
  });

  it('lo que no es de la biblioteca sí tiene que estar declarado', () => {
    for (const texto of ['Barrera b;', 'void f(Entero auto x);']) {
      const [error] = analizar(texto, 'cpp').errores;
      expect(error?.mensaje).toContain('no está declarado');
      expect(error).not.toHaveProperty('limite');
    }
  });
});

describe('la última `,`', () => {
  it.each(['int a = f(1,);', 'int a = f(1, );', 'int a(1,);'])('en `%s` falta un argumento', (texto) => {
    expect(analizar(texto, 'cpp').errores.map(({ mensaje }) => mensaje)).toEqual([
      'Detrás de la última `,` falta un argumento.',
    ]);
  });

  it('entre llaves puede quedarse suelta', () => {
    expect(analizar('int a[] = {1, 2,};', 'cpp').errores).toEqual([]);
    expect(analizar('int a[] = {1, 2,};', 'c').errores).toEqual([]);
  });
});

describe('una declaración que no es de una función', () => {
  const S = 'struct S { S(int); S(S); }; template <class T> struct Caja { Caja(T); };';
  it.each([
    ['S x(S{1});', 'variable'],
    ['Caja<int> x(int(3));', 'variable'],
    ['Caja<Caja<int>> x(Caja<int>{1});', 'variable'],
    ['S x(int);', 'funcion'],
    ['S x(S (*)(int));', 'funcion'],
    ['Caja<int> x(Caja<int>);', 'funcion'],
  ])('`%s` declara una %s', (texto, esperado) => {
    const [, , ultima] = sentencias(analizar(`${S} ${texto}`, 'cpp'));
    const [primero] = ultima?.clase === 'declaracion' ? ultima.declaradores : [];
    expect(primero?.declarador.forma === 'funcion' ? 'funcion' : 'variable').toBe(esperado);
  });
});

describe('el nombre de una plantilla dentro de su propia clase', () => {
  it.each([
    'template <class T> struct Caja { Caja(const Caja<T> &); };',
    'template <class T> struct Caja { Caja(const Caja &); Caja<T> *otra; Caja<int> de; };',
    'template <class T> struct Caja { struct Dentro { Caja<T> *fuera; }; };',
  ])('%s', (texto) => {
    expect(analizar(texto, 'cpp').errores).toEqual([]);
  });

  it('en una clase corriente no lleva argumentos', () => {
    expect(analizar('struct Caja { Caja(const Caja<int> &); };', 'cpp').errores).not.toEqual([]);
    const despues = 'template <class T> void f(T x); struct Caja { Caja(const Caja<int> &); };';
    expect(analizar(despues, 'cpp').errores).not.toEqual([]);
  });
});
