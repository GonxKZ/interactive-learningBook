import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fm-index',
  nombre: 'índice FM',
  ingles: 'FM-index',
  variantes: ['FM-index', 'índices FM', 'índice de Ferragina y Manzini'],
  necesidad: 'Un array de sufijos ocupa cuatro bytes por letra, y además necesita el texto.',
  definicion:
    'Índice hecho con la [[transformada-de-burrows-wheeler|última columna]] de un texto y unas cuentas de cuántas letras de cada una hay hasta algunas filas. Con eso se cuentan las apariciones de cualquier trozo y se puede recuperar el texto, que ya no hay que guardar.',
  frontera:
    'Contar no depende de cuántas apariciones haya, y decir dónde están, sí. El del artículo ocupa menos cuanto más se repite el texto, y los que se hacen para genomas suelen guardar dos bits por letra.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transformada-de-burrows-wheeler',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo único que guarda del texto.',
    },
    { termino: 'busqueda-hacia-atras', vinculo: 'se-implementa-con', explicacion: 'Es como se le pregunta.' },
    {
      termino: 'array-de-sufijos',
      vinculo: 'alternativa-a',
      explicacion: 'Contesta lo mismo con mucha menos memoria.',
    },
  ],
  citas: [
    { recurso: 'ferragina-manzini-2000-fmindex', lugar: 'pp. 1 y 3' },
    { recurso: 'jhu-langmead-2015-bwt', lugar: 'pp. 24-41' },
  ],
});
