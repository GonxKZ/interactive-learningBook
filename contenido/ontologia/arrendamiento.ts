import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arrendamiento',
  nombre: 'arrendamiento',
  ingles: 'lease',
  variantes: ['arrendamientos', 'leases'],
  necesidad:
    'Quien tiene un permiso se puede apagar sin devolverlo. Y preguntar si lo sigue teniendo cada vez que lo usa sale caro.',
  definicion:
    'Permiso que se da por un tiempo. Mientras dura, quien lo dio se compromete a no dárselo a otro, y si no se renueva se acaba solo.',
  frontera:
    'Depende de que los relojes de los dos midan más o menos lo mismo. Si el de quien lo tiene va más despacio, puede creer que le queda tiempo cuando ya se lo han dado a otro.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mandato',
      vinculo: 'alternativa-a',
      explicacion: 'Con un número no hace falta fiarse de ningún reloj, pero hay que preguntar.',
    },
  ],
  citas: [
    { recurso: '16_pap_2006_burrows_chubby_lock_service_osdi', lugar: '§2.1, p. 3' },
    { recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§8, p. 13' },
  ],
});
