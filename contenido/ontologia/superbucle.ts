import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'superbucle',
  nombre: 'superbucle',
  ingles: 'superloop',
  variantes: ['super loop', 'bucle principal', 'foreground/background'],
  necesidad:
    'Un aparato tiene que atender a un botón, a un puerto serie y a una pantalla, no termina nunca y no lleva sistema operativo que reparta el trabajo.',
  definicion:
    'Forma de programa empotrado en la que `main` no acaba. Un bucle infinito mira por turno si hay algo que hacer y lo hace, y las interrupciones le dejan apuntado qué ha pasado.',
  frontera:
    'Cada trabajo empieza cuando ha terminado el anterior. Lo que tarda en contestar es, en el peor caso, lo que dura una vuelta entera, y por eso deja de servir cuando un trabajo largo convive con otro impaciente.',
  falsosAmigos: [
    {
      palabra: 'event loop',
      idioma: 'en',
      aclaracion:
        'El bucle de eventos de Node.js o de un navegador también atiende de uno en uno, pero duerme en el sistema operativo hasta que hay algo y es él quien le entrega los avisos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'rtos',
      vinculo: 'alternativa-a',
      explicacion:
        'En un RTOS cada trabajo tiene su propia pila, y uno urgente puede quitarle el procesador a otro que va por la mitad.',
    },
    {
      termino: 'manejador-de-interrupcion',
      vinculo: 'presupone',
      explicacion: 'Recoge lo que no puede esperar a que el bucle dé la vuelta.',
    },
    {
      termino: 'sondeo',
      vinculo: 'se-implementa-con',
      explicacion:
        'El bucle pregunta en cada vuelta, a variables que dejan los manejadores o a los registros.',
    },
  ],
  citas: [
    { recurso: 'barry-2024-mastering-freertos', lugar: '§1.1.4' },
    { recurso: 'cpq-2026-bare-metal-guide', lugar: '«Blinky with SysTick interrupt»' },
  ],
});
