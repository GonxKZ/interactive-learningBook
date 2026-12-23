import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'quorum',
  nombre: 'quórum',
  ingles: 'quorum',
  variantes: ['quórums', 'quórum de escritura', 'quórum de lectura', 'quorum'],
  necesidad:
    'Si se espera a todas las copias, basta con que se caiga una para no poder escribir. Si no se espera a ninguna, puede que se pierda.',
  definicion: 'Número mínimo de máquinas que tienen que contestar para dar una operación por hecha.',
  frontera:
    'Que el grupo de los que escriben y el de los que leen compartan una máquina asegura que alguien tiene lo último. No basta para que dos lecturas seguidas no vayan hacia atrás.',
  falsosAmigos: [
    {
      palabra: 'quórum',
      idioma: 'es',
      aclaracion:
        'En una junta es la gente que tiene que haber para empezar. Aquí es la que tiene que contestar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'lista-de-preferencia',
      vinculo: 'presupone',
      explicacion: 'Hay que saber a qué máquinas se cuenta.',
    },
    {
      termino: 'quorum-relajado',
      vinculo: 'se-distingue-de',
      explicacion: 'El relajado acepta respuestas de máquinas que no son de la lista.',
    },
  ],
  citas: [
    { recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§5.2, p. 53' },
    { recurso: '16_pap_2007_decandia_dynamo_amazon_sosp', lugar: '§4.5, p. 7' },
  ],
});
