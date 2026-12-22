import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cambio-de-contexto',
  nombre: 'cambio de contexto',
  ingles: 'context switch',
  variantes: ['context switch', 'cambios de contexto', 'conmutación de contexto'],
  necesidad:
    'Hay más hilos que procesadores, y cada procesador tiene un solo juego de registros. Para que avance otro hay que quitar los valores de uno y poner los del otro, sin que ninguno de los dos lo note.',
  definicion:
    'Guardar en la memoria los registros del [[hilo|hilo]] que deja el procesador y cargar los del que entra. Entre ellos van el puntero de pila y la dirección por la que hay que seguir, y con eso basta para que continúe donde estaba.',
  frontera:
    'Entrar en el núcleo no es un cambio de contexto. En una llamada al sistema se guardan también registros, pero al salir sigue el mismo hilo. Y si el que entra es de otro proceso hay que cambiar además las tablas de páginas, que es la parte que hace salir de la TLB lo que había.',
  falsosAmigos: [
    {
      palabra: 'cambio de modo',
      idioma: 'es',
      aclaracion:
        'Es pasar del modo usuario al privilegiado o al revés. Ocurre en cada llamada al sistema y en cada interrupción, y casi nunca acaba en un cambio de hilo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un programa no lo pide directamente. Ocurre al bloquearse, al acabarse el turno o al llamar a `sched_yield`. `getrusage` dice cuántos ha habido de cada clase.',
      codigo:
        'struct rusage r;\ngetrusage(RUSAGE_SELF, &r);\n// r.ru_nvcsw: porque quiso; r.ru_nivcsw: porque lo echaron',
    },
    cpp: {
      como: 'Los hilos son los del sistema, así que ocurre lo mismo. Una corrutina de C++20 cambia de una tarea a otra sin pasar por el núcleo, y guarda solo las variables que siguen vivas.',
    },
    java: {
      como: 'En un hilo virtual lo hace la máquina virtual, que copia los marcos de su pila al montón y libera el hilo del sistema para otro.',
    },
    python: {
      como: 'El intérprete suelta su cerrojo cada 5 milisegundos, si otro hilo lo pide, y eso acaba en un cambio de los del sistema.',
      codigo: 'sys.getswitchinterval()  # 0.005',
    },
    rust: {
      como: 'Como en C. En el código `async` se cambia de tarea en cada `await` que tiene que esperar, sin núcleo y sin pila propia.',
    },
    cuda: {
      como: 'Un núcleo de la GPU guarda a la vez los registros de muchos grupos de hilos, y pasa de uno a otro sin copiar nada.',
    },
  },
  vecinos: [
    {
      termino: 'hilo',
      vinculo: 'presupone',
      explicacion: 'Es lo que se cambia. El contexto es el estado de uno cuando no está en marcha.',
    },
    {
      termino: 'interrupcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La del reloj suele ser la que lo provoca, pero la mayoría de las interrupciones acaban y devuelven el procesador al mismo hilo.',
    },
    {
      termino: 'llamada-al-sistema',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una llamada entra en el núcleo y vuelve al mismo hilo. Hay cambio de contexto cuando el que vuelve es otro.',
    },
  ],
  citas: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§8.1 a §8.3, págs. 75 a 77' },
    { recurso: '03-libro-2023-ostep-26-threads-intro', lugar: 'pág. 1' },
  ],
});
