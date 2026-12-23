import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'despertar-espurio',
  nombre: 'despertar espurio',
  ingles: 'spurious wakeup',
  variantes: ['despertares espurios', 'spurious wakeup', 'spurious wakeups'],
  necesidad:
    'Un hilo vuelve de `wait` y nadie le ha avisado. Si da por hecho que lo que esperaba ya está, saca de una cola vacía.',
  definicion: 'Vuelta de una espera sin que ningún [[hilo|hilo]] haya avisado.',
  frontera:
    'La norma lo permite y no hace falta que ocurra. No quiere decir que el programa esté mal, y no se puede evitar. Se aguanta mirando otra vez.',
  falsosAmigos: [
    {
      palabra: 'espurio',
      idioma: 'es',
      aclaracion: 'Falso o sin motivo. No tiene que ver con que el dato esté mal.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'variable-de-condicion',
      vinculo: 'presupone',
      explicacion: '`wait` puede volver así, y por eso va dentro de un `while`.',
    },
    {
      termino: 'despertar-perdido',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno despierta de más y el otro no despierta. Solo el segundo es un error del programa.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§33.7.4, párr. 8.3' },
    { recurso: '03-libro-2023-ostep-30-threads-cv', lugar: 'p. 14' },
  ],
});
