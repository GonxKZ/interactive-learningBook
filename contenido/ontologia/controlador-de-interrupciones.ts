import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'controlador-de-interrupciones',
  nombre: 'controlador de interrupciones',
  ingles: 'interrupt controller',
  variantes: ['NVIC', 'PLIC', 'nested vectored interrupt controller'],
  necesidad:
    'En un chip hay decenas de circuitos que pueden avisar, y a veces lo hacen a la vez. El procesador atiende uno cada vez y necesita que alguien los ponga en fila.',
  definicion:
    'Circuito que recibe los avisos de los periféricos, apunta los que están sin atender, descarta los que el programa no ha permitido y le presenta al procesador el más urgente.',
  frontera:
    'Apunta que una fuente ha avisado, y no cuántas veces. Si avisa dos veces antes de que la atiendan, se atiende una. Tampoco sabe por qué ha avisado, porque eso está en los registros del periférico.',
  falsosAmigos: [
    {
      palabra: 'controlador',
      idioma: 'es',
      aclaracion:
        'El controlador de un dispositivo, el *driver*, es un programa. El de interrupciones es un circuito.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'interrupcion',
      vinculo: 'presupone',
      explicacion: 'Es lo que ordena y deja pasar.',
    },
    {
      termino: 'prioridad-de-interrupcion',
      vinculo: 'presupone',
      explicacion: 'Con ese número decide cuál va primero.',
    },
    {
      termino: 'periferico',
      vinculo: 'se-distingue-de',
      explicacion:
        'Se maneja igual, con registros en direcciones de memoria. En un Cortex-M el NVIC es de Arm y va pegado al núcleo, y los periféricos los pone cada fabricante.',
    },
  ],
  citas: [
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§4.2, p. 4-3 a 4-10' },
    { recurso: 'riscv-2023-plic-spec', lugar: 'cap. 1, p. 5 a 8' },
  ],
});
