import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inanicion',
  nombre: 'inanición',
  ingles: 'starvation',
  variantes: ['starvation', 'hambruna'],
  necesidad:
    'El programa avanza y las cuentas de conjunto salen bien. Dentro hay un hilo que lleva mucho rato pidiendo algo que siempre se lleva otro.',
  definicion:
    'Situación en la que un hilo no consigue nunca, o casi nunca, lo que pide, mientras a otros se lo dan una vez tras otra.',
  frontera:
    'Esperar mucho no basta. Hace falta que nada asegure que el turno va a llegar. Un cerrojo que atiende por orden puede hacer esperar, y no deja a nadie fuera.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'interbloqueo',
      vinculo: 'se-distingue-de',
      explicacion: 'Un programa puede estar libre de interbloqueos y dejar a un hilo sin entrar.',
    },
    {
      termino: 'planificador',
      vinculo: 'presupone',
      explicacion:
        'También la puede causar quien reparte el procesador, si unos trabajos pasan siempre delante.',
    },
  ],
  citas: [
    { recurso: 'mckenney-2026-perfbook', lugar: '§7.1.2, p. 127 del PDF' },
    { recurso: 'mckenney-2026-perfbook', lugar: '§7.1.3, pp. 127 y 128 del PDF' },
  ],
});
