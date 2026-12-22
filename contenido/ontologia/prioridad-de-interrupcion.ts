import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prioridad-de-interrupcion',
  nombre: 'prioridad de interrupción',
  ingles: 'interrupt priority',
  variantes: ['prioridad', 'prioridades'],
  necesidad:
    'Parar un motor corre más prisa que apuntar una letra. Si las dos cosas pasan a la vez, o la primera llega cuando se está atendiendo la segunda, el procesador tiene que saber cuál va antes.',
  definicion:
    'Número que se le da a cada [[interrupcion|interrupción]] para decidir cuál se atiende primero y cuál puede dejar a medias el manejador de otra.',
  frontera:
    'No hace que un manejador corra más deprisa. Y no todos los controladores cuentan en el mismo sentido. En el NVIC de Arm manda el número más bajo, y en el PLIC de RISC-V, el más alto.',
  falsosAmigos: [
    {
      palabra: 'prioridad',
      idioma: 'es',
      aclaracion:
        'La de una tarea en un sistema operativo la usa el planificador, que es un programa. Cualquier interrupción abierta detiene a cualquier tarea, por mucha prioridad que tenga la tarea.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'controlador-de-interrupciones',
      vinculo: 'parte-de',
      explicacion: 'Está en unos registros suyos, uno por cada interrupción.',
    },
    {
      termino: 'latencia-de-interrupcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La prioridad dice quién va antes. Lo que se tarda en entrar depende también de lo que hagan los demás.',
    },
  ],
  citas: [
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.3.5 y §2.3.6, p. 2-24 y 2-25' },
    { recurso: 'riscv-2023-plic-spec', lugar: 'cap. 4, p. 11' },
  ],
});
