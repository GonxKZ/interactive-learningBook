import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cerrojo',
  nombre: 'cerrojo',
  ingles: 'lock',
  variantes: ['cerrojos', 'lock', 'locks', 'candado'],
  necesidad:
    'Hay tres variables que tienen que cambiar juntas y varios hilos que las cambian. No hay una instrucción que toque las tres, así que hace falta algo que diga quién puede tocarlas ahora.',
  definicion:
    'Objeto que solo puede tener cogido un [[hilo|hilo]] a la vez. Quien lo coge entra en la [[seccion-critica|sección crítica]] y los demás esperan a que lo suelte.',
  frontera:
    'No sabe qué datos protege. Si un hilo los toca sin cogerlo, el cerrojo no se entera. En qué orden se lo dan a quienes esperan y qué hacen mientras tanto depende de cómo esté hecho.',
  falsosAmigos: [
    {
      palabra: 'latch',
      idioma: 'en',
      aclaracion:
        'En electrónica es un circuito que guarda un bit. En las bases de datos es un cerrojo que dura muy poco, y `std::latch`, en C++, una cuenta atrás.',
    },
    {
      palabra: 'bloqueo',
      idioma: 'es',
      aclaracion:
        'En las bases de datos se llama así a los cerrojos sobre filas y tablas. Y un *bloqueo mutuo* es otra cosa, dos hilos que se esperan el uno al otro.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con `mtx_t`, de `<threads.h>`, o con los *mutex* de POSIX.',
      codigo: 'mtx_lock(&m);\nsaldo += ingreso;\nmtx_unlock(&m);',
    },
    cpp: {
      como: 'Cualquier clase con `lock` y `unlock`. Se coge con un objeto que lo suelta al destruirse.',
      codigo: 'std::lock_guard mientras{cerrojo};\nsaldo += ingreso;',
    },
    java: {
      como: 'Todo objeto lleva uno, que coge `synchronized`. `ReentrantLock` es otro, que se coge y se suelta a mano.',
      codigo: 'synchronized (cuenta) {\n    saldo += ingreso;\n}',
    },
    python: { como: '`threading.Lock`, con `with`.', codigo: 'with candado:\n    saldo += ingreso' },
    rust: {
      como: '`Mutex<T>` lleva el dato dentro y lo presta mientras se tiene cogido.',
      codigo: '*saldo.lock().unwrap() += ingreso;',
    },
    cuda: {
      noExiste:
        'No viene en el lenguaje. Se puede hacer con atómicas, y con miles de hilos esperando casi nunca conviene.',
    },
  },
  vecinos: [
    {
      termino: 'exclusion-mutua',
      vinculo: 'presupone',
      explicacion: 'Es la propiedad que da a quienes lo usan.',
    },
    {
      termino: 'mutex',
      vinculo: 'se-distingue-de',
      explicacion: 'Un mutex es un cerrojo en el que quien espera duerme.',
    },
    {
      termino: 'cerrojo-giratorio',
      vinculo: 'se-distingue-de',
      explicacion: 'Es un cerrojo en el que quien espera no deja de preguntar.',
    },
    {
      termino: 'seccion-critica',
      vinculo: 'presupone',
      explicacion: 'Es el trozo de programa que va entre cogerlo y soltarlo.',
    },
  ],
  citas: [{ recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.1, p. 1 y 2' }],
});
