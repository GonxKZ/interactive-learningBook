import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mapa-de-validez',
  nombre: 'mapa de validez',
  ingles: 'validity bitmap',
  variantes: ['mapas de validez', 'null bitmap'],
  necesidad:
    'En una columna de números de 4 bytes no hay ningún valor libre que pueda querer decir «no hay nada».',
  definicion:
    'Un bit por cada valor de una columna de Arrow. Si es 1, el valor está. Si es 0, falta, y lo que haya en su sitio no quiere decir nada.',
  frontera:
    'Un 0 en el mapa no es lo mismo que un valor que vale cero. Si no falta ninguno, el mapa se puede quitar entero.',
  falsosAmigos: [
    {
      palabra: 'null',
      idioma: 'en',
      aclaracion: 'Aquí es un dato que falta, como el NULL de SQL, y no un puntero nulo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'formato-columnar', vinculo: 'parte-de', explicacion: 'Es el primer búfer de cada columna.' },
  ],
  citas: [{ recurso: '16_esp_2026_apache_arrow_columnar_memory_ipc_format', lugar: '«Validity bitmaps»' }],
});
