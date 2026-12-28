import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'secuenciador',
  nombre: 'secuenciador',
  ingles: 'sequencer',
  variantes: ['secuenciadores', 'sequencers'],
  necesidad:
    'Quien tenía un cerrojo puede quedarse parado, perderlo y seguir después como si lo tuviera. El servicio de cerrojos lo sabe, y el disco al que escribe no.',
  definicion:
    'Texto que describe un cerrojo recién cogido, con su nombre, si es para uno solo o compartido, y qué número de vez es la que se ha dado. Quien lo tiene lo manda con cada petición, y quien la recibe comprueba que siga valiendo.',
  frontera:
    'No sirve si el que recibe las peticiones no lo mira. Con un disco que no sabe nada de cerrojos hay que recurrir a otra cosa, como esperar un rato antes de dárselo al siguiente.',
  falsosAmigos: [
    {
      palabra: 'secuencial',
      idioma: 'es',
      aclaracion:
        'Los nodos secuenciales de ZooKeeper llevan un número que crece, y ese número puede servir para lo mismo. El secuenciador de Chubby es el texto entero.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arrendamiento',
      vinculo: 'se-distingue-de',
      explicacion: 'El arrendamiento dice hasta cuándo vale. El secuenciador deja comprobarlo a un tercero.',
    },
  ],
  citas: [{ recurso: '16_pap_2006_burrows_chubby_lock_service_osdi', lugar: '§2.4, p. 5' }],
});
