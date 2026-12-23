import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'seccion-critica',
  nombre: 'sección crítica',
  ingles: 'critical section',
  variantes: ['secciones críticas', 'región crítica'],
  necesidad:
    'Sumar uno a una variable son tres pasos, y alguien que se cuele entre el primero y el último estropea la cuenta. Hay trozos de programa que no admiten visitas.',
  definicion:
    'Trozo de programa que usa algo compartido y que no puede mezclarse con otro que use lo mismo. Mientras uno está dentro, los demás tienen que esperar fuera.',
  frontera:
    'El nombre es del trozo de código, y no de la manera de protegerlo. Contra un manejador, en un solo núcleo, basta con cerrar las interrupciones. Contra otro núcleo no sirve, porque el otro sigue corriendo y hace falta un cerrojo.',
  falsosAmigos: [
    {
      palabra: 'CRITICAL_SECTION',
      idioma: 'en',
      aclaracion:
        'En Windows es el nombre de un tipo de cerrojo, el objeto con el que se protege el trozo, y no el trozo.',
    },
    {
      palabra: 'crítica',
      idioma: 'es',
      aclaracion:
        'No quiere decir que el código sea importante ni que haya que hacerlo rápido, aunque conviene que sea corto.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En un microcontrolador, guardando `PRIMASK`, cerrando las interrupciones y dejándolo como estaba. Entre hilos, con `mtx_lock` y `mtx_unlock`.',
      codigo: '__asm__ volatile("cpsid i" : : : "memory");',
    },
    cpp: { como: 'Entre hilos, el trozo que vive mientras exista un `std::scoped_lock`.' },
    java: { como: 'El cuerpo de un bloque `synchronized`.' },
    python: { como: 'El cuerpo de un `with` sobre un `threading.Lock`.' },
    rust: {
      como: 'En un microcontrolador, la función que se le pasa a `critical_section::with`. Entre hilos, mientras viva lo que devuelve `Mutex::lock`.',
    },
    cuda: {
      noExiste:
        'No hay ninguna construcción para ello. Se evita usando operaciones atómicas o repartiendo los datos.',
    },
  },
  vecinos: [
    {
      termino: 'leer-modificar-escribir',
      vinculo: 'presupone',
      explicacion: 'Es el caso más corriente de lo que hay que proteger.',
    },
    {
      termino: 'operacion-atomica',
      vinculo: 'alternativa-a',
      explicacion: 'Si todo cabe en una operación indivisible, no hace falta cerrar nada.',
    },
    {
      termino: 'latencia-de-interrupcion',
      vinculo: 'se-distingue-de',
      explicacion: 'Lo que dura la sección se le suma a la espera de cualquier interrupción.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c12-interrupts', lugar: '§12.1' },
    { recurso: 'barry-2024-mastering-freertos', lugar: '§8.2.1' },
  ],
});
