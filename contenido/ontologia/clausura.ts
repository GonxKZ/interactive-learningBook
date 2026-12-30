import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clausura',
  nombre: 'clausura',
  ingles: 'closure',
  variantes: ['clausuras', 'closure', 'closures', 'cierre'],
  necesidad:
    'Una función se guarda o se pasa a otra, y cuando por fin la llaman hay que encontrar las variables que rodeaban al sitio donde se escribió. Con el código solo no se puede.',
  definicion:
    'Una función junto con el entorno en el que se creó, que es donde se buscan sus [[variable-libre|variables libres]].',
  frontera:
    'Una función sin variables libres no necesita llevar nada, y su clausura es su código. Cada vez que se ejecuta la expresión que crea la función sale una clausura distinta, con el mismo código y otro entorno.',
  falsosAmigos: [
    {
      palabra: 'cierre transitivo',
      idioma: 'es',
      aclaracion:
        'En matemáticas, *closure* es también lo que se consigue añadiendo a un conjunto lo que le falta para cumplir una propiedad.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'variable-libre', vinculo: 'presupone', explicacion: 'Es lo que obliga a llevar el entorno.' },
  ],
  citas: [
    { recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar: '«Free variables», p. 11' },
    { recurso: '05-2013-shinn-cowan-gleckler-r7rs-scheme-report', lugar: '§4.1.4, p. 13' },
  ],
});
