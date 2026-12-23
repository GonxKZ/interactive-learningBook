import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'unificacion',
  nombre: 'unificación',
  ingles: 'unification',
  variantes: ['unificar dos tipos', 'algoritmo de unificación', 'unificador', 'algoritmo de Robinson'],
  necesidad:
    'De una llamada se sabe que `t1` tiene que ser lo mismo que `t2 -> int`, y de otra, que tiene que ser lo mismo que `bool -> t3`. Las dos cosas pueden ser verdad a la vez, y hay que encontrar cómo.',
  definicion:
    'Buscar qué poner en las [[variable-de-tipo|letras]] de dos expresiones para que queden iguales, diciendo de cada letra lo menos posible.',
  frontera:
    'Puede no haber manera, y entonces el algoritmo lo dice y acaba. Hay dos motivos, que choquen dos cosas distintas o que una letra tuviera que contenerse a sí misma. Sirve para expresiones de cualquier clase, y nació para demostrar teoremas.',
  falsosAmigos: [
    {
      palabra: 'unión',
      idioma: 'es',
      aclaracion: 'El tipo unión, el de «esto o aquello», no tiene que ver. Unificar es hacer iguales.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'equivalencia-estructural',
      vinculo: 'se-distingue-de',
      explicacion:
        'Allí se pregunta si dos tipos ya son iguales. Aquí, si se pueden hacer iguales cambiando las letras.',
    },
  ],
  citas: [
    { recurso: '05-1978-milner-theory-of-type-polymorphism', lugar: '§4.1, p. 365' },
    {
      recurso: '05-2020-macqueen-harper-reppy-hopl4-history-of-standard-ml',
      lugar: '§4.1, p. 20, nota 29',
    },
  ],
});
