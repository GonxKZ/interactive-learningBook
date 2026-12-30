import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'znodo',
  nombre: 'znodo',
  ingles: 'znode',
  variantes: ['znodos', 'nodos de ZooKeeper', 'znodes'],
  necesidad:
    'Los programas que se coordinan necesitan un sitio común donde dejar datos pequeños, y enterarse de cuándo cambian o de cuándo desaparece quien los puso.',
  definicion:
    'Cada nodo del árbol de datos de ZooKeeper. Guarda unos pocos bytes y puede tener hijos. Los normales duran hasta que alguien los borra, los efímeros desaparecen con la sesión de quien los creó, y los secuenciales llevan un número detrás del nombre.',
  frontera:
    'Se nombra con una ruta y no es un archivo. No está pensado para guardar datos en general, sino lo poco que hace falta para coordinarse.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arrendamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un znodo efímero se parece a un permiso que caduca, y lo que se renueva es la sesión entera.',
    },
  ],
  citas: [{ recurso: '16_pap_2010_hunt_konar_junqueira_reed_zookeeper_usenix_atc', lugar: '§2.1, p. 3' }],
});
