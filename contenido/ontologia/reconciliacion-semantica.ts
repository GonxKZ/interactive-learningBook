import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reconciliacion-semantica',
  nombre: 'reconciliación semántica',
  ingles: 'semantic reconciliation',
  variantes: ['reconciliación semántica', 'semantic reconciliation', 'reconciliación sintáctica'],
  necesidad:
    'Hay dos carritos del mismo cliente que nadie ha visto juntos, y para el almacén son dos ristras de bytes.',
  definicion:
    'Que la aplicación, que sabe lo que hay dentro, junte las versiones que el almacén no puede ordenar. Cuando una versión incluye a otra lo hace el almacén solo, y se llama sintáctica.',
  frontera:
    'El almacén no sabe si lo que devuelve la aplicación tiene sentido. Si junta mal, el error se guarda como la versión buena.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj-vectorial',
      vinculo: 'presupone',
      explicacion: 'Con él se sabe si hay que hacerla.',
    },
    {
      termino: 'crdt',
      vinculo: 'alternativa-a',
      explicacion: 'En un CRDT la manera de juntar viene con el tipo.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2007_decandia_dynamo_amazon_sosp',
      lugar: '§4.4, pp. 6-7',
    },
  ],
});
