import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especificacion-tecnica',
  nombre: 'especificación técnica',
  ingles: 'technical specification',
  variantes: ['ISO/IEC TS', 'technical specification'],
  necesidad:
    'Una idea parece buena, pero cambia mucho y nadie la ha probado. Meterla en la norma obligaría a quedarse con ella para siempre. Dejarla en una propuesta no anima a nadie a programarla.',
  definicion:
    'Documento que ISO publica aparte de la norma, con un añadido completo que se puede implementar y probar. Se abrevia TS.',
  frontera:
    'Que un compilador siga la norma no dice nada sobre si sigue una TS. Algunas acaban dentro de una edición posterior, otras solo en parte y otras se quedan fuera.',
  falsosAmigos: [
    {
      palabra: 'especificación',
      idioma: 'es',
      aclaracion:
        'A secas, en este libro es lo que se le pide a un cálculo. Aquí es el nombre de una clase de documento.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'norma-publicada',
      vinculo: 'se-distingue-de',
      explicacion:
        'La TS se publica también, pero describe un añadido que ningún compilador de C está obligado a tener.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg14-projects', lugar: '«TS 18661» y «TS 6010»' },
    { recurso: '04-especificacion-2026-wg14-defer-n3928', lugar: '§1, párr. 1' },
  ],
});
