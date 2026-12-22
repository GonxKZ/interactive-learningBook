import { describe, expect, it } from 'vitest';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { dependenciasDe } from './fichero.ts';

describe('las fichas que necesita una ficha', () => {
  it('un hito lleva las obras que lo documentan y las que fechan sus momentos, sin repetir', () => {
    expect(dependenciasDe(libroDePrueba, ['hito:ms-1960-mccarthy-lisp-gc'])).toEqual([
      'recurso:05-1979-mccarthy-hopl1-history-of-lisp',
    ]);
  });

  it('un término lleva las obras que cita', () => {
    expect(dependenciasDe(libroDePrueba, ['termino:vida-util'])).toEqual([
      'recurso:04-especificacion-2024-wg14-c23-n3220',
      'recurso:07-spec-2023-wg21-cpp23-n4950',
    ]);
  });

  it('una obra no necesita nada más, y lo que ya se pidió no se repite', () => {
    expect(
      dependenciasDe(libroDePrueba, ['recurso:04-especificacion-2024-wg14-c23-n3220', 'termino:vida-util']),
    ).toEqual(['recurso:07-spec-2023-wg21-cpp23-n4950']);
  });
});
