import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'state',
  nombre: 'State',
  ingles: 'State',
  variantes: ['patrón State', 'patrón estado'],
  necesidad:
    'Cuando lo que hace cada orden depende de lo que ha pasado antes, el mismo `if` se repite en todas las funciones, y con él los datos que solo valen a ratos.',
  definicion:
    'Patrón que convierte cada estado de una máquina en un objeto con sus datos y con lo que hace ante cada suceso. La máquina guarda cuál le toca y le pasa los sucesos, y es el propio estado quien dice cuál viene después.',
  frontera:
    'La máquina de estados es la idea y State es una manera de escribirla. Con pocos estados y sin datos propios, un `enum` y un `switch` dicen lo mismo en menos sitio.',
  falsosAmigos: [
    {
      palabra: 'state',
      idioma: 'en',
      aclaracion:
        'Suelto, *state* es cualquier cosa que un programa recuerda. Aquí es un objeto que representa una situación de la máquina.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'Reparte entre varios objetos lo que estaba en un `switch`.',
    },
    {
      termino: 'maquina-de-estados',
      vinculo: 'presupone',
      explicacion:
        'Antes de escribir los objetos hay que saber qué estados hay y cómo se pasa de uno a otro.',
    },
    {
      termino: 'strategy',
      vinculo: 'se-distingue-de',
      explicacion:
        'En la memoria son iguales, un puntero a un objeto con funciones virtuales. En Strategy lo elige alguien de fuera y puede no cambiar nunca. En State lo cambian los propios estados.',
    },
  ],
  citas: [{ recurso: '15_lib_2014_nystrom_gpp_state', lugar: '«The State Pattern» y «Static states»' }],
});
