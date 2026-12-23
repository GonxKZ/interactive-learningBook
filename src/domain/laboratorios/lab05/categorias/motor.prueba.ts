/** Cada invariante se rompe con un estado estropeado a mano: así se sabe que vigila algo. */
import { describe, expect, it } from 'vitest';
import { elegidaEntreTres, estudiarExpresion, ligadurasDe } from './clasificar.ts';
import { ejecucionDe, instanteEn } from './ejecutar.ts';
import type { Accion, Estado } from './modelo.ts';
import { motorDeCategorias as motor } from './motor.ts';
import { escribirTipo } from '../comun/tipos.ts';

const rotos = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

const DE_DENTRO = 'nada se clasifica antes que lo que lleva dentro';
const TERMINAR: Accion = { tipo: 'terminar' };
const ELEGIR = (pieza: string): Accion => ({ tipo: 'elegir', pieza });

const cabecera =
  'struct S { int n; };\nextern S s;\nextern const S cs;\nextern int i;\nS crear();\nint f(int&);';
const clasificar = (expresion: string): Estado =>
  motor.iniciar({ actividad: 'clasificar', cabecera, expresion });
const texto = (estado: Estado, accion: Accion): string => {
  const [suceso] = motor.reducir(estado, accion).sucesos;
  return suceso === undefined ? '' : motor.narrar(suceso).texto;
};

describe('los invariantes de la mesa', () => {
  it('un trozo no se clasifica antes que los de dentro, ni dos veces', () => {
    const { estado } = motor.reducir(clasificar('std::move(s).n'), TERMINAR);
    if (estado.actividad !== 'clasificar') throw new Error('La actividad no cambia');
    expect(rotos(estado)).toEqual([]);
    expect(rotos({ ...estado, juzgados: estado.juzgados.toReversed() })).toEqual([DE_DENTRO]);
    expect(rotos({ ...estado, juzgados: [...estado.juzgados, ...estado.juzgados] })).toEqual([DE_DENTRO]);
  });

  const programa = (lineas: string): Estado =>
    motor.reducir(motor.iniciar({ actividad: 'ejecutar', lineas, modo: 'cpp23' }), TERMINAR).estado;
  const VIVO = 'todo objeto que se usa sigue vivo';
  const exigido = (estado: Estado): boolean | undefined =>
    motor.invariantes.find(({ nombre }) => nombre === VIVO)?.exigible?.(estado);

  it.each([
    ['const T& r = crear();\nint n = r.n;', true],
    ['const T& r = crear();\nconst T& q = r;\nint n = q.n;', true],
    ['T a(1);\nconst T& r = laMisma(a);\nint n = r.n;', true],
    ['const T& r = laMisma(crear());', false],
  ])('`%s` acaba con todo en orden', (lineas, seExige) => {
    const estado = programa(lineas);
    expect(rotos(estado)).toEqual([]);
    expect(exigido(estado)).toBe(seExige);
  });

  it('usar un objeto muerto rompe uno, y solo se permite si una referencia se quedó colgando', () => {
    const estado = programa('const T& r = laMisma(crear());\nint n = r.n;\nT a(1);');
    expect(rotos(estado)).toEqual([VIVO]);
    expect(exigido(estado)).toBe(false);
  });

  it.each([
    ['un desborde', 'T a(1);\nint n = 2147483647 + 1;'],
    ['algo que la mesa no sabe ejecutar', 'T a(1);\nint n = mirar(crear()) + mirar(crear());'],
  ])('si la historia se corta por %s, los objetos que quedan no cuentan', (_, lineas) => {
    const estado = programa(lineas);
    expect(rotos(estado)).toEqual([]);
    expect(motor.siguiente(estado)).toBeNull();
  });
});

describe('las dos preguntas', () => {
  it('un trozo espera a los que lleva dentro, y dice a cuál', () => {
    const inicio = clasificar('std::move(s).n');
    const { raiz } = estudiarExpresion(cabecera, 'std::move(s).n');
    expect(texto(inicio, ELEGIR(raiz?.id ?? ''))).toBe('Antes hay que clasificar `s`, que está dentro.');
    expect(texto(inicio, ELEGIR('referencia-1'))).toBe(
      'Primero hay que saber qué es la expresión entera. Después se prueban las referencias.',
    );
    expect(texto(inicio, ELEGIR('nodo-9999'))).toBe('Ahí no hay ninguna expresión que clasificar.');
  });

  it.each([
    ['s', 'sí, sí, no, no', 'S &'],
    ['cs', 'no, sí, no, no', 'const S &'],
    ['std::move(s)', 'no, sí, sí, sí', 'S &&'],
    ['std::move(cs)', 'no, sí, no, sí', 'const S &'],
    ['crear()', 'no, sí, sí, sí', 'S &&'],
    ['i + 1', 'no, sí, sí, sí', 'int &&'],
  ])('a `%s` se le ligan las referencias: %s', (expresion, seLigan, gana) => {
    const ligaduras = ligadurasDe(estudiarExpresion(cabecera, expresion));
    expect(ligaduras.map(({ conversion }) => (conversion === null ? 'no' : 'sí')).join(', ')).toBe(seLigan);
    const elegida = elegidaEntreTres(ligaduras);
    expect(elegida === null ? 'ninguna' : escribirTipo(elegida.tipo)).toBe(gana);
  });

  it('lo que no compila se acaba en el trozo que falla', () => {
    const { estado, sucesos } = motor.reducir(clasificar('f(42) + 1'), TERMINAR);
    expect(motor.siguiente(estado)).toBeNull();
    expect(sucesos).toHaveLength(1);
    expect(motor.piezas(estado)).toEqual([
      'expresion',
      'casilla-lvalue',
      'casilla-xvalue',
      'casilla-prvalue',
    ]);
    expect(texto(clasificar('3 +'), { tipo: 'seguir' })).not.toBe('');
    expect(motor.siguiente(clasificar('3 +'))).toBeNull();
  });
});

describe('los programas', () => {
  const alFinal = (lineas: string) => {
    const ejecucion = ejecucionDe({ lineas, modo: 'cpp23' });
    return instanteEn(ejecucion, ejecucion.sucesos.length);
  };

  it('asignarse a sí mismo no vacía a nadie', () => {
    const { objetos } = alFinal('T a(5);\na = std::move(a);');
    expect(objetos.get(1)).toMatchObject({ valor: 5, vaciado: false });
  });

  it('dentro de un programa no se elige el orden', () => {
    const inicio = motor.iniciar({ actividad: 'ejecutar', lineas: 'T a(5);', modo: 'cpp23' });
    expect(texto(inicio, ELEGIR('objeto-1'))).toBe(
      'Aquí el orden lo fija la norma: solo se puede dejar que el programa siga.',
    );
  });
});
