import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'principio-de-sustitucion',
  nombre: 'principio de sustitución',
  ingles: 'substitution principle',
  variantes: [
    'principio de sustitución de Liskov',
    'regla de Liskov y Wing',
    'Liskov substitution principle',
  ],
  necesidad:
    'Una función está escrita para una bolsa y le llega una pila. El compilador lo acepta porque los métodos tienen los mismos nombres y los mismos tipos. Falta saber si la función seguirá haciendo lo que debe.',
  definicion:
    'Condición para llamar a un tipo subtipo de otro. Todo lo que se pueda demostrar de los objetos del segundo tiene que ser verdad también en los del primero.',
  frontera:
    'Habla de lo que hacen los objetos y no de cómo están escritos, así que ningún compilador lo comprueba entero. Depende además de qué se haya prometido. Una cola es subtipo de una bolsa que devuelve cualquiera, y no lo es de una pila.',
  falsosAmigos: [
    {
      palabra: 'principio de sustitución de importaciones',
      idioma: 'es',
      aclaracion: 'En economía, fabricar en un país lo que antes se compraba fuera.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'tipo', vinculo: 'presupone', explicacion: 'Compara dos tipos.' },
    {
      termino: 'invariante',
      vinculo: 'presupone',
      explicacion: 'Los del tipo de arriba tienen que seguir valiendo en el de abajo.',
    },
  ],
  citas: [{ recurso: '05-1994-liskov-wing-behavioral-notion-of-subtyping', lugar: 'pp. 1811 y 1812' }],
});
