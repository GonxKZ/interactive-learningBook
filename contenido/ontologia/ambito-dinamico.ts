import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ambito-dinamico',
  nombre: 'ámbito dinámico',
  ingles: 'dynamic scope',
  variantes: ['ámbitos dinámicos', 'dynamic scope', 'dynamic scoping', 'enlace dinámico de nombres'],
  necesidad:
    'Una función usa un nombre que no es suyo, y en ese momento hay varias variables con ese nombre. Hay que elegir una. Coger la última que se creó es lo que sale solo si de la función se ha guardado nada más que el texto, porque las únicas variables que hay a mano son las de quien la llama.',
  definicion:
    'Regla por la que una [[variable-libre]] se refiere a la última variable con ese nombre que se ha creado y sigue viva, la haya creado quien la haya creado.',
  frontera:
    'Depende de quién llame a la función, así que mirando el texto no se puede saber de qué variable habla. Da lo mismo que el [[ambito-lexico]] si la variable que rodea a la función en el texto sigue viva y es la última con ese nombre.',
  falsosAmigos: [
    {
      palabra: 'enlace dinámico',
      idioma: 'es',
      aclaracion:
        'Se llama así también a buscar una biblioteca al arrancar el programa, y a elegir un método según la clase del objeto. Ninguna de las dos cosas tiene que ver con esta regla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ambito-lexico',
      vinculo: 'alternativa-a',
      explicacion: 'Busca la variable en el texto que rodea a la función.',
    },
    { termino: 'ambito', vinculo: 'es-un', explicacion: 'Es una de las dos reglas posibles.' },
  ],
  citas: [
    { recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar: '«Free variables», p. 11' },
    { recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions', lugar: '§3.f, pp. 16 a 18' },
  ],
});
