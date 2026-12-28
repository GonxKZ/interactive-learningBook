import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'efecto-manada',
  nombre: 'efecto manada',
  ingles: 'herd effect',
  variantes: ['efecto rebaño', 'thundering herd', 'herd effects'],
  necesidad: 'Muchos esperan lo mismo y solo uno se lo puede quedar.',
  definicion:
    'Lo que pasa cuando se despierta a todos los que esperan algo que solo sirve para uno. Los demás lo intentan, fallan y vuelven a esperar, y entre todos cargan el sistema para nada.',
  frontera:
    'Despertar a muchos no siempre está mal. Si esperan para leer y todos pueden hacerlo a la vez, es lo que se quiere.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'znodo',
      vinculo: 'se-distingue-de',
      explicacion: 'Con znodos secuenciales cada uno vigila solo al de delante, y así se evita.',
    },
  ],
  citas: [{ recurso: '16_pap_2010_hunt_konar_junqueira_reed_zookeeper_usenix_atc', lugar: '§2.4, p. 6' }],
});
