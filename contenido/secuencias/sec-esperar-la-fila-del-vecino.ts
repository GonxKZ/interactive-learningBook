import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-esperar-la-fila-del-vecino',
  titulo: 'El hilo 2 acaba antes, y necesita la fila 180',
  unidadDeTiempo: null,
  participantes: [
    { id: 'dos', nombre: 'Hilo 2', queEs: 'Las filas de la 120 a la 179 son suyas.', termino: 'hilo' },
    {
      id: 'barrera',
      nombre: 'La barrera',
      queEs: 'Cuenta cuántos han llegado, y suelta a todos cuando están los ocho. Aquí se dibujan dos.',
      termino: 'barrera-de-hilos',
    },
    { id: 'tres', nombre: 'Hilo 3', queEs: 'Las filas de la 180 a la 239 son suyas.', termino: 'hilo' },
  ],
  intercambios: [
    {
      id: 'llega-dos',
      de: 'dos',
      a: 'barrera',
      sale: 6,
      llega: 7,
      texto: 'arrive_and_wait()',
      explicacion: 'Ha limpiado sus filas. Para suavizar la 179 necesita la 180 limpia, y no es suya.',
    },
    {
      id: 'llega-tres',
      de: 'tres',
      a: 'barrera',
      sale: 11,
      llega: 12,
      texto: 'arrive_and_wait()',
      explicacion: 'El sistema le había quitado el núcleo un rato. Es el último que faltaba.',
    },
    {
      id: 'suelta-dos',
      de: 'barrera',
      a: 'dos',
      sale: 12,
      llega: 13,
      texto: 'adelante',
      explicacion: 'Todas las filas de la foto están limpias, también las de los demás.',
    },
    {
      id: 'suelta-tres',
      de: 'barrera',
      a: 'tres',
      sale: 12,
      llega: 13,
      texto: 'adelante',
      explicacion: 'El último en llegar no espera nada.',
    },
    {
      id: 'lee',
      de: 'tres',
      a: 'dos',
      sale: 16,
      llega: 17,
      texto: 'la fila 180',
      explicacion: 'Nadie la manda. El hilo 2 la lee de la memoria, donde la dejó el 3 antes de la barrera.',
    },
  ],
  actividades: [
    {
      id: 'limpia-dos',
      de: 'dos',
      desde: 0,
      hasta: 6,
      texto: 'Limpia 120 a 179',
      explicacion: 'Cada punto sale de otros dos que están en su mismo sitio. No necesita a nadie.',
      espera: false,
    },
    {
      id: 'limpia-tres',
      de: 'tres',
      desde: 0,
      hasta: 11,
      texto: 'Limpia 180 a 239',
      explicacion: 'Tiene el mismo trabajo que el otro y ha tardado casi el doble.',
      espera: false,
    },
    {
      id: 'espera-dos',
      de: 'dos',
      desde: 7,
      hasta: 13,
      texto: 'Espera',
      explicacion:
        'Si siguiera, leería una fila 180 a medio limpiar. La foto saldría distinta cada vez, y casi igual a la buena.',
      espera: true,
    },
    {
      id: 'suaviza-dos',
      de: 'dos',
      desde: 13,
      hasta: 19,
      texto: 'Suaviza 120 a 179',
      explicacion: 'Lee de la 119 a la 180 y escribe solo en las suyas.',
      espera: false,
    },
    {
      id: 'suaviza-tres',
      de: 'tres',
      desde: 13,
      hasta: 19,
      texto: 'Suaviza 180 a 239',
      explicacion:
        'Lee de la 179 a la 240. Los dos leen la 180 a la vez, y como nadie la escribe no pasa nada.',
      espera: false,
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§33.9.3, párr. 1' },
    { recurso: '16_pap_2005_massingill_mattson_sanders_parallel_pattern_language_plpp', lugar: 'p. 19 a 21' },
  ],
};

export default secuencia;
