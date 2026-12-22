/**
 * La pregunta y la promesa de cada capítulo se escriben con el marcado de los datos y salen en su portada,
 * en la lista de su volumen y en los buscadores. Un `*` de C sin comillas de código detendría la
 * construcción, y un `[[nodiscard]]` pasaría por un enlace al glosario. Aquí se sabe en un segundo.
 */
import { describe, expect, test } from 'vitest';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';

const planes = Object.values(
  import.meta.glob<PlanDeVolumen>('/contenido/plan/volumen-*.ts', { eager: true, import: 'default' }),
);

describe('las preguntas y las promesas del plan', () => {
  test('se leen sin errores y no enlazan con nada', () => {
    const textos = planes.flatMap(({ capitulos }) =>
      capitulos.flatMap(({ id, pregunta, promesa }) => [
        { donde: `la pregunta de ${id}`, texto: pregunta },
        { donde: `la promesa de ${id}`, texto: promesa },
      ]),
    );
    expect(textos.length).toBeGreaterThan(500);
    const malos = textos.flatMap(({ donde, texto }) => {
      const { fragmentos, errores } = analizarMarcado(texto);
      const enlaces = fragmentos.filter(({ clase }) => clase === 'termino');
      return errores.length + enlaces.length === 0 ? [] : [{ donde, errores, enlaces }];
    });
    expect(malos).toEqual([]);
  });
});
