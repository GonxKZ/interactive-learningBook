import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'optica',
  nombre: 'óptica',
  ingles: 'optic',
  variantes: ['ópticas', 'optic', 'optics', 'iso', 'prisma', 'prism'],
  necesidad:
    'Un mismo dato está escrito de dos maneras, y hay que ir de una a otra en los dos sentidos. Si las dos funciones están en sitios distintos, cualquier día se cambia una y la otra no.',
  definicion:
    'Pareja de funciones, una para cada sentido, que se guardan juntas y se componen con otras parejas. En una *iso* ninguna de las dos falla. En un *prisma* se puede escribir siempre y leer solo a veces.',
  frontera:
    'La pareja tiene que cumplir que escribir y volver a leer dé lo mismo. Ningún tipo lo comprueba, y hay que probarlo.',
  falsosAmigos: [
    {
      palabra: 'óptica',
      idioma: 'es',
      aclaracion: 'La parte de la física que estudia la luz. De ahí vienen los nombres, y nada más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-de-orden-superior',
      vinculo: 'se-implementa-con',
      explicacion: 'Dos ópticas se componen componiendo sus funciones.',
    },
  ],
  citas: [{ recurso: '10-2026-rust-design-patterns-print', lugar: '«Functional Language Optics»' }],
});
