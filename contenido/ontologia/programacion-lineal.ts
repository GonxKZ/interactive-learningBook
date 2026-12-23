import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programacion-lineal',
  nombre: 'programación lineal',
  ingles: 'linear programming',
  variantes: ['programa lineal', 'programas lineales', 'linear programming', 'linear program'],
  necesidad:
    'Repartir agua, tiempo o dinero con unos topes son problemas distintos con la misma forma, y se pueden resolver todos con el mismo método.',
  definicion:
    'Buscar los números que hacen mayor o menor una suma, cuando lo que se les pide son también sumas que no pasan de un valor.',
  frontera:
    'Los números pueden salir con decimales. Si tienen que ser enteros, el problema es en general mucho más difícil.',
  falsosAmigos: [
    {
      palabra: 'programación',
      idioma: 'es',
      aclaracion: 'Aquí no es escribir programas. Es planificar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'flujo-maximo',
      vinculo: 'se-distingue-de',
      explicacion: 'Es uno de los problemas que se pueden escribir así, y tiene métodos propios más rápidos.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch07',
      lugar: 'pp. 212 y 220 a 222',
    },
  ],
});
