import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grupo-de-reserva',
  nombre: 'grupo de reserva',
  ingles: 'gutter pool',
  variantes: ['Gutter', 'gutter'],
  necesidad: 'Cuando se apaga un servidor de la caché, todo lo que contestaba él se va a la base de datos.',
  definicion:
    'Unas pocas máquinas de caché que normalmente no hacen nada. Quien no recibe respuesta de un servidor prueba en ellas, y guarda allí por poco tiempo lo que haya traído de la base.',
  frontera:
    'Está pensado para que falten unas pocas máquinas durante unos minutos. No puede con la caída de un grupo entero.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hashing-consistente',
      vinculo: 'alternativa-a',
      explicacion:
        'Repartir las claves del que falta entre los demás no necesita máquinas de sobra, y puede hundir a la que le toque la clave más pedida.',
    },
  ],
  citas: [{ recurso: '16_pap_2013_nishtala_scaling_memcache_at_facebook_nsdi', lugar: '§3.3, pp. 5-6' }],
});
