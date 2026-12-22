import { describe, expect, it } from 'vitest';
import { escenarios } from './escenas.ts';
import { aplicar, empezar } from './maquina.ts';
import type { Configuracion, Estado, Puesto } from './maquina.ts';
import { examinar, piezas } from './piezas.ts';

const minimo = escenarios.find(({ id }) => id === 'el-minimo')?.configuracion;
const con = (puestos: readonly Puesto[], falla = false): Configuracion => {
  if (minimo === undefined) throw new Error('Falta la escena «el-minimo»');
  return { ...minimo, puestos, falla };
};
const avanzar = (estado: Estado, veces: number): Estado =>
  veces === 0 ? estado : avanzar(aplicar(estado, { tipo: 'seguir' }).estado, veces - 1);
const valor = (estado: Estado, id: string) => examinar(estado, id)?.valor;
const libera = (hueco: string, variable: string): Puesto => ({ hueco, variable });

describe('el programa', () => {
  const estado = empezar(con([libera('2', 'a'), libera('2', 'b')]));

  it('tiene sus líneas y sus huecos en el orden en que se leen', () => {
    const partes = examinar(estado, 'programa')?.partes ?? [];
    expect(partes.map((id) => examinar(estado, id)?.nombre)).toEqual([
      '`char *a = crear();`',
      '`char *b = crear();`',
      '`if (falla)`',
      'El hueco 1',
      '`return 1;`',
      '`char *c = a;`',
      '`mirar(c);`',
      'El hueco 2',
      '`guardar(b);`',
      'El hueco 3',
    ]);
    expect(partes.slice(0, 4)).toEqual([
      'programa/linea-1',
      'programa/linea-2',
      'programa/linea-3',
      'programa/hueco-1',
    ]);
    expect(partes.map((id) => examinar(estado, id)?.padre)).toEqual(partes.map(() => 'programa'));
  });

  it('dice por dónde va', () => {
    expect(valor(estado, 'programa')).toBe('va por `char *a = crear();`');
    expect(valor(avanzar(estado, 5), 'programa')).toBe('va por `free(a);`, en el hueco 2');
    expect(valor(avanzar(estado, 6), 'programa')).toBe('va por `free(b);`, en el hueco 2');
    expect(valor(avanzar(empezar(con([])), 6), 'programa')).toBe('va por el final');
    expect(examinar(estado, 'programa')?.explicacion).toBe(
      'Las líneas ya están escritas. En los huecos puedes poner `free`, y cada vez que cambias uno el programa vuelve a empezar.',
    );
  });

  it.each<[string, readonly Puesto[], number, RegExp]>([
    ['ha acabado bien', [libera('2', 'a')], 8, /^El programa acaba con todo/],
    ['ha acabado y pierde memoria', [], 7, /se queda sin liberar\.$/],
    [
      'detenido, porque libera algo dos veces',
      [libera('2', 'a'), libera('2', 'c')],
      7,
      /^`free\(c\)` intenta/,
    ],
    ['detenido, porque usa algo ya liberado', [libera('2', 'b')], 7, /^Esta línea usa `b`/],
  ])('%s', (como, puestos, pasos, explicacion) => {
    const final = avanzar(empezar(con(puestos)), pasos);
    expect(final.fin).not.toBeNull();
    expect(valor(final, 'programa')).toBe(como);
    expect(examinar(final, 'programa')?.explicacion).toMatch(explicacion);
  });
});

describe('las líneas', () => {
  const lineas = (estado: Estado): readonly (string | undefined)[] =>
    [1, 2, 3, 4, 5, 6, 7].map((n) => valor(estado, `programa/linea-${n}`));

  it('las que han pasado, la que toca y las que faltan', () => {
    expect(lineas(avanzar(empezar(con([])), 1))).toEqual([
      'ejecutada',
      'le toca',
      'todavía no',
      'todavía no',
      'todavía no',
      'todavía no',
      'todavía no',
    ]);
  });

  it('si no falla nada, la salida se ha saltado y la pregunta no', () => {
    expect(lineas(avanzar(empezar(con([])), 3)).slice(2, 5)).toEqual([
      'ejecutada',
      'se ha saltado',
      'le toca',
    ]);
  });

  it('si algo falla, el programa acaba en la salida y lo de debajo no se ejecuta', () => {
    const final = avanzar(empezar(con([libera('1', 'a')], true)), 5);
    expect(lineas(final)).toEqual([
      'ejecutada',
      'ejecutada',
      'ejecutada',
      'aquí ha acabado',
      'no se ha ejecutado',
      'no se ha ejecutado',
      'no se ha ejecutado',
    ]);
    expect(valor(final, 'programa/hueco-1')).toBe('`free(a);`, ejecutada');
  });

  it('la que se tropieza queda señalada', () => {
    const final = avanzar(empezar(con([libera('2', 'b')])), 7);
    expect(valor(final, 'programa/linea-7')).toBe('aquí se ha detenido');
  });

  it.each([
    [1, /^Pide un trozo de memoria y guarda su dirección en `a`\./],
    [3, /^Las líneas que van dentro/],
    [4, /^Acaba el programa antes de tiempo\./],
    [5, /^Copia la dirección que hay en `a`, y el trozo no\./],
    [6, /^Recibe el trozo prestado\./],
    [7, /^Se queda con el trozo/],
  ])('la línea %i dice qué hace', (numero, explicacion) => {
    expect(examinar(empezar(con([])), `programa/linea-${numero}`)?.explicacion).toMatch(explicacion);
  });
});

