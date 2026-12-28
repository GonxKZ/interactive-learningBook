import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consistencia-externa',
  nombre: 'consistencia externa',
  ingles: 'external consistency',
  variantes: ['external consistency'],
  necesidad:
    'Quien ve terminar una transacción y empieza otra espera que la segunda tenga en cuenta la primera, aunque la base de datos no sepa que la ha visto.',
  definicion:
    'Promesa de que, si una transacción termina antes de que empiece otra, la primera queda delante en el orden, estén donde estén las dos y aunque no toquen ningún dato en común.',
  frontera:
    'De dos que se cruzan en el tiempo no dice cuál va antes. Y para cumplirla no basta con que el resultado sea el de algún orden, tiene que ser uno que respete lo que se vio desde fuera.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'planificacion-serializable',
      vinculo: 'es-un',
      explicacion: 'Es serializable y además el orden es el que se ha visto desde fuera.',
    },
    {
      termino: 'reloj-de-lamport',
      vinculo: 'se-distingue-de',
      explicacion:
        'Lamport ordena lo que se han dicho las máquinas. Aquí cuenta también lo que se han dicho las personas.',
    },
  ],
  citas: [{ recurso: '16_pap_2012_corbett_dean_spanner_google_osdi', lugar: '§1, p. 2, y §4.1.2, p. 7' }],
});
