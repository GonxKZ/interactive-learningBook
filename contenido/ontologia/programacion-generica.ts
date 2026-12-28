import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programacion-generica',
  nombre: 'programación genérica',
  ingles: 'generic programming',
  variantes: [],
  necesidad:
    'Con ocho estructuras de datos y veinte algoritmos salen ciento sesenta funciones que escribir. Casi todas se parecen, porque un algoritmo usa muy poco de la estructura que recorre.',
  definicion:
    'Una manera de escribir algoritmos que parte de uno concreto y rápido, busca qué necesita de verdad de sus datos y lo vuelve a escribir pidiendo solo eso.',
  frontera:
    'Se puede hacer sin plantillas, y usar plantillas no basta para hacerla. Lo que la distingue es que los requisitos estén pensados y que el algoritmo general no salga más lento que el particular.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'generico',
      vinculo: 'presupone',
      explicacion: 'Hace falta que el lenguaje deje escribir funciones con tipos sin decidir.',
    },
  ],
  citas: [
    { recurso: '08-paper-1988-musser-stepanov-generic-programming', lugar: '§1, págs. 1 y 2' },
    { recurso: '08-paper-1995-stepanov-lee-stl', lugar: '§1' },
  ],
});
