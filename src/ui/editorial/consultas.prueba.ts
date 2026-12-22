import { describe, expect, it } from 'vitest';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { apariciones, nombrador, posicionDe, responsableDe } from './consultas.ts';

const { plan } = libroDePrueba.contenido;

describe('quién se encarga de cada cosa', () => {
  it('cada término y cada hito tienen el capítulo que los declara en el plan', () => {
    expect(responsableDe(plan, 'terminos', 'vida-util')?.id).toBe('ambito-y-vida');
    expect(responsableDe(plan, 'terminos', 'objeto')?.id).toBe('objetos-y-valores');
    expect(responsableDe(plan, 'hitos', 'ms-1960-mccarthy-lisp-gc')?.id).toBe('lisp');
    expect(responsableDe(plan, 'terminos', 'nadie')).toBeNull();
  });

  it('el orden de lectura numera los capítulos de todo el libro seguidos', () => {
    expect(posicionDe(plan, 'coma-flotante')).toBe(0);
    expect(posicionDe(plan, 'objetos-y-valores')).toBe(3);
    expect(posicionDe(plan, 'lisp')).toBe(6);
    expect(posicionDe(plan, 'no-existe')).toBeNull();
  });
});

describe('cómo se llama un término', () => {
  const nombrar = nombrador(libroDePrueba);

  it('por su ficha y, si aún no la tiene, por su identificador', () => {
    expect(nombrar('vida-util')).toBe('vida útil');
    expect(nombrar('marco-de-llamada')).toBe('marco de llamada');
  });

  it('uno que ningún capítulo se compromete a construir es un error', () => {
    expect(() => nombrar('nadie')).toThrow('Los datos enlazan con «nadie», que no es ningún término.');
  });
});

describe('dónde aparece algo en el libro', () => {
  it('los apartados que lo enlazan, en orden de lectura', () => {
    expect(apariciones(libroDePrueba, 'termino:objeto')).toEqual([
      'seccion:ambito-y-vida#nombre-y-entidad',
      'seccion:ambito-y-vida#vida-util',
    ]);
  });

  it('una obra aparece también en los capítulos que la tienen entre sus fuentes, sin repetir capítulo', () => {
    const lugares = apariciones(libroDePrueba, 'recurso:04-especificacion-2024-wg14-c23-n3220');
    expect(lugares.slice(0, 4)).toEqual([
      'capitulo:coma-flotante',
      'capitulo:llamadas-y-pila',
      'capitulo:fallos-de-pagina',
      'capitulo:objetos-y-valores',
    ]);
    expect(lugares).toContain('seccion:ambito-y-vida#ambito');
    expect(lugares).not.toContain('capitulo:ambito-y-vida');
  });

  it('lo que narra un capítulo entero aparece como capítulo', () => {
    expect(apariciones(libroDePrueba, 'hito:ms-1960-mccarthy-lisp-gc')).toEqual(['capitulo:lisp']);
  });
});
