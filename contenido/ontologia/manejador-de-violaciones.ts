import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'manejador-de-violaciones',
  nombre: 'manejador de violaciones',
  ingles: 'contract-violation handler',
  variantes: ['contract-violation handler', 'violation handler', 'manejador de violaciones de contrato'],
  necesidad:
    'Cuando no se cumple un contrato alguien tiene que apuntarlo, y cada programa lo apunta en un sitio.',
  definicion:
    'Función a la que se llama cuando no se cumple un contrato. Recibe un objeto que dice cuál era, dónde estaba y cómo se estaba comprobando.',
  frontera:
    'No arregla el fallo. Cuando vuelve, el programa sigue o se para según la semántica, y solo lo evita si lanza una excepción.',
  falsosAmigos: [
    {
      palabra: 'manejador de excepciones',
      idioma: 'es',
      aclaracion: 'Un `catch`. Recoge una excepción y el programa sigue desde él.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'semantica-de-evaluacion',
      vinculo: 'presupone',
      explicacion: 'Decide si se le llama y qué pasa cuando vuelve.',
    },
    { termino: 'asercion-de-contrato', vinculo: 'presupone', explicacion: 'Lo que ha fallado.' },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.11.3' },
    { recurso: '08-paper-2025-berne-p2900r14-contracts', lugar: '§3.5.9' },
  ],
});
