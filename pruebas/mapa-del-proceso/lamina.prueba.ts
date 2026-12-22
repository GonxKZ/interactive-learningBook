/** Los datos de la lámina del capítulo: que no quede ningún cabo suelto y que digan lo que enseña el texto. */
import { describe, expect, test } from 'vitest';
import lamina from '#contenido/laminas/lam-de-secciones-a-segmentos/lamina.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';

describe('los datos de la lámina', () => {
  test('forman una anatomía sin cabos sueltos', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  test('sin el índice de segmentos no hay memoria, y sin el de secciones no pasa nada', () => {
    const necesitan = (pieza: string): readonly string[] =>
      lamina.relaciones.flatMap(({ tipo, desde, hacia }) =>
        tipo === 'necesita' && hacia === pieza ? [desde] : [],
      );
    expect(necesitan('archivo/segmentos')).toContain('memoria');
    expect(necesitan('archivo/secciones')).toEqual([]);
  });
});
