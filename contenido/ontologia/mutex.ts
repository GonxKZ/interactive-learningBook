import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mutex',
  nombre: 'mutex',
  ingles: 'mutex',
  variantes: ['mutex', 'mutexes'],
  necesidad:
    'Quien espera a que se suelte un cerrojo puede pasarse milisegundos preguntando. Mientras tanto ocupa un procesador que le haría falta a otro, a veces al mismo que tiene el cerrojo.',
  definicion:
    '[[cerrojo|Cerrojo]] en el que el [[hilo|hilo]] que no puede entrar se duerme en el núcleo del sistema operativo hasta que lo despiertan.',
  frontera:
    'Suele tener dueño, y solo puede soltarlo quien lo cogió. Volver a cogerlo sin haberlo soltado para el programa para siempre, salvo que se haya pedido uno que lo permita.',
  falsosAmigos: [
    {
      palabra: 'mutual exclusion',
      idioma: 'en',
      aclaracion: 'Es la propiedad, y el mutex es el objeto que la da.',
    },
    {
      palabra: 'semáforo',
      idioma: 'es',
      aclaracion:
        'Un semáforo cuenta y lo puede subir cualquier hilo. Con un solo sitio se parece a un mutex sin dueño.',
    },
  ],
  lenguajes: {
    c: {
      como: '`mtx_t`, o `pthread_mutex_t` de POSIX.',
      codigo: 'pthread_mutex_lock(&m);\nsaldo += ingreso;\npthread_mutex_unlock(&m);',
    },
    cpp: {
      como: '`std::mutex`. En Linux es el de POSIX por dentro.',
      codigo: 'std::scoped_lock mientras{m};\nsaldo += ingreso;',
    },
    java: {
      como: 'Los cerrojos de los objetos y `ReentrantLock` acaban durmiendo al hilo que espera.',
      codigo: 'candado.lock();\ntry { saldo += ingreso; } finally { candado.unlock(); }',
    },
    python: {
      como: '`threading.Lock` duerme al hilo que espera.',
      codigo: 'with candado:\n    saldo += ingreso',
    },
    rust: {
      como: '`std::sync::Mutex`. Si el hilo que lo tiene falla, los demás se enteran al cogerlo.',
      codigo: 'let mut saldo = saldo.lock().unwrap();\n*saldo += ingreso;',
    },
    cuda: { noExiste: 'Un hilo de la GPU no se puede dormir hasta que otro le avise.' },
  },
  vecinos: [
    {
      termino: 'cerrojo',
      vinculo: 'es-un',
      explicacion: 'Es un cerrojo que no gasta procesador mientras espera.',
    },
    {
      termino: 'futex',
      vinculo: 'se-implementa-con',
      explicacion: 'En Linux duerme y despierta con esas llamadas.',
    },
    {
      termino: 'cerrojo-giratorio',
      vinculo: 'alternativa-a',
      explicacion: 'Con esperas muy cortas, dormir y despertar cuesta más que preguntar.',
    },
  ],
  citas: [
    { recurso: 'mit-6172-2018-lec16', lugar: 'diapositiva 16' },
    { recurso: '03-paper-2011-drepper-futex-2011', lugar: '§4, p. 4' },
  ],
});
