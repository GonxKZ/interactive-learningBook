import { describe, expect, it } from 'vitest';
import { definirTermino } from './termino.ts';
import type { Termino, TerminoVecino } from './termino.ts';
import { defectosDeTerminos, vecindario } from './vecindario.ts';

const termino = (id: string, vecinos: readonly TerminoVecino[] = [], texto = 'Texto.'): Termino =>
  definirTermino({
    id,
    nombre: id,
    ingles: id,
    variantes: [],
    necesidad: texto,
    definicion: texto,
    frontera: texto,
    falsosAmigos: [],
    lenguajes: null,
    vecinos,
    citas: [{ recurso: 'obra', lugar: '§1' }],
  });

const objeto = termino('objeto', [{ termino: 'nombre', vinculo: 'se-distingue-de', explicacion: 'N.' }]);
const nombre = termino('nombre');
const vida = termino('vida', [
  { termino: 'objeto', vinculo: 'presupone', explicacion: 'V.' },
  { termino: 'ambito', vinculo: 'se-distingue-de', explicacion: 'Desde vida.' },
]);
const ambito = termino('ambito', [
  { termino: 'nombre', vinculo: 'presupone', explicacion: 'A.' },
  { termino: 'vida', vinculo: 'se-distingue-de', explicacion: 'Desde ámbito.' },
]);
const todos = [objeto, nombre, vida, ambito];

describe('los vecinos de un término', () => {
  it('reúne los que declara y los que lo declaran a él, cada uno leído desde aquí', () => {
    expect(vecindario('objeto', todos)).toEqual([
      { termino: 'nombre', vinculo: 'se-distingue-de', lectura: 'no es lo mismo que', explicacion: 'N.' },
      { termino: 'vida', vinculo: 'presupone', lectura: 'hace falta para entender', explicacion: 'V.' },
    ]);
  });

  it('lee al revés los vínculos que llegan', () => {
    expect(vecindario('nombre', todos).map(({ termino, lectura }) => [termino, lectura])).toEqual([
      ['objeto', 'no es lo mismo que'],
      ['ambito', 'hace falta para entender'],
    ]);
  });

  it('no repite un vínculo simétrico declarado desde los dos lados: se queda con el propio', () => {
    expect(vecindario('vida', todos)).toEqual([
      { termino: 'objeto', vinculo: 'presupone', lectura: 'no se entiende sin', explicacion: 'V.' },
      {
        termino: 'ambito',
        vinculo: 'se-distingue-de',
        lectura: 'no es lo mismo que',
        explicacion: 'Desde vida.',
      },
    ]);
  });

  it('un término que nadie nombra y que no nombra a nadie no tiene vecinos', () => {
    expect(vecindario('suelto', [...todos, termino('suelto')])).toEqual([]);
  });
});

describe('los defectos de la ontología', () => {
  const existe = (id: string): boolean => id === 'obra';

  it('un conjunto bien hecho no tiene ninguno', () => {
    expect(defectosDeTerminos(todos, existe)).toEqual([]);
  });

  it('avisa de un vecino que no existe, de uno repetido y de uno que es el propio término', () => {
    const roto = termino('roto', [
      { termino: 'nadie', vinculo: 'presupone', explicacion: 'X.' },
      { termino: 'objeto', vinculo: 'presupone', explicacion: 'X.' },
      { termino: 'objeto', vinculo: 'es-un', explicacion: 'X.' },
      { termino: 'roto', vinculo: 'es-un', explicacion: 'X.' },
    ]);
    expect(defectosDeTerminos([...todos, roto], existe)).toEqual([
      'El término «roto» tiene como vecino «nadie», que no es ningún término.',
      'El término «roto» nombra dos veces a «objeto» entre sus vecinos.',
      'El término «roto» se tiene a sí mismo como vecino.',
    ]);
  });

  it('avisa de una marca mal escrita y de un enlace a un término que no existe, diciendo en qué campo', () => {
    const malo = termino('malo', [], 'Un *énfasis sin cerrar y un enlace a [[fantasma]].');
    const defectos = defectosDeTerminos([...todos, malo], existe);
    expect(defectos).toContain(
      'El término «malo» enlaza en su necesidad con «fantasma», que no es ningún término.',
    );
    expect(
      defectos.filter((defecto) =>
        defecto.startsWith('El término «malo» tiene una marca mal escrita en su definición'),
      ),
    ).toHaveLength(1);
  });

  it('deja enlazar con un término previsto y sigue avisando de los demás', () => {
    const otro = termino(
      'otro',
      [{ termino: 'futuro', vinculo: 'presupone', explicacion: 'X.' }],
      'Se apoya en [[futuro]] y en [[fantasma]].',
    );
    const defectos = defectosDeTerminos([...todos, otro], existe, ['futuro']);
    expect(defectos).toContain(
      'El término «otro» enlaza en su necesidad con «fantasma», que no es ningún término.',
    );
    expect(defectos.filter((defecto) => defecto.includes('futuro'))).toEqual([]);
  });

  it('avisa de una cita a una obra que no está en la biblioteca y de un lugar vacío', () => {
    const citado = definirTermino({ ...nombre, id: 'citado', citas: [{ recurso: 'perdida', lugar: ' ' }] });
    expect(defectosDeTerminos([...todos, citado], existe)).toEqual([
      'El término «citado» cita «perdida», que no está en la biblioteca.',
      'El término «citado» cita «perdida» sin decir en qué lugar.',
    ]);
  });

  it('avisa de un identificador que no es un nombre estable y de dos términos con el mismo', () => {
    expect(defectosDeTerminos([...todos, termino('Vida Útil'), termino('nombre')], existe)).toEqual([
      'El identificador «Vida Útil» no es un nombre estable: minúsculas sin tildes y palabras unidas por guiones.',
      'Hay dos términos con el identificador «nombre».',
    ]);
  });

  it('avisa de unas marcas en el nombre, que sale también donde solo cabe texto llano', () => {
    const marcado = definirTermino({ ...nombre, id: 'volatile', nombre: '`volatile`', ingles: '*volatile*' });
    expect(defectosDeTerminos([...todos, marcado], existe)).toEqual([
      'El término «volatile» lleva marcas en `nombre`, que es texto llano: «volatile».',
      'El término «volatile» lleva marcas en `ingles`, que es texto llano: «volatile».',
    ]);
  });

  it('avisa de un texto vacío', () => {
    const vacio = definirTermino({ ...nombre, id: 'vacio', frontera: '  ' });
    expect(defectosDeTerminos([...todos, vacio], existe)).toEqual([
      'El término «vacio» no dice su frontera.',
    ]);
  });
});
