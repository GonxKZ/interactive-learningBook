import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hilo-virtual',
  nombre: 'hilo virtual',
  ingles: 'virtual thread',
  variantes: ['hilos virtuales', 'virtual thread', 'virtual threads'],
  necesidad:
    'Un programa atiende cada petición en su propio hilo, que es lo más fácil de escribir y de depurar. Con cien mil peticiones a la espera, los hilos del sistema no dan para tantas.',
  definicion:
    'Hilo de Java que solo ocupa un hilo del sistema mientras ejecuta. Cuando espera, su pila se queda en el montón y el hilo del sistema pasa a otro.',
  frontera:
    'No ejecuta más deprisa que uno corriente ni añade procesadores. Sirve cuando hay muchos a la vez y casi todos esperan. Y si espera mientras está anclado, retiene el hilo del sistema como cualquiera.',
  falsosAmigos: [
    {
      palabra: 'virtual',
      idioma: 'es',
      aclaracion:
        'Está puesto por parecido con la memoria virtual, que da muchas direcciones sobre poca memoria. No tiene que ver con las funciones virtuales ni con una máquina virtual, aunque quien los hace sea una.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'hilo', vinculo: 'es-un', explicacion: 'Para el programa se comporta como cualquier otro.' },
    {
      termino: 'corutina-con-pila',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una, con un planificador que decide cuándo sigue.',
    },
    {
      termino: 'asincronia',
      vinculo: 'alternativa-a',
      explicacion: 'Evita separar en el texto lo que se pide de lo que se recibe.',
    },
  ],
  citas: [
    { recurso: '09-2023-jep-444-virtual-threads', lugar: '«Description» y «Executing virtual threads»' },
    { recurso: '09-2020-pressler-state-of-loom-part1', lugar: '«Right-Sizing Threads»' },
  ],
});
