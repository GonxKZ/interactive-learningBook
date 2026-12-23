import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aosoa',
  nombre: 'AoSoA',
  ingles: 'array of structures of arrays',
  variantes: ['array de bloques', 'array of structures of arrays', 'SoA híbrido', 'hybrid SoA'],
  necesidad:
    'Las instrucciones vectoriales quieren muchas `x` seguidas, y quien coge un objeto suelto quiere sus campos cerca.',
  definicion:
    'Array de bloques. Cada bloque tiene unos pocos objetos, tantos como caben en un registro vectorial, y dentro guarda un campo detrás de otro.',
  frontera:
    'Trae al recorrer lo mismo que [[soa|SoA]], y los campos de un objeto quedan en líneas vecinas. A cambio, para llegar a un objeto hay que calcular su bloque y su sitio dentro, y el último bloque puede quedar a medias.',
  falsosAmigos: [
    {
      palabra: 'bloque',
      idioma: 'es',
      aclaracion:
        'Aquí es un grupo de objetos del mismo tamaño siempre. No es un bloque de los que da `malloc`.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'soa',
      vinculo: 'presupone',
      explicacion: 'Cada bloque es por dentro un SoA pequeño.',
    },
    {
      termino: 'aos',
      vinculo: 'presupone',
      explicacion: 'Los bloques, entre ellos, son un array de `struct`.',
    },
  ],
  citas: [{ recurso: 'intel-2026-optimization-manual-vol1', lugar: 'ejemplo 5-22, p. 5-24' }],
});
