import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variable-de-condicion',
  nombre: 'variable de condición',
  ingles: 'condition variable',
  variantes: ['variables de condición', 'condition variable', 'condition variables'],
  necesidad:
    'Un hilo ha cogido el cerrojo, mira y todavía no hay nada que hacer. Si espera con él cogido, nadie podrá poner lo que falta. Si lo suelta y después se duerme, entre una cosa y otra se le puede escapar el aviso.',
  definicion:
    'Sitio donde los [[hilo|hilos]] se duermen hasta que otro les avisa. Al dormirse sueltan un [[mutex|mutex]] en el mismo paso, y lo vuelven a tener cogido cuando despiertan.',
  frontera:
    'No guarda nada. Un aviso que llega cuando no duerme nadie no deja rastro. Lo que se espera está en una variable aparte, protegida por el mutex, y hay que mirarla antes y después de dormir.',
  falsosAmigos: [
    {
      palabra: 'condición',
      idioma: 'es',
      aclaracion:
        'No es una condición como la de un `if`. No tiene valor y no se puede preguntar si se cumple.',
    },
  ],
  lenguajes: {
    c: {
      como: '`cnd_t`, de `<threads.h>`, o `pthread_cond_t` de POSIX.',
      codigo: 'while (!listo) pthread_cond_wait(&c, &m);',
    },
    cpp: {
      como: '`std::condition_variable`, con un `std::unique_lock`.',
      codigo: 'while (!listo) c.wait(cogido);',
    },
    java: {
      como: 'Todo objeto lleva una, con `wait` y `notify`. Con `Lock` se pueden pedir varias.',
      codigo: 'while (!listo) hayAlgo.await();',
    },
    python: {
      como: '`threading.Condition` lleva dentro su cerrojo.',
      codigo: 'with c:\n    while not listo:\n        c.wait()',
    },
    rust: {
      como: '`Condvar`. `wait` se queda el guardián y devuelve otro.',
      codigo: 'while !*listo {\n    listo = c.wait(listo).unwrap();\n}',
    },
    cuda: { noExiste: 'Un hilo de la GPU no se puede dormir hasta que otro le avise.' },
  },
  vecinos: [
    {
      termino: 'mutex',
      vinculo: 'presupone',
      explicacion: 'Siempre va con uno, el que protege lo que se mira.',
    },
    {
      termino: 'monitor',
      vinculo: 'parte-de',
      explicacion: 'Es la pieza con la que espera un método sin dejar fuera a los demás.',
    },
    {
      termino: 'semaforo',
      vinculo: 'se-distingue-de',
      explicacion: 'El semáforo se acuerda de los avisos que nadie esperaba.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-30-threads-cv', lugar: '§30.1, p. 2 a 5' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§33.7.4, párr. 5 a 8' },
  ],
});
