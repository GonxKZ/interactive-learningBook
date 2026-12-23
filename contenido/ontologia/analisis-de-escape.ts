import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-de-escape',
  nombre: 'análisis de escape',
  ingles: 'escape analysis',
  variantes: ['análisis de escapes', 'escape analysis'],
  necesidad:
    'Muchos objetos se crean para una cuenta y no se vuelven a usar. Darles un sitio en la memoria no sirve de nada, pero antes de quitárselo hay que estar seguro de que nadie más tiene su dirección.',
  definicion:
    'Averiguar, al compilar, si la referencia a un objeto puede llegar a verse fuera del trozo de código que lo crea.',
  frontera:
    'Solo averigua. Lo que se haga después con la respuesta es otra cosa, y suele ser un [[reemplazo-escalar|reemplazo escalar]]. Ante la duda contesta que escapa, porque equivocarse en la otra dirección rompería el programa.',
  falsosAmigos: [
    {
      palabra: 'poner el objeto en la pila',
      idioma: 'es',
      aclaracion:
        'Otros sistemas lo hacen con los objetos que no escapan. HotSpot 21 no pone el objeto en ningún sitio. Lo deshace en variables.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reemplazo-escalar',
      vinculo: 'se-distingue-de',
      explicacion: 'El análisis dice si se puede, y el reemplazo es quien quita el objeto.',
    },
  ],
  citas: [
    { recurso: '09-2008-kotzmann-et-al-hotspot-client-compiler-taco08', lugar: '§3.1, p. 7:13' },
    { recurso: '09-2019-shipilev-quark-18-scalar-replacement', lugar: '«Theory»' },
  ],
});
