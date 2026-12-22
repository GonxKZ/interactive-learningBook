/** El libro de prueba con los hitos de la biblioteca de verdad, para ver las cronologías llenas. */
import type { Libro } from '#aplicacion/libro/libro.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { libroDePrueba } from './libro.ts';

export async function libroConHistoria(): Promise<Libro> {
  const biblioteca = await abrirBiblioteca();
  // Las fechas de cada momento las documenta otro equipo: aquí van las del libro de prueba, para ver las marcas.
  const hitos = biblioteca.hipergrafo.hitos.map((hito) => {
    const dePrueba = libroDePrueba.biblioteca.hipergrafo.hitos.find(({ id }) => id === hito.id);
    return dePrueba === undefined ? hito : { ...hito, fechas: dePrueba.fechas };
  });
  return {
    ...libroDePrueba,
    biblioteca: { ...biblioteca, hipergrafo: { ...biblioteca.hipergrafo, hitos } },
  };
}