describe('los huecos', () => {
  it('vacíos, o con los `free` que tengan', () => {
    const estado = empezar(con([libera('2', 'a'), libera('2', 'b')]));
    expect(valor(estado, 'programa/hueco-1')).toBe('vacío');
    expect(valor(estado, 'programa/hueco-2')).toBe('`free(a);` `free(b);`, todavía no');
    expect(valor(avanzar(estado, 6), 'programa/hueco-2')).toBe('`free(a);` `free(b);`, le toca');
  });

  it('dicen qué se puede liberar en ellos', () => {
    const estado = empezar(con([]));
    expect(examinar(estado, 'programa/hueco-1')?.explicacion).toBe(
      'Aquí se puede liberar por `a` y `b`, que es lo que hay declarado antes de este punto.',
    );
    expect(examinar(estado, 'programa/hueco-3')?.explicacion).toContain('`a`, `b` y `c`');
  });

  it('uno sin nada declarado antes lo dice', () => {
    const estado = empezar({ lineas: [{ hace: 'hueco', id: '1' }], falla: false, puestos: [] });
    expect(examinar(estado, 'programa/hueco-1')?.explicacion).toBe(
      'Aquí no hay ninguna variable declarada, así que no se puede liberar nada.',
    );
  });
});

describe('las variables y los trozos', () => {
  it('aparecen cuando el programa llega a ellos', () => {
    const inicial = empezar(con([]));
    expect(piezas(inicial)).toEqual(['programa']);
    expect(piezas(avanzar(inicial, 4))).toEqual([
      'programa',
      'variable-a',
      'variable-b',
      'variable-c',
      'trozo-a',
      'trozo-b',
    ]);
    expect(examinar(inicial, 'variable-a')).toBeNull();
    expect(examinar(inicial, 'trozo-a')).toBeNull();
  });

  it('una copia señala el mismo trozo', () => {
    const estado = avanzar(empezar(con([])), 4);
    expect(valor(estado, 'variable-c')).toBe('la dirección del trozo de `a`');
    expect(examinar(estado, 'variable-c')?.nombre).toBe('La variable `c`');
    expect(examinar(estado, 'variable-c')?.explicacion).toMatch(/^Guarda una dirección, y eso no dice/);
    expect(examinar(estado, 'variable-c')?.relaciones).toEqual([
      { tipo: 'apunta', hacia: 'trozo-a', explicacion: 'Por esta dirección se llega al trozo.' },
    ]);
    expect(examinar(estado, 'trozo-a')).toMatchObject({
      nombre: 'El trozo de `a`',
      valor: 'sin liberar, y se llega por `a` y `c`',
      explicacion: 'Está pedido, y alguien tiene que liberarlo una sola vez, por la variable que sea.',
    });
    expect(valor(estado, 'trozo-b')).toBe('sin liberar, y se llega por `b`');
  });

  it('al liberar, la dirección se queda donde estaba en las dos variables', () => {
    const estado = avanzar(empezar(con([libera('2', 'a')])), 6);
    expect(valor(estado, 'trozo-a')).toBe('liberado');
    expect(examinar(estado, 'trozo-a')?.explicacion).toMatch(/^Ha vuelto al montón/);
    for (const id of ['variable-a', 'variable-c']) {
      expect(valor(estado, id)).toBe('una dirección que ya no sirve');
      expect(examinar(estado, id)?.explicacion).toMatch(/^El trozo de `a` ya está liberado/);
      expect(examinar(estado, id)?.relaciones[0]?.explicacion).toBe('Aquí estaba lo que señalaba.');
    }
    expect(valor(estado, 'variable-b')).toBe('la dirección del trozo de `b`');
  });

  it('lo que queda sin liberar al acabar es una fuga', () => {
    const final = avanzar(empezar(con([])), 7);
    expect(examinar(final, 'trozo-a')).toMatchObject({ valor: 'perdido', termino: 'fuga-de-memoria' });
    expect(examinar(final, 'trozo-a')?.explicacion).toMatch(/^El programa ha acabado sin liberarlo\./);
    expect(valor(final, 'trozo-b')).toBe('liberado');
  });

  it('si el programa se detiene, lo que queda no se cuenta como perdido', () => {
    const final = avanzar(empezar(con([libera('2', 'b')])), 7);
    expect(valor(final, 'trozo-a')).toBe('sin liberar, y se llega por `a` y `c`');
  });

  it.each<[string, readonly Puesto[], string, RegExp]>([
    ['b', [libera('2', 'b')], 'ya estaba liberado, y se intenta usar', /^Sus bytes pueden seguir/],
    [
      'a',
      [libera('2', 'a'), libera('2', 'c')],
      'ya estaba liberado, y se intenta liberar otra vez',
      /^Un trozo se libera una sola vez\./,
    ],
  ])('el trozo de `%s`, en el que se tropieza, dice por qué', (nombre, puestos, dice, explicacion) => {
    const final = avanzar(empezar(con(puestos)), 7);
    expect(valor(final, `trozo-${nombre}`)).toBe(dice);
    expect(examinar(final, `trozo-${nombre}`)?.explicacion).toMatch(explicacion);
  });

  it('un trozo liberado con el que nadie ha tropezado sigue solo liberado', () => {
    const final = avanzar(empezar(con([libera('2', 'a'), libera('3', 'b')])), 8);
    expect(valor(final, 'programa')).toBe('detenido, porque libera algo dos veces');
    expect(valor(final, 'trozo-a')).toBe('liberado');
  });

  it('lo que no existe no se puede examinar', () => {
    expect(examinar(empezar(con([])), 'otra-cosa')).toBeNull();
  });
});
