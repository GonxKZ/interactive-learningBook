import { describe, expect, it } from 'vitest';
import { programaDe } from './_pruebas/a-mano.ts';
import { hijosDe, type Nodo } from './ast.ts';
import { resolverNombres, type NombresResueltos, type SucesoDeNombres } from './resolutor.ts';

interface Resuelto extends NombresResueltos {
  readonly sucesos: readonly SucesoDeNombres[];
  /** A qué se refiere cada uso de un nombre, en el orden del texto. */
  readonly usosDe: (nombre: string) => readonly string[];
  /** Las ranuras de los símbolos con ese nombre, en el orden en que se declaran. */
  readonly ranurasDe: (nombre: string) => readonly number[];
}

function resolver(fuente: string): Resuelto {
  const programa = programaDe(fuente);
  const sucesos: SucesoDeNombres[] = [];
  const nombres = resolverNombres(programa, (suceso) => sucesos.push(suceso));
  const { usos, simbolos } = nombres;
  const recorrer = (nodo: Nodo): readonly Nodo[] => [
    nodo,
    ...hijosDe(nodo).flatMap((hijo) => recorrer(hijo.nodo)),
  ];
  const enOrden = Array.from(recorrer(programa)).sort(
    (a, b) => a.tramo.inicio.indice - b.tramo.inicio.indice,
  );
  return {
    ...nombres,
    sucesos,
    usosDe: (nombre) =>
      enOrden.flatMap((nodo) => {
        const escrito = nodo.clase === 'identificador' || nodo.clase === 'asignacion' ? nodo.nombre : null;
        const uso = usos.get(nodo.id);
        if (escrito !== nombre || uso === undefined) return [];
        if (uso.clase === 'sobrecargada') return ['sobrecargada'];
        const simbolo = simbolos.get(uso.simbolo);
        const linea = simbolo?.tramo?.inicio.linea ?? 'L';
        return [`${linea}${uso.captura === null ? '' : ` captura ${uso.captura}`}`];
      }),
    ranurasDe: (nombre) =>
      Array.from(simbolos.values())
        .filter((simbolo) => simbolo.nombre === nombre)
        .map(({ ranura }) => ranura),
  };
}

