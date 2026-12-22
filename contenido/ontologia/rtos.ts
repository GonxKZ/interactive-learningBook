import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rtos',
  nombre: 'sistema operativo de tiempo real',
  ingles: 'real-time operating system',
  variantes: ['RTOS', 'sistemas operativos de tiempo real'],
  necesidad:
    'Un aparato tiene que hacer varias cosas, unas con prisa y otras largas, y solo tiene un procesador. Si cada función tuviera que saber cuándo le toca a las demás, añadir una obligaría a retocarlas todas.',
  definicion:
    'Programa que reparte el procesador entre tareas según su prioridad y que hace sus propias operaciones (cambiar de tarea, avisar, esperar) en un tiempo que se puede acotar de antemano. Con él, quien diseña puede calcular si cada tarea llegará a su plazo.',
  frontera:
    'Usarlo no garantiza que nada llegue a tiempo. Pone un tope a lo que tarda él y obedece las prioridades que le des, así que con demasiado trabajo o con las prioridades mal puestas los plazos se incumplen igual. Tampoco hace que el programa vaya más deprisa, porque los cambios de tarea cuestan tiempo.',
  falsosAmigos: [
    {
      palabra: 'sistema operativo',
      idioma: 'es',
      aclaracion:
        'El de un ordenador carga programas de un disco, los aísla unos de otros y trae archivos y ventanas. Un RTOS pequeño, como FreeRTOS, es una biblioteca que se enlaza con el programa y viaja en el mismo binario.',
    },
    {
      palabra: 'real-time',
      idioma: 'en',
      aclaracion:
        'En una conversación, *real-time* suele querer decir «al instante». Aquí quiere decir que el momento en que llega la respuesta forma parte de que sea correcta. Un sistema que contesta en un segundo, si el plazo era de dos, es de tiempo real.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es el lenguaje en que están escritos casi todos. El lenguaje no sabe nada de tareas, y el cambio de una a otra necesita unas líneas de ensamblador.',
      codigo: 'xTaskCreate(motor, "motor", 128, NULL, 3, NULL);\nvTaskStartScheduler();',
    },
    cpp: {
      como: 'Se usan los mismos que en C. La biblioteca estándar tiene `std::thread`, pero no ofrece prioridades ni promete cuánto tarda, así que en un microcontrolador se suele llamar al RTOS directamente.',
    },
    java: {
      noExiste:
        'La plataforma estándar no promete cuánto tarda nada, y el recolector de basura puede parar el programa en cualquier momento.',
    },
    python: {
      noExiste:
        'El intérprete decide cuándo cambia de hilo, y el módulo `threading` no deja darles prioridades.',
    },
    rust: {
      como: 'Se puede llamar a un RTOS escrito en C o usar uno escrito en Rust. El lenguaje no trae ninguno, y con `#![no_std]` se renuncia también a `std::thread`.',
    },
    cuda: {
      noExiste:
        'El programa lanza trabajo y la GPU decide en qué orden avanzan sus hilos. No hay forma de pedirle un plazo.',
    },
  },
  vecinos: [
    {
      termino: 'superbucle',
      vinculo: 'alternativa-a',
      explicacion:
        'Los dos reparten un procesador entre varias funciones. En el superbucle cada función corre hasta que vuelve, y con un RTOS se puede quedar a medias.',
    },
    {
      termino: 'tic-del-sistema',
      vinculo: 'presupone',
      explicacion: 'El tic le da el reloj con el que despierta a las tareas y hace turnos entre las iguales.',
    },
    {
      termino: 'interrupcion',
      vinculo: 'presupone',
      explicacion:
        'Sin interrupciones no podría quitarle el procesador a una tarea que no lo cede, y se quedaría en reparto cooperativo.',
    },
  ],
  citas: [
    { recurso: 'barry-2024-mastering-freertos', lugar: '§1.1, p. 19' },
    { recurso: '16_lib_2012_aosa_v2_freertos', lugar: '§3.1' },
  ],
});
