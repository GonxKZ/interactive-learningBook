/** Lo que se dice al leer una declaración pieza a pieza. */
import { describe, expect, it } from 'vitest';
import type { Leyendo } from './modelo.ts';
import { leyendo } from './leer.ts';

const abrir = (texto: string, recetas = false): Leyendo => ({
  actividad: 'leer',
  lenguaje: 'cpp',
  texto,
  recetas,
  leidas: [],
});

/** Lee la declaración entera y devuelve lo que se anuncia antes de cada pieza y lo que se dice después. */
function leer(texto: string, recetas = false): { readonly anuncios: string[]; readonly frases: string[] } {
  let estado = abrir(texto, recetas);
  const anuncios: string[] = [];
  const frases: string[] = [];
  for (let accion = leyendo.siguiente(estado); accion !== null; accion = leyendo.siguiente(estado)) {
    anuncios.push(leyendo.describir(accion, estado));
    const paso = leyendo.aplicar(estado, accion);
    if (!paso.procede) throw new Error(paso.texto);
    frases.push(paso.texto);
    estado = paso.estado;
  }
  return { anuncios, frases };
}

/** Lo que se contesta al elegir una pieza sin haber leído ninguna. */
function alSaltarA(texto: string, cual: number): string {
  const estado = abrir(texto);
  const pieza = leyendo.examinar(estado, 'declaracion')?.partes[cual];
  return leyendo.aplicar(estado, { tipo: 'elegir', pieza: pieza ?? '' }).texto;
}

describe('leer una declaración', () => {
  it('se llega al tipo base al final', () => {
    expect(leer('int (*a)[3];')).toEqual({
      anuncios: ['Leer `*` (pieza 1)', 'Leer `[3]` (pieza 2)', 'Leer el tipo base, `int`'],
      frases: [
        'Lee `*`: `a` es un puntero a…',
        'Lee `[3]`: `a` es un puntero a un array de 3…',
        'Llega al tipo base, `int`. `a` es un puntero a un array de 3 `int`.',
      ],
    });
  });

  it('un constructor y un destructor no tienen tipo base', () => {
    expect(leer('struct S { S(int); };')).toEqual({
      anuncios: ['Leer `(int)` (pieza 1)'],
      frases: ['Lee `(int)`: `S` es un constructor que recibe un `int`.'],
    });
    expect(leer('struct S { ~S(); };').frases).toEqual(['Lee `()`: `~S` es el destructor.']);
  });

  it('un alias nombra un tipo, y un método es de su clase', () => {
    expect(leer('typedef int *P;').frases.at(-1)).toBe(
      'Llega al tipo base, `int`. `P` nombra el tipo puntero a `int`.',
    );
    expect(leer('struct S { int f(); };').frases.at(-1)).toBe(
      'Llega al tipo base, `int`. `f` es una función miembro que no recibe nada y devuelve un `int`.',
    );
  });

  it('dice en qué pieza se equivoca cada receta, y qué lee', () => {
    expect(leer('int *a[2][3];', true).frases).toEqual([
      'Lee `[2]`: `a` es un array de 2… La de derecha a izquierda se equivoca aquí: lee `[3]`.',
      'Lee `[3]`: `a` es un array de 2 arrays de 3… La espiral se equivoca aquí: lee `*`.',
      'Lee `*`: `a` es un array de 2 arrays de 3 punteros a…',
      'Llega al tipo base, `int`. `a` es un array de 2 arrays de 3 punteros a `int`.',
    ]);
  });

  it('explica por qué no toca todavía la pieza elegida', () => {
    expect(alSaltarA('int **a;', 2)).toBe(
      'Antes va `*`: a la izquierda del nombre se lee de derecha a izquierda, y está más cerca.',
    );
    expect(alSaltarA('int a[2][3];', 2)).toBe(
      'Antes va `[2]`: a la derecha del nombre se lee de izquierda a derecha, y está más cerca.',
    );
    expect(alSaltarA('int *a[3];', 2)).toBe(
      'Antes va `[3]`. Lo que hay a la derecha se pega al nombre con más fuerza que `*`: así es la gramática (`[dcl.decl.general]` ¶5).',
    );
    expect(alSaltarA('int (*a)[3];', 2)).toBe(
      'Todavía no: `[3]` está fuera del paréntesis, y dentro queda `*`. Lo que está encerrado con el nombre se lee antes (`[dcl.meaning.general]` ¶8).',
    );
    expect(alSaltarA('int *a;', 2)).toBe('El tipo base se lee el último, y todavía falta `*`.');
    expect(alSaltarA('int *a;', 0)).toBe('El nombre es el punto de partida: ya está leído.');
  });

  it('una pieza no se lee dos veces, y la que no existe no se examina', () => {
    const inicio = abrir('int *a;', true);
    const primera = leyendo.siguiente(inicio);
    if (primera === null) throw new Error('Tiene que haber algo que leer.');
    const paso = leyendo.aplicar(inicio, primera);
    const estado = paso.procede ? paso.estado : inicio;
    expect(leyendo.aplicar(estado, primera).texto).toBe('Esa pieza ya está leída.');
    for (const id of ['nodo-999', 'lectura-espiral/0', 'lectura-espiral/2', 'lectura-otra/1', 'tipo']) {
      expect(leyendo.examinar(estado, id)).toBeNull();
    }
    expect(leyendo.examinar(estado, 'lectura-gramatica')?.valor).toBe('`a` es un puntero a …');
  });
});