describe('a qué se refiere cada nombre', () => {
  it('un bloque interior oculta el nombre de fuera solo hasta que se cierra', () => {
    const { usosDe, errores } = resolver(`fn principal() {
      sea a = 1;
      si cierto {
        escribe(texto(a));
        sea a = 2;
        escribe(texto(a));
      }
      escribe(texto(a));
    }`);
    expect(errores).toEqual([]);
    expect(usosDe('a')).toEqual(['2', '5', '2']);
    expect(usosDe('escribe')).toEqual(['L', 'L', 'L']);
    expect(usosDe('texto')).toEqual(['sobrecargada', 'sobrecargada', 'sobrecargada']);
  });

  it('el valor de una variable todavía ve la de fuera que se llama igual', () => {
    const { usosDe, errores } = resolver('sea a = 1;\nfn f() {\n  sea a =\n    a + 1;\n  a;\n}');
    expect(errores).toEqual([]);
    expect(usosDe('a')).toEqual(['1', '3']);
  });

  it('busca también en los límites de un `para` y en los campos de una estructura', () => {
    const { usosDe, errores } = resolver(`estructura P { x: Ent }
sea a = 1;
fn f(b: Ent) {
  para i en a..b { }
  sea p = P { x: a };
  sea q = p con { x: b };
}`);
    expect(errores).toEqual([]);
    expect(usosDe('a')).toEqual(['2', '2']);
    expect(usosDe('b')).toEqual(['3', '3']);
  });

  it('una nativa se puede volver a declarar, y también `RADIO`', () => {
    const { usosDe, errores } = resolver(
      'sea RADIO = RADIO;\nfn texto(a: Ent) {}\nfn f() { texto(1); RADIO; }',
    );
    expect(errores).toEqual([]);
    expect(usosDe('RADIO')).toEqual(['L', '1']);
    expect(usosDe('texto')).toEqual(['2']);
  });

  it('dos funciones pueden tener parámetros con el mismo nombre', () => {
    const { usosDe, errores } = resolver('fn f(a: Ent) { a; }\nfn g(a: Num) { a; }');
    expect(errores).toEqual([]);
    expect(usosDe('a')).toEqual(['1', '2']);
  });

  it('explica con más detalle los nombres que casi se ven', () => {
    const codigos = (fuente: string): readonly string[] =>
      resolver(fuente).errores.map(({ codigo }) => codigo);
    expect(codigos('sea a = a;')).toEqual(['dentro-de-si-misma']);
    expect(codigos('fn f() { sea g = fn() { g(); }; }')).toEqual(['dentro-de-si-misma']);
    expect(codigos('fn f() { b; } sea b = 1; sea b = 2;')).toEqual(['declarado-despues', 'nombre-repetido']);
    expect(codigos('fn f() { para i en 0..1 {} i; }')).toEqual(['fuera-de-su-bloque']);
    expect(codigos('fn f() { sea g = fn(a: Ent) {}; a; }')).toEqual(['sin-declarar']);
    expect(codigos('fn f() { Particula; }')).toEqual(['estructura-como-valor']);
    expect(codigos('fn f() { -true; abd(1); zzz; }')).toEqual([
      'nombre-de-otro-lenguaje',
      'sin-declarar',
      'sin-declarar',
    ]);
    expect(resolver('fn f() { abd(1); }').errores[0]?.arreglo?.rotulo).toBe('Escribir `abs`');
  });

  it('señala la primera declaración cuando un nombre se repite o llega tarde', () => {
    const lineas = (fuente: string): readonly (number | undefined)[] =>
      resolver(fuente).errores.map(({ relacionado }) => relacionado?.tramo.inicio.linea);
    expect(lineas('sea a = 1;\nsea a = 2;')).toEqual([1]);
    expect(lineas('fn f(a: Ent,\n a: Ent) {}')).toEqual([1]);
    expect(lineas('fn f() { b; }\nsea b = 1;\nsea b = 2;')).toEqual([2, 2]);
    expect(lineas('sea a = 1;\nsea a = 2;\nsea a = 3;\nsea a = 4;')).toEqual([1, 1, 1]);
  });

  it('avisa una vez en cada función del mismo nombre que no existe', () => {
    const codigos = (fuente: string): readonly string[] =>
      resolver(fuente).errores.map(({ codigo }) => codigo);
    expect(codigos('fn f() { zz; zz; si zz {} fn() { zz; }; }')).toEqual(['sin-declarar', 'sin-declarar']);
    expect(codigos('fn f() { zz; } fn g() { zz; zz; }')).toEqual(['sin-declarar', 'sin-declarar']);
    expect(codigos('fn f() { zz; yy; zz; }')).toEqual(['sin-declarar', 'sin-declarar']);
  });

  it('cada nombre repetido cuenta desde entonces', () => {
    expect(resolver('sea a = 1;\nsea a = 2;\nsea b = a;').usosDe('a')).toEqual(['2']);
  });
});

describe('las ranuras', () => {
  it('se reparten por función y las de un bloque cerrado se vuelven a usar', () => {
    const { ranurasDe, funciones, globales, errores } = resolver(`sea g = 1;
    fn f(p: Ent, q: Ent) {
      sea a = 1;
      si cierto { sea b = 1; sea c = 2; } sino { sea d = 3; }
      sea e = 4;
      para i en 0..3 { sea h = i; }
      sea j = 5;
    }`);
    expect(errores).toEqual([]);
    expect([ranurasDe('p'), ranurasDe('q'), ranurasDe('a')]).toEqual([[0], [1], [2]]);
    expect([ranurasDe('b'), ranurasDe('c'), ranurasDe('d'), ranurasDe('e')]).toEqual([[3], [4], [3], [3]]);
    // Un `para` se guarda dos ranuras para él antes de la de su variable.
    expect([ranurasDe('i'), ranurasDe('h'), ranurasDe('j')]).toEqual([[6], [7], [4]]);
    expect(Array.from(funciones.values(), ({ nombre, ranuras }) => [nombre, ranuras])).toEqual([['f', 8]]);
    // Las dos constantes y las cinco nativas van delante de `g` y `f`.
    expect([ranurasDe('g'), ranurasDe('f'), globales]).toEqual([[7], [8], 9]);
  });
});

