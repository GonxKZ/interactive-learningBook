/** Lo que se cuenta de un símbolo antes de leerlo y después, y de un nodo que un error dejará a medias. */
import { describe, expect, it } from 'vitest';
import type { Lenguaje } from '../comun/lexico.ts';
import { estudiar } from './estudio.ts';
import type { Estado } from './modelo.ts';
import { motorDeDeclaraciones as motor } from './motor.ts';

const en = (texto: string, pasos: number, lenguaje: Lenguaje = 'cpp'): Estado => ({
  actividad: 'analizar',
  lenguaje,
  texto,
  pasos,
});

const alFinal = (texto: string, lenguaje: Lenguaje = 'cpp') =>
  en(texto, estudiar(texto, lenguaje).analisis.pasos.length, lenguaje);

/** Lo que dice cada símbolo del texto, por su orden. */
function cuentan(texto: string, lenguaje: Lenguaje = 'cpp'): string[] {
  const estado = alFinal(texto, lenguaje);
  const cuantos = estudiar(texto, lenguaje).analisis.simbolos.length - 1;
  return Array.from(
    { length: cuantos },
    (_, i) => motor.examinar(estado, `simbolo-${i + 1}`)?.explicacion ?? '',
  );
}

describe('un símbolo', () => {
  it('antes de leerlo no se sabe qué hace', () => {
    const estado = en('int T; T * x;', 0);
    expect(motor.examinar(estado, 'simbolo-5')?.explicacion).toBe(
      'Todavía no se sabe qué hace: puede hacer un puntero, multiplicar o ir a donde apunta otro.',
    );
    expect(motor.examinar(estado, 'simbolo-1')?.explicacion).toBe('Una palabra reservada del lenguaje.');
    expect(motor.examinar(estado, 'simbolo-3')?.explicacion).toBe('Un signo.');
  });

  it('el mismo `*` hace un puntero o multiplica', () => {
    expect(cuentan('struct T; extern T * x;')).toContain('Aquí `*` hace un puntero.');
    expect(cuentan('int T, x; T * x;')).toContain('Aquí `*` multiplica.');
    expect(cuentan('extern int *p; *p;').at(-3)).toBe(
      'Aquí `*` va al objeto al que apunta lo que tiene detrás.',
    );
  });

  it('el mismo `(` agrupa, abre los parámetros, agrupa una cuenta o llama', () => {
    expect(cuentan('extern int (*p)(int);').filter((una) => una.includes('`(`'))).toEqual([
      'Aquí `(` agrupa: lo de dentro se lee antes que lo de fuera.',
      'Aquí `(` abre los parámetros de una función.',
    ]);
    expect(
      cuentan('extern int f(int); f((1));')
        .filter((una) => una.includes('`(`'))
        .slice(1),
    ).toEqual(['Aquí `(` llama a la función.', 'Aquí `(` agrupa: lo de dentro se calcula antes.']);
  });

  it.each([
    ['a += b;', '+=', 'suma y guarda el resultado en lo que tiene a la izquierda'],
    [
      'a <<= b;',
      '<<=',
      'corre los bits hacia la izquierda y guarda el resultado en lo que tiene a la izquierda',
    ],
    ['a &= b;', '&=', 'deja a 1 los bits que están a 1 en los dos y guarda el resultado'],
    ['a & b;', '&', 'deja a 1 los bits que están a 1 en los dos.'],
    ['a | b;', '|', 'pone a 1 los bits que están a 1 en alguno de los dos.'],
    ['a ^ b;', '^', 'pone a 1 los bits en los que son distintos.'],
    ['a <= b;', '<=', 'pregunta si lo de su izquierda es menor o igual.'],
    ['a == b;', '==', 'pregunta si los dos son iguales.'],
    ['a <=> b;', '<=>', 'compara los dos y dice cuál va delante.'],
    ['s.*m;', '.*', 'coge del objeto de su izquierda el miembro que dice el puntero de su derecha.'],
    ['p->*m;', '->*', 'va al objeto al que apunta lo de su izquierda'],
  ])('en %s, `%s`', (texto, signo, dice) => {
    const antes = 'struct S { int n; }; extern int a, b; extern S s, *p; extern int S::*m; ';
    const suyos = cuentan(antes + texto).filter((una) => una.startsWith(`Aquí \`${signo}\``));
    expect(suyos.at(-1)).toContain(dice);
  });

  it('la coma de una plantilla separa parámetros, y `auto` en C no hace nada', () => {
    expect(cuentan('template <class T, int N> void f(T (&a)[N]);')).toContain(
      'Aquí `,` separa dos parámetros de la plantilla.',
    );
    expect(cuentan('auto int x = 3;', 'c')[0]).toBe(
      'Aquí `auto` no hace nada: dice que la variable vive mientras dura su bloque, y eso ya pasaba.',
    );
  });

  it.each([
    ['extern int a, *const b;', 'cpp'],
    ['void f(int a = 1, ...) noexcept;', 'cpp'],
    ['struct S { int g() const &; int S::*m; int c : 3; };', 'cpp'],
    ['void f(int n, int a[static const 3], int b[*]);', 'c'],
    ['int a[2] = {1, 2 + 3}; a[1] = -a[0] < 3 ? 1 : 0;', 'cpp'],
    ['static const int n = sizeof(int); (int)n; auto g() -> int;', 'cpp'],
    ['struct A { int n; }; class B : public A { }; enum E : int { x, y }; std::vector<int> v;', 'cpp'],
  ] as const)('en %s', (texto, lenguaje) => {
    expect(cuentan(texto, lenguaje).join('\n')).toMatchSnapshot();
  });
});

describe('un nodo que un error deja a medias', () => {
  it('hasta el error solo está a medio leer', () => {
    const texto = 'int a[3; int b;';
    const { analisis } = estudiar(texto, 'cpp');
    const [error = 0] = analisis.fallos.keys();
    // De los que quedan a medias, el de más fuera: el primero que se abre.
    const id = analisis.abiertos.find(({ padre }) => padre === null)?.id ?? '';
    const abre = analisis.momentos[id]?.abre ?? 0;
    expect(motor.examinar(en(texto, abre + 1), id)).toMatchObject({
      nombre: `Nodo a medio leer (nodo ${id.slice(5)})`,
      explicacion: 'Lo que resulte ser depende de los símbolos que faltan.',
    });
    expect(motor.examinar(en(texto, error + 1), id)).toMatchObject({
      nombre: `Nodo sin terminar (nodo ${id.slice(5)})`,
      explicacion: 'Un error cortó la lectura antes de que se cerrara.',
    });
  });
});
