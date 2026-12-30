import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'intensidad-aritmetica',
  nombre: 'intensidad aritmética',
  ingles: 'arithmetic intensity',
  variantes: ['intensidades aritméticas', 'intensidad operacional', 'operational intensity'],
  necesidad:
    'Dos bucles que recorren los mismos datos pueden tener límites distintos. Uno espera a la memoria y otro no, según cuánto haga con cada número que llega.',
  definicion:
    'Cuántas operaciones hace un programa por cada byte que mueve entre la memoria y la última caché.',
  frontera:
    'Cuenta los bytes que se mueven, y no los que aparecen en el código. Un dato que ya está en la caché no cuenta, y una escritura puede traer además la línea que va a pisar.',
  falsosAmigos: [
    {
      palabra: 'arithmetic intensity',
      idioma: 'en',
      aclaracion:
        'En algunos textos son los bytes que pide el procesador a la caché. Los autores del modelo de tejado prefirieron *operational intensity* para no confundir una cosa con otra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'modelo-roofline',
      vinculo: 'parte-de',
      explicacion: 'Es el eje horizontal del dibujo.',
    },
    {
      termino: 'ancho-de-banda',
      vinculo: 'se-distingue-de',
      explicacion: 'El ancho de banda es de la máquina, y la intensidad, del programa.',
    },
  ],
  citas: [{ recurso: 'williams-waterman-patterson-2008-roofline', lugar: '§3, p. 3 del PDF' }],
});