describe('las capturas', () => {
  it('pasan de una función a la siguiente, sin repetirse', () => {
    const { funciones, usosDe, simbolos, errores } = resolver(`fn f(p: Ent) {
      var n = 0;
      sea suelta = 1;
      sea g = fn() {
        sea h = fn() -> Ent {
          n = n + p;
          devuelve n;
        };
        n;
      };
    }`);
    expect(errores).toEqual([]);
    const capturas = Array.from(funciones.values(), ({ capturas: cuales }) =>
      cuales.map(({ nombre, esLocal, indice }) => [nombre, esLocal, indice]),
    );
    // Se guardan al cerrar cada función, así que la de más adentro va la primera.
    expect(capturas).toEqual([
      [
        ['n', false, 0],
        ['p', false, 1],
      ],
      [
        ['n', true, 1],
        ['p', true, 0],
      ],
      [],
    ]);
    expect(usosDe('n')).toEqual(['2 captura 0', '2 captura 0', '2 captura 0', '2 captura 0']);
    expect(usosDe('p')).toEqual(['1 captura 1']);
    const capturadas = Array.from(simbolos.values())
      .filter(({ capturada }) => capturada)
      .map(({ nombre }) => nombre);
    expect(capturadas).toEqual(['p', 'n']);
  });

  it('no cuentan las globales ni las nativas', () => {
    const { funciones, usosDe } = resolver('sea a = 1; fn f() { sea g = fn() { a; escribe("a"); }; }');
    expect(Array.from(funciones.values(), ({ capturas }) => capturas)).toEqual([[], []]);
    expect(usosDe('a')).toEqual(['1']);
  });
});

describe('los sucesos', () => {
  it('cuentan la búsqueda de dentro afuera', () => {
    const { sucesos } = resolver('sea a = 1; fn f(b: Ent) { si cierto { b; a; abs(b); } }');
    const nombres = new Map(
      sucesos.flatMap((s) => (s.tipo === 'abre' ? [[s.ambito.id, s.ambito.clase]] : [])),
    );
    const busquedas = sucesos.flatMap((s) =>
      s.tipo === 'busca' ? [[s.nombre, s.hallazgo, s.recorrido.map((id) => nombres.get(id))]] : [],
    );
    expect(busquedas).toEqual([
      ['b', 'ranura', ['bloque', 'funcion']],
      ['a', 'global', ['bloque', 'funcion', 'programa']],
      ['abs', 'sobrecargada', ['bloque', 'funcion', 'programa', 'inicial']],
      ['b', 'ranura', ['bloque', 'funcion']],
    ]);
  });

  it('abren y cierran los ámbitos en su orden, con su nombre', () => {
    const { sucesos } = resolver('fn f() { para i en 0..1 { sea g = fn() { i; }; } }');
    const vistos = sucesos.flatMap((suceso) =>
      suceso.tipo === 'abre' || suceso.tipo === 'cierra'
        ? [`${suceso.tipo} ${suceso.ambito.nombre}`]
        : suceso.tipo === 'captura'
          ? [`${suceso.captura.nombre} en ${suceso.lugar}`]
          : [],
    );
    expect(vistos).toEqual([
      'abre lo que ya viene con L',
      'abre el programa',
      'abre la función `f`',
      'abre las vueltas de `i`',
      'abre una función sin nombre',
      'i en 0',
      'cierra una función sin nombre',
      'cierra las vueltas de `i`',
      'cierra la función `f`',
      'cierra el programa',
      'cierra lo que ya viene con L',
    ]);
  });
});
