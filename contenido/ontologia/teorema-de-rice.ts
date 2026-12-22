import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'teorema-de-rice',
  nombre: 'teorema de Rice',
  ingles: "Rice's theorem",
  variantes: ["Rice's theorem"],
  necesidad:
    'Después de demostrar que no se puede decidir si un programa se para, ni si escribe algo, uno sospecha que con cualquier otra pregunta pasará lo mismo. Conviene demostrarlo una sola vez para todas.',
  definicion:
    'Ninguna pregunta sobre lo que calcula un programa es [[decidible]], salvo las que tienen la misma respuesta para todos los programas.',
  frontera:
    'Habla del resultado que da el programa con cada entrada. No dice nada de su texto, como cuántas líneas tiene, ni de lo que pasa en los primeros mil pasos, que se puede mirar. Tampoco impide demostrar una propiedad de un programa concreto.',
  falsosAmigos: [
    {
      palabra: 'trivial',
      idioma: 'es',
      aclaracion:
        'En el enunciado original se habla de propiedades «no triviales». Trivial es una palabra técnica, la propiedad que cumplen todos los programas o ninguno, y no quiere decir «fácil».',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reduccion',
      vinculo: 'presupone',
      explicacion: 'Se demuestra con una sola reducción desde el problema de la parada.',
    },
  ],
  citas: [{ recurso: 'erickson-2018-undecidable', lugar: '§7.11, pp. 11 y 12' }],
});
