import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'caliente-y-frio',
  nombre: 'caliente y frío',
  ingles: 'hot/cold splitting',
  variantes: [
    'campos calientes',
    'campos fríos',
    'partir en caliente y frío',
    'hot/cold structure splitting',
    'structure splitting',
  ],
  necesidad:
    'De los veinte campos de un objeto, el bucle que más tarda usa cuatro. Los otros dieciséis ocupan sitio en cada [[linea-de-cache|línea]] que trae.',
  definicion:
    'Separar los campos que se usan en cada pasada, los calientes, de los que casi nunca se usan, los fríos, y guardarlos en sitios distintos.',
  frontera:
    'Lo que está caliente depende del bucle. Un campo que es frío al mover puede ser caliente al pintar. Y si la parte caliente sigue sin caber en una línea, separar ayuda poco.',
  falsosAmigos: [
    {
      palabra: 'código caliente',
      idioma: 'es',
      aclaracion:
        'Es el que se ejecuta muchas veces. Aquí se habla de datos, aunque unos y otros suelen ir juntos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'aos',
      vinculo: 'presupone',
      explicacion: 'Parte de una `struct` entera y le quita lo que no hace falta.',
    },
    {
      termino: 'soa',
      vinculo: 'alternativa-a',
      explicacion: 'Lleva la separación hasta el final, con cada campo por su lado.',
    },
  ],
  citas: [{ recurso: 'chilimbi-2000-cache-conscious', lugar: 'pp. 5 a 7' }],
});
