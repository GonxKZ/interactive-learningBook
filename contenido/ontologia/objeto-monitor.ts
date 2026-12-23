import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-monitor',
  nombre: 'objeto monitor',
  ingles: 'monitor object',
  variantes: ['objetos monitor', 'monitor object'],
  necesidad:
    'Un objeto tiene varios datos que tienen que cuadrar entre ellos, y lo usan varios hilos. Protegiendo cada dato por separado, alguien puede mirar cuando uno ya ha cambiado y el otro no.',
  definicion:
    'Objeto con un cerrojo para todos sus datos, que cogen sus métodos al entrar. Solo se ejecuta uno cada vez, y el que no puede seguir se duerme en una condición y deja pasar a los demás.',
  frontera:
    'Protege cada llamada, y no dos seguidas. El método lo ejecuta el hilo que llama, que espera su turno. Si dentro hay otro monitor, dormirse en el de dentro deja cogido el de fuera.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Un `struct` con un `pthread_mutex_t` y sus condiciones, y funciones que lo cogen al empezar.',
    },
    cpp: {
      como: 'Un `std::mutex` privado. Los métodos públicos lo cogen, y los privados dan por hecho que ya está cogido.',
      codigo: 'const std::lock_guard c{cerrojo_};',
    },
    java: {
      como: 'Los métodos `synchronized`, con `wait` y `notifyAll`. Todos los objetos llevan el cerrojo de serie.',
      codigo: 'synchronized void pulsa() { jugadas++; notifyAll(); }',
    },
    python: { como: 'Un `threading.Condition` y `with` en cada método.' },
    rust: {
      como: 'Un `Mutex` que tiene dentro todos los datos, así que no se pueden tocar sin cogerlo.',
      codigo: 'Mutex<Marcador>',
    },
    cuda: { como: 'No se usa. Con miles de hilos en la misma puerta esperarían casi todos.' },
  },
  vecinos: [
    {
      termino: 'monitor',
      vinculo: 'es-un',
      explicacion: 'Es la misma idea escrita a mano en un objeto, sin que la ponga el lenguaje.',
    },
    {
      termino: 'objeto-activo',
      vinculo: 'se-distingue-de',
      explicacion: 'En el activo, los métodos los ejecuta su propio hilo, y quien llama no espera.',
    },
  ],
  citas: [{ recurso: '16_pap_1999_schmidt_monitor_object_pattern', lugar: '§1, p. 1' }],
});
