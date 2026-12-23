import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semaforo',
  nombre: 'semáforo',
  ingles: 'semaphore',
  variantes: ['semáforos', 'semaphore', 'semaphores'],
  necesidad:
    'Un hilo puede avisar antes de que el otro espere, y puede avisar tres veces seguidas. Hace falta algo que se acuerde de cuántos avisos quedan por recoger.',
  definicion:
    'Entero que nunca baja de cero y con el que solo se pueden hacer dos cosas. Subirlo en uno, y bajarlo en uno esperando antes si vale cero.',
  frontera:
    'No tiene dueño. Lo puede subir un hilo que nunca lo ha bajado, y eso es lo que hace falta para avisar. A cambio, si alguien lo sube de más, nadie protesta y entran dos donde cabía uno.',
  falsosAmigos: [
    {
      palabra: 'semáforo de la calle',
      idioma: 'es',
      aclaracion:
        'El de la calle deja pasar a todos los que vengan mientras está en verde. Este cuenta a los que deja pasar.',
    },
  ],
  lenguajes: {
    c: { como: '`sem_t`, de POSIX.', codigo: 'sem_wait(&s);\nsem_post(&s);' },
    cpp: {
      como: '`std::counting_semaphore` y `std::binary_semaphore`.',
      codigo: 's.acquire();\ns.release();',
    },
    java: { como: '`java.util.concurrent.Semaphore`.', codigo: 's.acquire();\ns.release();' },
    python: { como: '`threading.Semaphore`.', codigo: 's.acquire()\ns.release()' },
    rust: { noExiste: 'La biblioteca estándar no trae ninguno. Los hay en otras, como `tokio`.' },
    cuda: { noExiste: 'Se puede contar con atómicas, pero un hilo que espera sigue girando.' },
  },
  vecinos: [
    {
      termino: 'mutex',
      vinculo: 'se-distingue-de',
      explicacion: 'Un mutex solo lo suelta quien lo cogió. Un semáforo lo sube cualquiera.',
    },
    {
      termino: 'variable-de-condicion',
      vinculo: 'alternativa-a',
      explicacion:
        'Con los dos se puede esperar. La variable de condición necesita al lado un dato y un mutex.',
    },
  ],
  citas: [
    { recurso: 'dijkstra-1965-ewd123', lugar: 'EWD123-28 y 29' },
    { recurso: '03-libro-2023-ostep-31-threads-sema', lugar: '§31.1, p. 1 y 2' },
  ],
});
