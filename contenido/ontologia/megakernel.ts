import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'megakernel',
  nombre: 'megakernel',
  ingles: 'megakernel',
  variantes: ['megakernels'],
  necesidad:
    'Lo más directo al pasar un trazador a la GPU es dejarlo como estaba, con el bucle y todos los materiales en un solo programa.',
  definicion: 'Un único programa de GPU que hace el camino entero, de la cámara a la última lámpara.',
  frontera:
    'Va bien si los materiales son baratos. Cuando son caros y cada hilo de un grupo cae en uno distinto, casi todos esperan casi todo el rato. Y necesita los registros de su peor trozo para todo lo demás.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'trazado-por-frentes-de-onda',
      vinculo: 'alternativa-a',
      explicacion: 'Lo parte en programas pequeños con colas entre ellos.',
    },
    {
      termino: 'divergencia-de-warp',
      vinculo: 'presupone',
      explicacion: 'Es lo que lo frena.',
    },
  ],
  citas: [
    { recurso: '15_pap_2013_laine_karras_aila_megakernels_wavefront_path_tracing_hpg', lugar: 'pp. 1 y 4' },
  ],
});
