import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ocurre-antes',
  nombre: 'ocurre antes',
  ingles: 'happens before',
  variantes: ['happens-before', 'happened before', 'ocurrió antes'],
  necesidad:
    'Un hilo prepara un dato y otro lo usa. Los dos tienen su reloj, y ninguno sirve para saber si lo primero estaba hecho cuando empezó lo segundo. Hace falta un orden que salga de lo que han hecho los hilos.',
  definicion:
    'Relación entre dos accesos de una ejecución. El primero ocurre antes que el segundo si van en ese orden dentro del mismo [[hilo|hilo]], si el primero [[sincroniza-con|sincroniza con]] el segundo, o si se llega de uno a otro encadenando esas dos cosas.',
  frontera:
    'No habla del tiempo. Dos accesos pueden estar separados por una hora y no tener ningún orden. Y si no lo tienen, no quiere decir que hayan sido a la vez, sino que nada lo impide.',
  falsosAmigos: [
    {
      palabra: 'antes',
      idioma: 'es',
      aclaracion:
        'En la vida corriente es cosa del reloj. Aquí hace falta un camino de flechas del uno al otro.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sincroniza-con',
      vinculo: 'presupone',
      explicacion: 'Son las flechas que van de un hilo a otro.',
    },
    {
      termino: 'consistencia-secuencial',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí todo está en una fila. Aquí hay parejas que no tienen orden.',
    },
    {
      termino: 'carrera-de-datos',
      vinculo: 'presupone',
      explicacion: 'Con ella se define. Una carrera es un choque sin camino entre los dos.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.10.2.2, párr. 7' },
    { recurso: 'lamport-1978-time-clocks', lugar: 'p. 559' },
  ],
});
