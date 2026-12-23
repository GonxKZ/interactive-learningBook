import { describe, expect, it } from 'vitest';
import { estudiarLinea } from './linea.ts';

/** Lo que impide usar la función elegida, y dónde lo dice la norma. */
function impide(cabecera: string, linea: string): string | null {
  const estudiada = estudiarLinea(cabecera, linea);
  if (estudiada.clase === 'fallo') return `${estudiada.fallo.clase}: ${estudiada.fallo.mensaje}`;
  if (estudiada.clase !== 'deduccion') return null;
  const { uso } = estudiada;
  return uso === null ? null : `${uso.clase}: ${uso.mensaje} ${uso.regla ?? ''}`.trim();
}

const POR_VALOR = 'template <class T> void f(T x);';

describe('la elegida no siempre se puede usar', () => {
  it('una función borrada gana igual, y entonces no compila', () => {
    expect(impide(`${POR_VALOR} void f(int x) = delete;`, 'f(3);')).toContain('[dcl.fct.def.delete] ¶2');
    expect(impide(`${POR_VALOR} void f(int x) = delete;`, 'f(2.5);')).toBeNull();
  });

  it('un método privado no se puede llamar desde fuera', () => {
    const clase = 'class M { template <class Yo> void yo(this Yo &&yo); public: int n; }; extern M m;';
    expect(impide(clase, 'm.yo();')).toContain('[class.access.general] ¶1');
    expect(impide(clase.replace('class M {', 'class M { public:'), 'm.yo();')).toBeNull();
  });
});

describe('recibir por valor es copiar', () => {
  const N = 'struct N { N(const N &) = delete; }; extern N n;';
  it.each([
    ['por valor', 'template <class T> void f(T x);', '[dcl.fct.def.delete] ¶2'],
    ['por referencia', 'template <class T> void f(T &x);', null],
    ['con la dirección', 'template <class T> void f(T *x);', null],
  ])('un objeto que no se deja copiar, %s', (_, plantilla, regla) => {
    const suyo = impide(`${N} ${plantilla}`, plantilla.includes('*') ? 'f(&n);' : 'f(n);');
    if (regla === null) expect(suyo).toBeNull();
    else expect(suyo).toContain(regla);
  });

  it('en una variable nueva pasa lo mismo, y en una referencia no', () => {
    expect(impide(N, 'auto x = n;')).toContain('error');
    expect(impide(N, 'auto &x = n;')).toBeNull();
    expect(impide(N, 'decltype(auto) x = n;')).toContain('error');
    expect(impide(N, 'decltype(auto) x = (n);')).toBeNull();
  });

  it('lo que solo se mueve pide un `std::move`', () => {
    const u = `extern std::unique_ptr<int> u; ${POR_VALOR}`;
    expect(impide(u, 'f(u);')).toBe(
      'error: Un `std::unique_ptr<int>` no se puede copiar. Solo se puede mover, con `std::move`.',
    );
    expect(impide(u, 'f(std::move(u));')).toBeNull();
    const cerrojo = `extern std::mutex u; ${POR_VALOR}`;
    expect(impide(cerrojo, 'f(std::move(u));')).toBe('error: Un `std::mutex` no se puede copiar ni mover.');
  });

  it('de una clase abstracta o sin definir no hay objetos sueltos', () => {
    const abstracta = `struct A { virtual void m() = 0; }; extern A &n; ${POR_VALOR}`;
    expect(impide(abstracta, 'f(n);')).toContain('[expr.call] ¶6');
    expect(impide(abstracta, 'auto x = n;')).toContain('[basic.def] ¶5');
    const sinDefinir = `struct A; extern A &n; ${POR_VALOR}`;
    expect(impide(sinDefinir, 'f(n);')).toContain('está declarada y no definida');
    expect(impide('struct A; extern A &n; template <class T> T f(T &x);', 'f(n);')).toContain(
      '[basic.lval] ¶9',
    );
  });

  it('dentro de una lista también se copia cada elemento', () => {
    const lista = `${N} template <class T> void f(std::initializer_list<T> x);`;
    expect(impide(lista, 'f({n, n});')).toContain('error');
  });

  it('una referencia sin `const` no se liga a un campo de bits', () => {
    const bits = 'struct B { unsigned b : 3; }; extern B b; template <class T> void f(T &x);';
    expect(impide(bits, 'f(b.b);')).toContain('[class.bit] ¶3');
    expect(impide(bits.replace('T &x', 'const T &x'), 'f(b.b);')).toBeNull();
  });
});

describe('copiar un objeto `volatile`', () => {
  it.each([
    ['struct V { int n; }; extern volatile V k;', 'ligadura'],
    ['struct V { V(const V &); }; extern volatile V k;', 'limite'],
    ['struct V { V(const volatile V &); }; extern volatile V k;', 'limite'],
    ['template <class T> struct V { V(const volatile V &); }; extern volatile V<int> k;', 'limite'],
    ['extern volatile std::string k;', 'ligadura'],
  ])('%s', (cabecera, clase) => {
    const estudiada = estudiarLinea(`${cabecera} ${POR_VALOR}`, 'f(k);');
    const fallo = estudiada.clase === 'deduccion' ? estudiada.candidatas[0]?.fallo : null;
    expect(fallo?.clase).toBe(clase);
  });
});

describe('lo que depende de otra clase se deja sin contestar', () => {
  it.each([
    ['template <class T> struct Caja { T x; }; extern Caja<int> k;', null],
    ['template <class T> struct Caja { Caja(const Caja &); T x; }; extern Caja<int> k;', null],
    ['template <class T> struct Caja { Caja(const Caja<T> &); T x; }; extern Caja<int> k;', null],
    ['template <class T> class Caja { Caja(const Caja &); T x; }; extern Caja<int> k;', 'limite'],
    ['template <class T> struct Caja { explicit Caja(const Caja &); T x; }; extern Caja<int> k;', 'limite'],
    [
      'template <class T> struct Caja { Caja(const Caja<T> &) = delete; T x; }; extern Caja<int> k;',
      'limite',
    ],
    ['template <class T> struct Caja { Caja &operator=(Caja &&); T x; }; extern Caja<int> k;', 'limite'],
    ['template <class T> struct Caja { Caja(Caja &&); T x; }; extern Caja<int> k;', 'limite'],
    ['template <class T> struct Caja { Caja(Caja &); T x; }; extern const Caja<int> k;', 'limite'],
    ['template <class T> struct Caja { ~Caja(); T x; }; extern Caja<int> k;', 'limite'],
    ['struct B { }; template <class T> struct Caja : B { T x; }; extern Caja<int> k;', 'limite'],
    ['struct N { N(N &&); }; template <class T> struct Caja { T x; }; extern Caja<N> k;', 'limite'],
    ['struct N { int n; }; template <class T> struct Caja { T x; }; extern Caja<N> k;', null],
    ['extern std::vector<std::unique_ptr<int>> k;', 'limite'],
    ['extern std::vector<std::vector<int>> k;', null],
  ])('copiar `k` con %s', (cabecera, clase) => {
    const suyo = impide(`${cabecera} ${POR_VALOR}`, 'f(k);');
    if (clase === null) expect(suyo).toBeNull();
    else expect(suyo).toMatch(new RegExp(`^${clase}: `, 'u'));
  });
});
