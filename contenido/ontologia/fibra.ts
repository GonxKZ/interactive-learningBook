import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fibra',
  nombre: 'fibra',
  ingles: 'fiber',
  variantes: ['fiber', 'fibras', 'corutina con pila'],
  necesidad:
    'Un trabajo que tiene que esperar a otro bloquea a su hilo, y con él un procesador. Partirlo en dos a mano obliga a reescribir el código. Hace falta poder dejarlo a medias, con sus variables y sus llamadas, y que el hilo se vaya a hacer otra cosa.',
  definicion:
    'Una pila propia y un sitio donde guardar los registros, sin hilo propio. La ejecuta el hilo que se sube a ella, y deja de ejecutarse cuando su código lo dice.',
  frontera:
    'Quitarle el hilo es lo que la separa de un hilo del sistema, y tener una pila entera es lo que la separa de una corutina de C++. Puede pararse desde el fondo de muchas llamadas. A cambio, si no cede el turno, nadie se lo quita.',
  falsosAmigos: [
    {
      palabra: 'fiber',
      idioma: 'en',
      aclaracion:
        'En React, un *fiber* es un nodo de su lista de trabajo pendiente. Comparte la idea de poder dejarlo a medias, pero no tiene pila.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No están en el lenguaje. En Unix se hacen con `makecontext` y `swapcontext`, y en Windows, con `CreateFiber` y `SwitchToFiber`.',
      codigo: 'swapcontext(&la_mia, &la_otra);',
    },
    cpp: {
      como: 'La biblioteca estándar no las tiene. Las de Boost son las más usadas, y muchos motores de videojuegos se hacen las suyas.',
    },
    java: {
      como: 'Un hilo virtual está hecho de una continuación con su pila, que la máquina virtual monta y desmonta de unos pocos hilos del sistema.',
      codigo: 'Thread.startVirtualThread(() -> atiende(cliente));',
    },
    python: {
      como: 'Las da la biblioteca greenlet. Las corutinas del lenguaje no guardan una pila.',
    },
    rust: {
      como: 'No están en la biblioteca estándar. `async` toma el otro camino y guarda solo lo que va a hacer falta.',
    },
    cuda: {
      noExiste:
        'Los registros de cada grupo de hilos viven siempre en la tarjeta, así que no hay que guardarlos para pasar a otro grupo.',
    },
  },
  vecinos: [
    {
      termino: 'hilo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Al hilo lo pone y lo quita el sistema operativo. A la fibra la cambia su propio código, y el sistema no sabe que existe.',
    },
    {
      termino: 'pila',
      vinculo: 'presupone',
      explicacion: 'Lo que hay a medias en un trabajo está en la pila, y por eso cada fibra lleva la suya.',
    },
    {
      termino: 'cambio-de-contexto',
      vinculo: 'presupone',
      explicacion:
        'Cambiar de fibra es guardar unos registros y cargar otros, sin entrar en el núcleo del sistema.',
    },
  ],
  citas: [
    {
      recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers',
      lugar: 'diapositivas 6 y 7',
    },
  ],
});
