import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transformacion-de-operaciones',
  nombre: 'transformación de operaciones',
  ingles: 'operational transformation',
  variantes: ['transformación operacional', 'operational transformation'],
  necesidad:
    'Alguien escribe en la posición 2, y cuando el mensaje llega a otra pantalla la posición 2 ya es otro sitio.',
  definicion:
    'Corregir cada cambio que llega según lo que ya se ha hecho aquí a la vez, para que signifique lo mismo que donde se hizo.',
  frontera:
    'Todas las pantallas tienen que corregir de forma que acaben iguales, y con borrados y más de dos personas es muy fácil equivocarse. Se usa casi siempre con un servidor que pone los cambios en fila.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'crdt',
      vinculo: 'alternativa-a',
      explicacion: 'En vez de corregir la posición, cada letra tiene un nombre que no cambia.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
      lugar: '§8.1, pp. 82-83',
    },
    {
      recurso: '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
      lugar: '§6.3, p. 45',
    },
  ],
});
