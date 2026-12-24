import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lider-y-seguidores',
  nombre: 'líder y seguidores',
  ingles: 'Leader/Followers',
  variantes: ['Leader/Followers', 'líderes y seguidores'],
  necesidad:
    'Varios hilos atienden las peticiones de muchas conexiones. Si uno las recibe y se las pasa a otro, cada petición paga una cola, una petición de memoria y el rato que tarda en despertar quien la va a atender.',
  definicion:
    'Un grupo de hilos iguales que se turnan para esperar. Solo espera uno, el líder. Cuando llega algo, deja el puesto a otro y lo atiende él mismo.',
  frontera:
    'Hace falta cuando solo puede esperar un hilo, como con `select`. Con `epoll` pueden esperar todos y el núcleo despierta a uno, que sale más barato. Con turnos o sin ellos no hay cola, así que no se puede ver lo que espera ni ordenarlo.',
  falsosAmigos: [
    {
      palabra: 'leader',
      idioma: 'en',
      aclaracion:
        'En Raft y otros protocolos entre máquinas, el líder es la que decide por todas y sigue en el puesto hasta que falla. Aquí lo es un hilo durante una sola espera.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un mutex, una variable de condición y `select` llamado por un solo hilo cada vez. Con `epoll_wait` no hace falta.',
    },
    cpp: {
      como: 'Igual. Se sueltan el puesto y el cerrojo antes de atender.',
      codigo: 'vacante.wait(cerrojo, [] { return !hay_lider; });',
    },
    java: {
      como: '`DelayQueue`, de la biblioteca, lo usa por dentro. Un solo hilo espera con reloj a lo próximo que caduca, y los demás esperan sin él.',
    },
    python: { como: 'No se suele escribir. Lo corriente es un bucle por proceso.' },
    rust: { como: 'Los hilos de Tokio se turnan de una manera parecida para esperar a la red.' },
    cuda: { como: 'No tiene equivalente.' },
  },
  vecinos: [
    {
      termino: 'medio-sincrono-medio-asincrono',
      vinculo: 'alternativa-a',
      explicacion:
        'Tiene un hilo fijo para la red y una cola. Es más lento con lo corto y deja ordenar lo que espera.',
    },
    {
      termino: 'variable-de-condicion',
      vinculo: 'se-implementa-con',
      explicacion: 'Los seguidores duermen en ella hasta que queda libre el puesto.',
    },
  ],
  citas: [
    { recurso: '16_pap_2000_schmidt_pyarali_leader_followers_pattern', lugar: '§5 y §13, p. 2, 5 y 14' },
  ],
});
