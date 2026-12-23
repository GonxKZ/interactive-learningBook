import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lenguaje-de-alto-nivel',
  nombre: 'lenguaje de alto nivel',
  ingles: 'high-level language',
  variantes: ['lenguajes de alto nivel', 'high-level language', 'high-level languages'],
  necesidad:
    'Con un ensamblador se escribe con nombres, y se sigue diciendo orden a orden qué tiene que hacer la máquina. Falta poder escribir la cuenta y que otro decida las órdenes.',
  definicion:
    'Lenguaje en el que se dice qué cuenta hay que hacer, sin decir con qué órdenes ni con qué registros de la máquina. De una línea puede salir ninguna orden o salir muchas, y quien las elige es el traductor.',
  falsosAmigos: [],
  frontera:
    'El nivel no es un número ni una medida de calidad. C es de alto nivel al lado del ensamblador, y de bajo nivel al lado de Python, porque deja a la vista direcciones y bytes. Lo que separa a un lenguaje así de un ensamblador es que sus líneas no se corresponden una a una con las órdenes.',
  lenguajes: null,
  vecinos: [
    {
      termino: 'ensamblador',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí cada línea es casi siempre una instrucción, y la elige quien escribe.',
    },
    {
      termino: 'compilador',
      vinculo: 'se-implementa-con',
      explicacion: 'Es uno de los programas que pueden traducirlo a órdenes de la máquina.',
    },
  ],
  citas: [{ recurso: '05-1957-backus-fortran-automatic-coding-system', lugar: 'p. 188 y 198' }],
});
