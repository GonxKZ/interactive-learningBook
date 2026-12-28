import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'higuera-estranguladora',
  nombre: 'higuera estranguladora',
  ingles: 'strangler fig',
  variantes: ['strangler fig application'],
  necesidad:
    'El programa tiene veinte años y nadie se atreve a apagarlo. Escribir otro entero antes de cambiarlo tarda demasiado.',
  definicion:
    'Sustituir un sistema por otro poco a poco, con una fachada delante que manda cada petición al viejo o al nuevo.',
  frontera: 'Hay que ir apagando lo viejo de verdad. Si no, se quedan los dos sistemas y además la fachada.',
  falsosAmigos: [
    {
      palabra: 'estrangular',
      idioma: 'es',
      aclaracion:
        'En redes se habla de estrangular el tráfico para limitarlo. Aquí el nombre viene de una planta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'facade',
      vinculo: 'presupone',
      explicacion: 'Es lo que ven los clientes mientras dura el cambio.',
    },
  ],
  citas: [
    { recurso: '16_gui_2004_fowler_strangler_fig_application', lugar: '«Strangler Fig»' },
    { recurso: '16_gui_2026_microsoft_cloud_pattern_strangler_fig', lugar: '«Solution»' },
  ],
});
