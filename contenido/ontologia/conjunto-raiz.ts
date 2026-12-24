import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conjunto-raiz',
  nombre: 'conjunto raíz',
  ingles: 'root set',
  variantes: ['raíces del recolector', 'root set', 'GC roots'],
  necesidad: 'Para saber a qué objetos se puede llegar hace falta saber desde dónde se sale.',
  definicion:
    'Las referencias que el programa puede usar sin pasar por ningún otro objeto, como sus variables y las de los métodos en marcha.',
  frontera:
    'Depende del momento. Una variable deja de ser raíz cuando su método termina, y a veces antes, si el compilador ve que no se va a leer más.',
  falsosAmigos: [
    {
      palabra: 'raíz',
      idioma: 'es',
      aclaracion:
        'La de un árbol es una sola y todo cuelga de ella. Un montón tiene muchas, y a un objeto se puede llegar desde varias.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'alcanzabilidad',
      vinculo: 'presupone',
      explicacion: 'Las raíces son donde empieza la pregunta.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'se-distingue-de',
      explicacion:
        'El marco es memoria. Las raíces son las referencias que hay en él, junto a las de otros sitios.',
    },
  ],
  citas: [
    { recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions', lugar: '§4.c, p. 26' },
    { recurso: '06-2021-nystrom-crafting-interpreters-26-garbage-collection', lugar: '§26.1 y §26.3' },
  ],
});
