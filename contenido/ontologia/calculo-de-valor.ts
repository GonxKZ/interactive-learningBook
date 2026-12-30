import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'calculo-de-valor',
  nombre: 'cálculo de valor',
  ingles: 'value computation',
  variantes: ['cálculos de valor'],
  necesidad:
    'En `i++` pasan dos cosas, y una regla que solo diga «`i++` va antes» no aclara cuál de las dos.',
  definicion:
    'La parte de evaluar una expresión que averigua cuánto vale, o de qué objeto habla. Los operandos la terminan antes de que empiece la del operador que los usa.',
  frontera:
    'Que el valor esté calculado no quiere decir que el [[efecto-secundario|efecto]] haya ocurrido. `i++` puede haber dado ya su resultado y no haber sumado todavía.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'efecto-secundario',
      vinculo: 'se-distingue-de',
      explicacion: 'El efecto cambia algo. El cálculo de valor solo lo averigua.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.9.1, párrs. 7 y 10' }],
});
