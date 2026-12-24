import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cohesion',
  nombre: 'cohesión',
  ingles: 'cohesion',
  variantes: ['cohesivo', 'cohesion'],
  necesidad:
    'Un archivo llamado `utiles` cambia cada semana, y cada vez por algo que no tiene que ver con lo anterior. Ese módulo no es una pieza, y hay que poder decirlo.',
  definicion:
    'Lo que tienen en común las cosas que hay dentro de un módulo. Es alta si cambian juntas y por el mismo motivo.',
  frontera:
    'Que se parezcan no basta. Todas las funciones que leen archivos se parecen, y cada una cambia cuando cambia su formato. Tampoco depende del tamaño. Un módulo de diez líneas puede mezclar dos decisiones, y uno de cinco mil guardar una sola.',
  falsosAmigos: [
    {
      palabra: 'coherencia',
      idioma: 'es',
      aclaracion: 'La de las cachés consiste en que todos los núcleos lean el último valor escrito.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'acoplamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'Si dos cosas que cambian juntas están en módulos distintos, a uno le falta cohesión y entre los dos sobra acoplamiento.',
    },
  ],
  citas: [{ recurso: '16_gui_2014_lewis_fowler_microservices', lugar: '«Evolutionary Design»' }],
});
