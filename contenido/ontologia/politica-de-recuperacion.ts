import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'politica-de-recuperacion',
  nombre: 'política de recuperación',
  ingles: 'reclamation policy',
  variantes: ['políticas de recuperación'],
  necesidad:
    'Una arena y un recolector que copia piden memoria igual, avanzando un puntero. Lo que cambia es lo que pasa cuando se acaba.',
  definicion:
    'De qué manera vuelve a estar libre la memoria de los objetos que ya no se usan. Uno a uno, todos de golpe, mudando los que quedan vivos, o nunca.',
  frontera:
    'Se elige aparte de cómo se pide. Casi todas las formas de pedir se pueden juntar con varias de recuperar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arena',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera de recuperarlo todo de golpe.',
    },
  ],
  citas: [{ recurso: '04-paper-1995-wilson-alloc-1995', lugar: '§1.3, «Strategy, policy, and mechanism»' }],
});
