/** El libro de la muestra de `<Ecuacion>`: el de siempre, con las fórmulas de prueba y las obras que citan. */
import type { Libro } from '#aplicacion/libro/libro.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import { ecuacionesDePrueba } from './ecuaciones.ts';
import { libroDePrueba } from './libro.ts';
import { OBRAS } from './obras.ts';

/** Las dos obras que citan, con los datos del catálogo maestro. */
const [plantilla] = OBRAS;
if (plantilla === undefined) throw new Error('No hay obras de prueba.');
const citadas: readonly Recurso[] = [
  {
    ...plantilla,
    id: 'hill-marty-2008-amdahl-multicore',
    titulo: "Amdahl's Law in the Multicore Era (IEEE Computer 2008)",
    autores: ['Mark D. Hill', 'Michael R. Marty'],
    anio: 2008,
    anioOriginal: 2008,
    url: 'https://research.cs.wisc.edu/multifacet/papers/ieeecomputer08_amdahl_multicore.pdf',
  },
  {
    ...plantilla,
    id: 'mutlu-eth-2022-lec23-caches',
    titulo: 'ETH Zürich DDCA Lecture 23: Memory Hierarchy and Caches',
    autores: ['Onur Mutlu'],
    anio: 2022,
    anioOriginal: 2022,
    url: 'https://safari.ethz.ch/digitaltechnik/spring2022/lib/exe/fetch.php?media=onur-digitaldesign_comparch-2022-lecture23-memory-hierarchy-and-caches-afterlecture.pdf',
  },
];

export const libroDeFormulas: Libro = {
  biblioteca: {
    ...libroDePrueba.biblioteca,
    recursos: new Map([
      ...libroDePrueba.biblioteca.recursos,
      ...citadas.map((una) => [una.id, una] as const),
    ]),
  },
  contenido: {
    ...libroDePrueba.contenido,
    ecuaciones: new Map(ecuacionesDePrueba.map((una) => [una.id, una])),
  },
};
