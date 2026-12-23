import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fuga-de-espacio',
  nombre: 'fuga de espacio',
  ingles: 'space leak',
  variantes: ['fugas de espacio', 'space leak', 'space leaks'],
  necesidad:
    'Un programa perezoso da el resultado correcto y ocupa mil veces más memoria de lo que parece necesitar. No se ha perdido nada: todo lo guardado se sigue pudiendo usar.',
  definicion:
    'Memoria ocupada por cálculos pendientes, o por lo que retienen, que se habría liberado si se hubieran hecho antes.',
  frontera:
    'El recolector no puede hacer nada, porque esos cálculos hacen falta para dar el resultado. Se arregla obligando a hacerlos antes.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fuga-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion:
        'Allí se retiene algo que ya no va a usar nadie. Aquí se va a usar, y ocuparía mucho menos ya calculado.',
    },
    { termino: 'thunk', vinculo: 'presupone', explicacion: 'Es lo que se acumula.' },
  ],
  citas: [
    {
      recurso: '09-1987-peyton-jones-implementation-of-functional-programming-languages',
      lugar: 'pp. 400 y 401',
    },
  ],
});
