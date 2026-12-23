import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bloque',
  nombre: 'bloque',
  ingles: 'block',
  variantes: ['bloques', 'block', 'blocks'],
  necesidad:
    'Un trozo de programa necesita una variable para un momento, y no debería importar si más arriba ya hay otra que se llame igual. Hace falta marcar dónde empieza y dónde acaba ese trozo.',
  definicion:
    'Trozo de programa con principio y final marcados que puede llevar sus propias declaraciones. Los [[nombre|nombres]] que declara valen dentro de él y en los bloques que contenga.',
  frontera:
    'Un grupo de sentencias entre `begin` y `end` sin ninguna declaración es, en ALGOL, una sentencia compuesta y no un bloque. En Python, el sangrado de un `if` o de un `for` agrupa sentencias y no crea un ámbito.',
  falsosAmigos: [
    {
      palabra: 'bloque básico',
      idioma: 'es',
      aclaracion:
        'En un compilador es una fila de instrucciones en la que se entra por el principio y se sale por el final. No tiene que ver con los nombres.',
    },
    {
      palabra: 'bloque de disco',
      idioma: 'es',
      aclaracion: 'La cantidad fija de bytes con la que trabaja un sistema de archivos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ambito',
      vinculo: 'se-distingue-de',
      explicacion: 'El ámbito es de un nombre. El bloque es del texto.',
    },
    { termino: 'sentencia', vinculo: 'es-un', explicacion: 'Se puede poner donde cabe una sentencia.' },
  ],
  citas: [{ recurso: '05-1960-naur-backus-report-algol60', lugar: '§1, p. 300, y §4.1.3, p. 306' }],
});
