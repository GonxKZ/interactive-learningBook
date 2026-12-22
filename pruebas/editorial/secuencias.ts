/**
 * Las secuencias de la muestra: la modelo, con sus fuentes de verdad, y una que solo sirve para estirar el dibujo.
 * La segunda dice que es de prueba y no afirma nada.
 */
import type { Libro } from '#aplicacion/libro/libro.ts';
import fallo from '#contenido/secuencias/sec-fallo-de-pagina.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';
import { libroDePrueba } from './libro.ts';
import { OBRAS } from './obras.ts';

const explicacion =
  'Una explicación de prueba de las largas, con código como `epoll_wait` y dos frases, para ver que el pie guarda el sitio que hace falta. No dice nada del mundo.';
const quienes = ['uno', 'dos', 'tres', 'cuatro', 'cinco'] as const;
const larga: Secuencia = {
  id: 'sec-prueba-larga',
  titulo: 'Una secuencia de prueba con cinco participantes y dos páginas',
  unidadDeTiempo: 'tics',
  participantes: [
    { id: 'uno', nombre: 'La instrucción', queEs: 'De prueba.' },
    { id: 'dos', nombre: 'La palabra `0x20000100`', queEs: 'De prueba.' },
    { id: 'tres', nombre: 'Enlazador dinámico', queEs: 'De prueba.' },
    { id: 'cuatro', nombre: '`main`', queEs: 'De prueba.' },
    { id: 'cinco', nombre: 'Las cachés y la RAM', queEs: 'De prueba.' },
  ],
  intercambios: Array.from({ length: 11 }, (_, lugar) => {
    const [de, a] = [quienes[(lugar * 3) % 5] ?? 'uno', quienes[(lugar * 3 + 2 + (lugar % 3)) % 5] ?? 'dos'];
    return {
      id: `m${lugar}`,
      de,
      a,
      sale: lugar * 2,
      llega: lugar === 4 ? null : lugar === 7 ? lugar * 2 : lugar * 2 + (lugar % 4 === 1 ? 3 : 1),
      texto: lugar % 2 === 0 ? 'un mensaje corto' : 'un mensaje largo, de treinta y tantas',
      explicacion,
    };
  }),
  actividades: [
    {
      id: 'a0',
      de: 'cinco',
      desde: 3,
      hasta: 6,
      texto: 'hace algo con un nombre bastante más largo',
      explicacion,
      espera: false,
    },
    { id: 'a1', de: 'uno', desde: 1, hasta: 19, texto: 'espera', explicacion, espera: true },
    { id: 'a2', de: 'tres', desde: 9, hasta: 12, texto: 'calcula', explicacion, espera: false },
  ],
  citas: [{ recurso: '03-libro-2023-ostep-21-vm-beyondphys', lugar: 'lugar de prueba' }],
};

export const secuenciasDePrueba: readonly Secuencia[] = [fallo, larga];

/** Las dos obras que cita el modelo, con los datos del catálogo maestro. */
const [plantilla] = OBRAS;
if (plantilla === undefined) throw new Error('No hay obras de prueba.');
const citadas: readonly Recurso[] = [
  {
    ...plantilla,
    id: '03-libro-2023-ostep-21-vm-beyondphys',
    titulo: 'Operating Systems: Three Easy Pieces — Ch. 21: Beyond Physical Memory: Mechanisms',
    autores: ['Remzi H. Arpaci-Dusseau', 'Andrea C. Arpaci-Dusseau'],
    anio: 2023,
    anioOriginal: 2023,
    url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys.pdf',
  },
  {
    ...plantilla,
    id: 'intel-2026-sdm-vol3a',
    titulo:
      "Intel® 64 and IA-32 Architectures Software Developer's Manual, Volume 3A: System Programming Guide, Part 1 (Rev. 093, Sept. 2026)",
    autores: ['Intel Corporation'],
    anio: 2026,
    anioOriginal: 2026,
    url: 'https://cdrdv2.intel.com/v1/dl/getContent/671190',
  },
];

export const libroDeSecuencias: Libro = {
  biblioteca: {
    ...libroDePrueba.biblioteca,
    recursos: new Map([
      ...libroDePrueba.biblioteca.recursos,
      ...citadas.map((una) => [una.id, una] as const),
    ]),
  },
  contenido: {
    ...libroDePrueba.contenido,
    secuencias: new Map(secuenciasDePrueba.map((una) => [una.id, una])),
  },
};
