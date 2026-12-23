import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import { entornoDe } from './entorno.ts';
import { entender } from './significado.ts';
import { escribirTipo } from './tipos.ts';

function entorno(texto: string) {
  const analisis = analizar(texto, 'cpp');
  expect(analisis.errores).toEqual([]);
  return entornoDe(analisis, entender(analisis));
}

const miembrosDe = (texto: string, cual: string) => entorno(texto).clases.get(cual)?.miembros;

describe('los nombres libres', () => {
  it('guarda cada versión de una función una sola vez', () => {
    const { libres } = entorno(
      'int f(int); int f(int); int f(long); extern int f2; int g(int, int = 3, int = 4);',
    );
    expect(libres.get('f')?.map(({ tipo }) => escribirTipo(tipo))).toEqual(['int (int)', 'int (long)']);
    expect(libres.get('f2')).toMatchObject([{ que: 'variable', obligatorios: 0, bits: null }]);
    expect(libres.get('g')).toMatchObject([{ obligatorios: 1, conObjeto: false, enPlantilla: false }]);
  });

  it('una amiga definida en la clase se llama desde fuera', () => {
    const { libres, clases } = entorno('struct S { friend int amiga(const S&); int suya(); };');
    expect([...libres.keys()]).toEqual(['amiga']);
    expect([...(clases.get('S')?.miembros.keys() ?? [])]).toEqual(['suya', 'operator=']);
  });

  it('los alias de dentro de una clase llevan su nombre delante', () => {
    const { alias } = entorno('using U = int; struct S { typedef long L; };');
    expect([...alias].map(([nombre, tipo]) => [nombre, escribirTipo(tipo)])).toEqual([
      ['U', 'int'],
      ['S::L', 'long'],
    ]);
  });

  it('una función borrada dice que lo está, con lo que recibe', () => {
    const { libres } = entorno('int f(int&, char) = delete;');
    expect(libres.get('f')?.[0]?.borrada).toEqual({
      mensaje:
        'La función que toca, `f(int &, char)`, está borrada: se declaró con `= delete`. El compilador la elige porque es la que encaja, y solo después mira si se puede usar.',
      regla: '[dcl.fct.def.delete] ¶2',
    });
    const [borrado] = entorno('struct S { S(int) = delete; };').clases.get('S')?.constructores ?? [];
    expect(borrado?.borrada?.mensaje).toBe(
      'El constructor que toca, `S(int)`, está borrado: se declaró con `= delete` para que nadie lo use.',
    );
  });
});

describe('las clases', () => {
  it('los datos van en orden, y los `static` aparte', () => {
    const suya = entorno('struct S { int a; static int s; mutable long b = 2; int c : 3; };').clases.get('S');
    expect(
      suya?.datos.map(({ conocido: { nombre, mutable, bits }, conValor }) => [
        nombre,
        mutable,
        bits,
        conValor,
      ]),
    ).toEqual([
      ['a', false, null, false],
      ['b', true, null, true],
      ['c', false, 3, false],
    ]);
    expect(suya?.miembros.get('s')).toMatchObject([{ estatico: true }]);
  });

  it('si no se sabe cuántos bits ocupa, por lo menos se sabe que es un campo de bits', () => {
    expect(miembrosDe('extern const int N; struct S { int c : N; };', 'S')?.get('c')).toMatchObject([
      { bits: NaN },
    ]);
  });

  it('una clase de dentro se llama con el nombre de la de fuera delante', () => {
    const { clases } = entorno('struct A { struct B { int m; struct C { int k; }; } b; };');
    expect([...clases.keys()].toSorted()).toEqual(['A', 'A::B', 'A::B::C']);
    expect([...(clases.get('A::B')?.miembros.keys() ?? [])]).toEqual(['m', 'operator=']);
  });

  it('lo de una unión sin nombre es de la clase que la contiene', () => {
    const { clases } = entorno('struct S { union { int i; float f; }; int z; };');
    const suya = clases.get('S');
    expect(suya?.datos.map(({ conocido }) => conocido.nombre)).toEqual(['i', 'f', 'z']);
    expect(suya?.conSinNombre).toBe(true);
    // Con un nombre detrás es un miembro como otro cualquiera.
    const conNombre = entorno('struct S { union { int i; float f; } u; };').clases.get('S');
    expect(conNombre?.datos.map(({ conocido }) => conocido.nombre)).toEqual(['u']);
    expect(conNombre?.conSinNombre).toBe(false);
  });

  it('lo que se puede nombrar desde fuera depende de la palabra de arriba', () => {
    const publicos = (texto: string) =>
      [...(miembrosDe(texto, 'S')?.values() ?? [])]
        .flat()
        .filter(({ publico, nombre }) => publico && nombre !== 'operator=')
        .map(({ nombre }) => nombre)
        .join('');
    expect(publicos('struct S { int a; private: int b; int c; public: int d; protected: int e; };')).toBe(
      'ad',
    );
    expect(publicos('class S { int a; public: int b; union { int c; int d; }; private: int e; };')).toBe(
      'bcd',
    );
    expect(publicos('union S { int a; private: int b; };')).toBe('a');
  });

  it('definir fuera un miembro no lo repite', () => {
    const texto = 'struct S { static int t; int f(); }; int S::t = 3; int S::f() { return 1; }';
    expect(miembrosDe(texto, 'S')?.get('t')).toHaveLength(1);
    expect(miembrosDe(texto, 'S')?.get('f')).toHaveLength(1);
    expect([...entorno(texto).libres.keys()]).toEqual([]);
  });

  it('apunta las bases, si es una unión y si le falta algún cuerpo', () => {
    const { clases } = entorno(
      'struct A {}; struct B : A, std::string { virtual int v() = 0; }; union U { int i; };',
    );
    expect(clases.get('B')).toMatchObject({ bases: ['A', 'std::string'], abstracta: true, esUnion: false });
    expect(clases.get('U')).toMatchObject({ bases: [], abstracta: false, esUnion: true });
  });

  it('el primer parámetro puede ser el objeto', () => {
    const f = miembrosDe('struct S { int f(this S& yo, int n); int g(int n); };', 'S');
    expect(f?.get('f')).toMatchObject([{ conObjeto: true, obligatorios: 2 }]);
    expect(f?.get('g')).toMatchObject([{ conObjeto: false, obligatorios: 1 }]);
  });
});
