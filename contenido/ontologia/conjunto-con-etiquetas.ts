import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conjunto-con-etiquetas',
  nombre: 'conjunto con etiquetas',
  ingles: 'observed-remove set',
  variantes: ['conjuntos con etiquetas', 'OR-Set', 'observed-remove set'],
  necesidad:
    'Al mezclar dos listas, no se sabe si una cosa está porque alguien la acaba de poner o porque una copia no se ha enterado de que se quitó.',
  definicion:
    'Conjunto replicado en el que cada alta lleva una etiqueta que no se repite. Quitar una cosa se lleva las etiquetas que se ven desde esa copia, y la que haya puesto otra a la vez sobrevive.',
  frontera:
    'Entre poner y quitar a la vez gana poner, y no en todas las listas es lo que conviene. Las etiquetas quitadas ocupan, y para olvidarlas hay que saber que las tienen todas, o numerarlas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'crdt',
      vinculo: 'es-un',
      explicacion: 'Sus dos partes solo crecen, y mezclar es unirlas.',
    },
    {
      termino: 'lapida',
      vinculo: 'se-implementa-con',
      explicacion: 'Las etiquetas quitadas son las lápidas.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
      lugar: '§3.3.5, pp. 28-29',
    },
  ],
});
