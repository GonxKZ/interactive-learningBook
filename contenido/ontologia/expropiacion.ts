import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expropiacion',
  nombre: 'expropiación',
  ingles: 'preemption',
  variantes: ['preemption', 'expropiar', 'expropiarlo', 'expropia', 'expropiativo', 'desalojo'],
  necesidad:
    'Un hilo que no espera nada podría quedarse el procesador para siempre. Y cuando llega un trabajo urgente, lo que hay corriendo puede tardar mucho en soltarlo.',
  definicion:
    'Quitarle el procesador a un hilo que podría seguir, para dárselo a otro. El hilo no lo pide ni se entera, y continúa más tarde en la instrucción en la que iba.',
  frontera:
    'Un hilo que se duerme esperando un dato suelta el procesador él mismo, y eso no es una expropiación. Tampoco lo es que salte una interrupción, si al acabar sigue el mismo hilo.',
  falsosAmigos: [
    {
      palabra: 'expropiar',
      idioma: 'es',
      aclaracion:
        'En derecho se pierde la propiedad y se cobra por ella. Aquí el procesador nunca fue del hilo, y le volverá a tocar.',
    },
    {
      palabra: 'apropiativo',
      idioma: 'es',
      aclaracion:
        'Algunos libros traducen así *preemptive*. Es la misma idea vista desde el que se lo queda.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Puede ocurrir entre dos instrucciones cualesquiera, también a mitad de un `x++`. El lenguaje no da ninguna manera de impedirlo.',
      codigo:
        'struct rusage r;\ngetrusage(RUSAGE_SELF, &r);\n// r.ru_nivcsw: las veces que me lo han quitado',
    },
    cpp: {
      como: 'Como en C para los hilos. A una corrutina no la expropia nadie, porque solo se para en sus `co_await`.',
    },
    java: {
      como: 'A los hilos de plataforma los expropia el sistema. Un hilo virtual que solo calcula no suelta el suyo hasta que se bloquea.',
    },
    python: {
      como: 'El intérprete pide el cerrojo de vuelta cada 5 milisegundos. En `asyncio` no hay, y una función lenta para a todas las demás.',
    },
    rust: {
      como: 'Los hilos, como en C. Una tarea de `async` solo cede en los `await`, y un bucle largo sin ninguno acapara su hilo.',
    },
    cuda: {
      como: 'Una función lanzada a la GPU suele correr hasta el final. Las GPU actuales pueden guardar su estado para dejar paso a otra, y cuesta mucho más que en una CPU.',
    },
  },
  vecinos: [
    {
      termino: 'planificador',
      vinculo: 'se-distingue-de',
      explicacion: 'El planificador decide que hay que quitárselo a alguien. La expropiación es quitárselo.',
    },
    {
      termino: 'modo-privilegiado',
      vinculo: 'presupone',
      explicacion:
        'Hace falta un reloj que el programa no pueda apagar, y eso solo lo asegura que la orden de apagarlo sea privilegiada.',
    },
    {
      termino: 'nucleo-del-sistema-operativo',
      vinculo: 'presupone',
      explicacion:
        'Cuando salta el reloj, es el núcleo quien recibe el control y puede dárselo a un hilo distinto.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-07-cpu-sched', lugar: '§7.5' },
    { recurso: '03-especificacion-2025-man-man7_sched', lugar: '«SCHED_FIFO» y «SCHED_RR»' },
  ],
});
