import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'llamada-de-dibujo',
  nombre: 'llamada de dibujo',
  ingles: 'draw call',
  variantes: ['llamadas de dibujo', 'draw call', 'draw calls'],
  necesidad:
    'La tarjeta gráfica no sabe qué hay en la escena. Alguien tiene que decirle qué malla toca ahora y con qué datos.',
  definicion:
    'Orden que da la CPU para que la GPU dibuje un grupo de triángulos con unos búferes, un sombreador y unos valores ya elegidos.',
  frontera:
    'Cuesta casi lo mismo mande seis triángulos o quinientos. Muchas órdenes pequeñas gastan la CPU antes que la GPU.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dibujo-por-instancias',
      vinculo: 'se-distingue-de',
      explicacion: 'Una llamada corriente dibuja una copia, y con instancias la misma orden dibuja muchas.',
    },
  ],
  citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 31, pp. 254 y 255' }],
});
