import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'carga-en-segundo-plano',
  nombre: 'carga en segundo plano',
  ingles: 'streaming',
  variantes: ['cargar en segundo plano', 'cargas en segundo plano', 'streaming'],
  necesidad: 'Un mundo grande no cabe en la memoria, y parar el juego para leer el disco se nota.',
  definicion:
    'Leer del disco lo que va a hacer falta mientras el juego sigue, dentro de una cantidad fija de memoria y echando lo que menos se nota.',
  frontera:
    'No evita que algo llegue tarde. Siempre tiene que haber una versión basta que enseñar mientras tanto.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'nivel-de-detalle',
      vinculo: 'presupone',
      explicacion: 'Lo que se enseña hasta que llega lo bueno es el nivel más basto.',
    },
  ],
  citas: [{ recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 122–127' }],
});
