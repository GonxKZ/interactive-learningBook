import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'problema-aba',
  nombre: 'problema ABA',
  ingles: 'ABA problem',
  variantes: ['ABA problem', 'ABA'],
  necesidad:
    'Muchos programas comparan un valor de ahora con el que guardaron antes para saber si algo ha cambiado. Cuando el valor puede volver a ser el mismo después de haber cambiado, la comparación contesta que no ha pasado nada.',
  definicion:
    'Error que se comete al deducir que algo no ha cambiado porque un valor que se leyó dos veces era igual las dos, cuando entre medias pasó por otro y volvió.',
  frontera:
    'No hace falta más de un hilo. Basta con que un asignador entregue una dirección ya usada y el programa la tome por la del objeto anterior. Un contador lo evita mientras no dé la vuelta entera.',
  falsosAmigos: [
    {
      palabra: 'ABA',
      idioma: 'en',
      aclaracion:
        'Las letras no abrevian palabras. Son los valores que va teniendo lo que se mira, primero A, luego B y otra vez A.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Aparece al usar una dirección como identificador de un objeto que se libera, y en las estructuras sin cerrojos que comparan y cambian un puntero.',
      codigo: 'if (p == ultima) return guardada; /* puede ser otro objeto en el mismo sitio */',
    },
    cpp: {
      como: 'Los mismos dos casos. `compare_exchange` compara el valor del puntero y no sabe si el objeto es el de antes.',
    },
    java: {
      como: 'Una referencia guardada impide que el objeto se recupere, así que su dirección no se reutiliza. Sí ocurre con números que vuelven a su valor, y para eso está `AtomicStampedReference`.',
    },
    python: {
      como: 'Se ve con `id()`, que en CPython es la dirección: dos objetos que no coinciden en el tiempo pueden dar el mismo número.',
    },
    rust: {
      como: 'El compilador no lo evita. Guardar una dirección como número y compararla después tiene el mismo problema, igual que las operaciones atómicas sobre punteros.',
    },
    cuda: {
      como: 'Ocurre con las operaciones atómicas de comparar y cambiar sobre índices que se reutilizan, igual que en C++.',
    },
  },
  vecinos: [
    {
      termino: 'puntero-colgante',
      vinculo: 'presupone',
      explicacion:
        'En la versión de este capítulo, la dirección guardada es la de un objeto que ya terminó y que solo se usa para comparar.',
    },
    {
      termino: 'uso-tras-liberar',
      vinculo: 'se-distingue-de',
      explicacion:
        'En el ABA no se lee ni se escribe memoria liberada. Lo que falla es la conclusión que se saca de dos direcciones iguales.',
    },
  ],
  citas: [
    { recurso: 'drepper-2007-memory', lugar: 'pág. 90' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 2' },
  ],
});
