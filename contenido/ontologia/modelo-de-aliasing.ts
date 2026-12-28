import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'modelo-de-aliasing',
  nombre: 'modelo de aliasing',
  ingles: 'aliasing model',
  variantes: ['modelos de *aliasing*', 'modelo de aliasing', '*Stacked Borrows*', '*Tree Borrows*'],
  necesidad:
    'El compilador quiere aprovechar que por dos `&mut` no se llega al mismo sitio. Con punteros crudos se puede conseguir que sí se llegue, y entonces hace falta decir quién ha hecho mal.',
  definicion:
    'Las reglas que dicen, mientras el programa se ejecuta, por qué punteros se puede acceder a cada byte y qué accesos le quitan el permiso a los demás.',
  frontera:
    'Es distinto del comprobador de préstamos, que mira el texto y no los punteros crudos. Un modelo de estos mira lo que ocurre en una ejecución.',
  falsosAmigos: [
    {
      palabra: 'borrows',
      idioma: 'en',
      aclaracion: 'En los nombres de los modelos es «préstamos». Son una pila y un árbol de préstamos.',
    },
  ],
  lenguajes: {
    c: { como: 'Las reglas de `restrict` y la del tipo efectivo.' },
    cpp: { como: 'La regla de los tipos.' },
    java: { noExiste: 'Ninguna optimización se apoya en una promesa que el programa pueda romper.' },
    python: { noExiste: 'El intérprete no supone nada de esto.' },
    rust: { como: 'Todavía no hay uno oficial. Los dos propuestos se pueden probar con Miri.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'aliasing',
      vinculo: 'presupone',
      explicacion: 'Trata de cuándo dos punteros pueden llegar al mismo sitio.',
    },
    {
      termino: 'aliasing-xor-mutabilidad',
      vinculo: 'presupone',
      explicacion: 'Lleva esa regla a los programas con punteros crudos.',
    },
  ],
  citas: [
    { recurso: '04-paper-2020-jung-stacked-borrows-2020', lugar: '§1 y §3' },
    { recurso: '10-2023-villani-tree-borrows-internship-report', lugar: '§1 y §4' },
  ],
});
