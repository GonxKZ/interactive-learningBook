import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maquina-abstracta',
  nombre: 'máquina abstracta',
  ingles: 'abstract machine',
  variantes: ['máquinas abstractas', 'abstract machine'],
  necesidad:
    'Para decir qué hace un programa sin hablar de ningún ordenador concreto hace falta un ordenador inventado.',
  definicion:
    'Una máquina que solo existe en el papel y con la que se explica qué hace cada parte de un programa. Tiene la memoria y los pasos que hagan falta para explicarlo, y ninguna optimización.',
  frontera:
    'No hay que construirla. Un compilador puede saltarse sus pasos si por fuera se ve lo mismo. Una máquina virtual, en cambio, es un programa que se ejecuta.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'La norma define con ella qué hace un programa.',
    },
    cpp: {
      como: 'Lo mismo que en C, con más cosas dentro.',
    },
    java: {
      como: 'La especificación de la JVM la llama máquina abstracta de cálculo, y no dice cómo se construye.',
    },
    python: {
      como: 'No tiene ninguna escrita. La referencia del lenguaje lo cuenta con palabras.',
    },
    rust: {
      como: 'Se está escribiendo. Miri se acerca a lo que será.',
    },
    cuda: {
      como: 'La de C++, con miles de hilos y varias memorias.',
    },
  },
  vecinos: [
    {
      termino: 'comportamiento-observable',
      vinculo: 'presupone',
      explicacion: 'Es lo único que tiene que coincidir entre ella y el ordenador de verdad.',
    },
    {
      termino: 'maquina-virtual-de-proceso',
      vinculo: 'se-distingue-de',
      explicacion: 'Una se usa para explicar y la otra para ejecutar.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§5.1.2.4, p. 14',
    },
    {
      recurso: '09-2026-jvms27',
      lugar: '§1.2, p. 2',
    },
  ],
});
