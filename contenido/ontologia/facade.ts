import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'facade',
  nombre: 'Facade',
  ingles: 'Facade',
  variantes: ['patrón Facade', 'fachada'],
  necesidad:
    'Un subsistema tiene muchas piezas, y casi todos los que lo usan quieren hacer las mismas dos o tres cosas.',
  definicion:
    'Patrón que pone delante de un subsistema unas pocas funciones que hacen lo que se pide casi siempre. Quien las usa no conoce las piezas de detrás.',
  frontera:
    'Con un lenguaje que tiene módulos no hace falta una clase. Basta con exportar esas funciones y dejar lo demás sin exportar.',
  falsosAmigos: [
    {
      palabra: 'facade',
      idioma: 'en',
      aclaracion: 'No tiene nada que ver con aparentar. Aquí es la única puerta por la que se entra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'Es de los que cambian lo que se ve desde fuera.',
    },
  ],
  citas: [
    { recurso: '16_pap_1996_norvig_design_patterns_in_dynamic_programming', lugar: 'p. 29' },
    {
      recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
      lugar: '«A Catalog Overview», p. 13',
    },
  ],
});
