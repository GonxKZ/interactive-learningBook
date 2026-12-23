import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-de-van-emde-boas',
  nombre: 'árbol de van Emde Boas',
  ingles: 'van Emde Boas tree',
  variantes: ['árboles de van Emde Boas', 'van Emde Boas tree'],
  necesidad:
    'Entre un conjunto de números enteros se quiere encontrar el que va detrás de otro. Comparando no se puede en menos pasos que el logaritmo de cuántos hay.',
  definicion:
    'Conjunto de enteros en el que cada número se parte en dos mitades de bits. La primera dice en qué grupo está y la segunda, cuál es dentro. Cada grupo es otro árbol igual con la mitad de bits, y otro más, el resumen, dice qué grupos tienen algo.',
  frontera:
    'Los pasos dependen de los bits de los números y no de cuántos haya. Solo sirve para enteros, o para lo que se pueda tratar como uno. Si cada grupo es una casilla de un array, ocupa tanto como números posibles haya.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'disposicion-de-van-emde-boas',
      vinculo: 'se-distingue-de',
      explicacion: 'La disposición es un orden para guardar un árbol cualquiera.',
    },
  ],
  citas: [{ recurso: 'mit-6046j-2015-lec04', lugar: 'p. 1' }],
});
