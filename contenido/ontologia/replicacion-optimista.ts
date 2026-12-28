import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'replicacion-optimista',
  nombre: 'replicación optimista',
  ingles: 'optimistic replication',
  variantes: ['replicación optimista', 'optimistic replication'],
  necesidad:
    'Una aplicación tiene que responder aunque no haya red, y entonces no puede preguntar a las otras copias antes de escribir.',
  definicion:
    'Que cada copia lea y escriba con lo que tiene, sin esperar a las demás, y que los cambios se junten después.',
  frontera:
    'Lo difícil es juntarlos. Si se deja para cuando ocurra, quien escribe el programa tiene que haber pensado en todo lo que dos personas pueden hacer sin verse.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-eventual',
      vinculo: 'se-distingue-de',
      explicacion: 'Una dice cómo se escribe, y la otra lo que se le promete a quien lee.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
      lugar: '§7.3, p. 77',
    },
    {
      recurso: '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
      lugar: '§1, p. 5',
    },
  ],
});
