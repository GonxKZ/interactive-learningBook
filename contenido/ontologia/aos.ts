import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aos',
  nombre: 'AoS',
  ingles: 'array of structures',
  variantes: ['array de structs', 'array de estructuras', 'array of structs'],
  necesidad:
    'Un programa tiene muchos objetos iguales y cada uno tiene varios campos. Hay que decidir qué va al lado de qué en la memoria.',
  definicion:
    'Manera de guardar muchos objetos en la que cada elemento del array es una `struct` con todos los campos de uno.',
  frontera:
    'Es la buena cuando se cogen objetos sueltos y se usa casi todo lo que tienen. Un bucle que solo mira un campo trae también los demás, porque viajan en la misma [[linea-de-cache|línea]].',
  falsosAmigos: [
    {
      palabra: 'estructura de datos',
      idioma: 'es',
      aclaracion:
        'Es una manera de organizar muchos valores, como una lista o un árbol. Aquí la estructura es una `struct`, unos cuantos campos seguidos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'soa',
      vinculo: 'alternativa-a',
      explicacion: 'Los mismos datos, con un array por campo.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Lo que se gana o se pierde se cuenta en líneas traídas.',
    },
  ],
  citas: [{ recurso: 'slotin-2022-alg-02_aos_soa', lugar: 'Experiment' }],
});
