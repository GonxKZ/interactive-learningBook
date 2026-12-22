/**
 * Los resúmenes del catálogo se escriben con el marcado mínimo del libro: `código` y *cursiva*. Las páginas
 * de la biblioteca lo dibujan, y lo que no lo admite, como un título, no puede traerlo.
 */
import { describe, expect, it } from 'vitest';
import { obrasPublicables } from '#aplicacion/biblioteca/paginas.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';

const obras = obrasPublicables(await abrirBiblioteca());

describe('el marcado de las fichas de la biblioteca', () => {
  it('recorre las 1838 obras publicables', () => {
    expect(obras).toHaveLength(1838);
  });

  it('está bien escrito en todos los textos que se dibujan con él', () => {
    const errores = obras.flatMap(({ id, resumen, porQueEsencial }) =>
      [resumen, porQueEsencial].flatMap((texto) =>
        analizarMarcado(texto).errores.map((error) => `${id}: ${error}`),
      ),
    );
    expect(errores).toEqual([]);
  });

  it('no aparece donde se enseña el texto tal cual: título, autores, licencia y saberes previos', () => {
    const conMarcas = obras.flatMap(({ id, titulo, autores, licencia, prerrequisitos }) =>
      [
        titulo,
        licencia,
        ...autores,
        ...prerrequisitos.flatMap((uno) => (uno.clase === 'saber' ? [uno.texto] : [])),
      ]
        .filter((texto) => /`|\*\S[^*]*\*/u.test(texto))
        .map((texto) => `${id}: ${texto}`),
    );
    expect(conMarcas).toEqual([]);
  });
});
