import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conteo-de-referencias',
  nombre: 'conteo de referencias',
  ingles: 'reference counting',
  variantes: [
    'contador de referencias',
    'contadores de referencias',
    'cuenta de referencias',
    'reference counting',
    'reference count',
    'refcount',
  ],
  necesidad:
    'Se quiere saber que un objeto sobra en cuanto lo deja el último que lo usaba, sin mirar a los demás.',
  definicion:
    'Que cada objeto lleve apuntadas cuántas referencias le llegan. Al copiar una se suma uno, al borrarla se resta, y al llegar a cero el objeto se va.',
  frontera:
    'Una cuenta a cero dice que nadie lo quiere. Una cuenta mayor que cero no dice que alguien lo quiera, porque puede venir de otros objetos que también sobran.',
  falsosAmigos: [
    {
      palabra: 'contador de usos',
      idioma: 'es',
      aclaracion:
        'No cuenta cuántas veces se ha usado el objeto. Cuenta cuántos sitios guardan ahora su dirección.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ciclo-de-referencias',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que no sabe recoger.',
    },
    {
      termino: 'marcado-y-barrido',
      vinculo: 'alternativa-a',
      explicacion: 'Averigua lo mismo recorriendo los objetos de una vez.',
    },
    {
      termino: 'recolector-de-ciclos',
      vinculo: 'se-distingue-de',
      explicacion: 'Va detrás, para los que se sujetan entre ellos.',
    },
  ],
  citas: [
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.1, pp. 6 y 7' },
    { recurso: '09-1984-ungar-generation-scavenging', lugar: '§6, p. 159' },
  ],
});
