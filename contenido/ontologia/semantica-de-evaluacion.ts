import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semantica-de-evaluacion',
  nombre: 'semántica de evaluación',
  ingles: 'evaluation semantic',
  variantes: ['semánticas de evaluación', 'evaluation semantic', 'evaluation semantics'],
  necesidad:
    'El mismo contrato se quiere comprobar al desarrollar, apuntar en un servidor que no puede parar y quitar donde no hay tiempo que perder.',
  definicion:
    'Lo que se hace al llegar a un contrato. Son cuatro: no mirarlo, avisar y seguir, avisar y parar, o parar sin avisar.',
  frontera:
    'No se escribe en el contrato. La elige la implementación, que suele ofrecer una opción al compilar.',
  falsosAmigos: [
    {
      palabra: 'semántica de un lenguaje',
      idioma: 'es',
      aclaracion:
        'Lo que quiere decir cada construcción del lenguaje. Esta es solo lo que se hace con un contrato.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'asercion-de-contrato', vinculo: 'presupone', explicacion: 'Es lo que se evalúa.' },
    {
      termino: 'manejador-de-violaciones',
      vinculo: 'presupone',
      explicacion: 'Dos de las cuatro lo llaman.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.11.2' },
    { recurso: '08-paper-2025-berne-p2900r14-contracts', lugar: '§3.5.4' },
  ],
});
