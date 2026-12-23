import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'crdt',
  nombre: 'CRDT',
  ingles: 'conflict-free replicated data type',
  variantes: ['CRDTs', 'tipo de datos replicado sin conflictos', 'CvRDT', 'CmRDT'],
  necesidad:
    'Dos aparatos cambian lo mismo sin conexión, y al volver a verse tienen que acabar iguales sin que nadie decida.',
  definicion:
    'Tipo de datos hecho para tener copias que se cambian por separado. Mezclar dos copias da lo mismo en cualquier orden y aunque se repita, así que las que han recibido los mismos cambios están iguales.',
  frontera:
    'Asegura que todas acaban en lo mismo, y no que sea lo que alguien quería. Eso depende del tipo elegido. Tampoco puede cumplir una regla que hable de todas las copias a la vez, como un saldo que no baje de cero.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'semirreticulo',
      vinculo: 'presupone',
      explicacion: 'Los estados de los que se mandan enteros forman uno.',
    },
    {
      termino: 'consistencia-eventual-fuerte',
      vinculo: 'presupone',
      explicacion: 'Es lo que promete.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
      lugar: '§2.3.1, p. 12',
    },
    {
      recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
      lugar: '§8.1, p. 79',
    },
  ],
});
