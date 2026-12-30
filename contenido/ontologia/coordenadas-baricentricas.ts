import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'coordenadas-baricentricas',
  nombre: 'coordenadas baricéntricas',
  ingles: 'barycentric coordinates',
  variantes: ['barycentric coordinates', 'pesos baricéntricos'],
  necesidad:
    'Cada esquina de un triángulo tiene un color, y hay que saber de qué color es un punto de dentro.',
  definicion:
    'Tres pesos que suman 1 y dicen cuánto cuenta cada vértice en un punto. Cada uno es el área del triángulo que forma el punto con el lado de enfrente, partida por la del triángulo entero.',
  frontera:
    'Las que salen en la pantalla no son las del mundo. Con perspectiva hay que dividir cada peso entre la `w` de su vértice antes de mezclar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'textura-con-perspectiva',
      vinculo: 'se-distingue-de',
      explicacion:
        'Allí se corrige la mezcla entre los dos extremos de una línea. Con tres pesos la cuenta es la misma.',
    },
  ],
  citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 6, pp. 49 y 50' }],
});
