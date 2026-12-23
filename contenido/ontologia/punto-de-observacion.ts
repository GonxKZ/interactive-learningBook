import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'punto-de-observacion',
  nombre: 'punto de observación',
  ingles: 'watchpoint',
  variantes: ['puntos de observación', 'watchpoint', 'data breakpoint'],
  necesidad:
    'Se sabe qué valor está mal y no se sabe quién lo ha escrito. Parar en una línea no sirve, porque la línea es lo que se busca.',
  definicion:
    'Encargo al depurador de parar el programa cuando cambie el valor de una expresión o de un trozo de memoria.',
  frontera:
    'Avisa de quien escribe, y no de quien tiene la culpa. En x86-64 el procesador vigila cuatro sitios a la vez, de ocho bytes como mucho. Con más, el depurador va instrucción a instrucción y el programa tarda cientos de veces más.',
  falsosAmigos: [
    {
      palabra: 'punto de parada',
      idioma: 'es',
      aclaracion:
        'Ese para en un sitio del código. Este para cuando cambia un dato, esté donde esté el código que lo cambia.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'depurador',
      vinculo: 'presupone',
      explicacion: 'Es una de las órdenes que se le dan.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-gdb-debugging-with-gdb',
      lugar: '§5.1.2, pp. 68 y 69',
    },
    {
      recurso: 'intel-2026-sdm-vol3a',
      lugar: '§11.7.6',
    },
  ],
});
