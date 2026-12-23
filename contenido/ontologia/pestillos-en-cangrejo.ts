import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pestillos-en-cangrejo',
  nombre: 'pestillos en cangrejo',
  ingles: 'latch crabbing, latch coupling',
  variantes: ['latch coupling'],
  necesidad:
    'Un hilo baja por un árbol mientras otro parte uno de sus nodos. Cerrar el árbol entero lo arregla, y entonces solo entra uno cada vez.',
  definicion:
    'Manera de bajar por un árbol en la que se coge el pestillo del hijo antes de soltar el del padre. Quien va a escribir suelta los de arriba cuando ve que el hijo no se va a partir.',
  frontera:
    'Vale porque todos bajan y nadie sube. Al pasar de una hoja a la de al lado eso ya no se cumple, y dos hilos pueden esperarse el uno al otro.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'pestillo', vinculo: 'presupone', explicacion: 'Cada página del árbol tiene el suyo.' },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_10_indexconcurrency', lugar: 'pp. 4-5' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§6.5, pp. 92-93',
    },
  ],
});
