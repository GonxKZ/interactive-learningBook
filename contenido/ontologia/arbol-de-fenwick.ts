import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-de-fenwick',
  nombre: 'árbol de Fenwick',
  ingles: 'Fenwick tree',
  variantes: ['árboles de Fenwick', 'Fenwick', 'árbol binario indexado', 'binary indexed tree', 'BIT'],
  necesidad:
    'Se quiere saber cuánto suma el principio de una lista cuyos elementos cambian todo el rato, sin leerla entera ni rehacer todas las sumas.',
  definicion:
    'Array en el que la casilla k guarda la suma de los últimos elementos hasta el k, tantos como vale el último uno de k en binario. Quitando ese uno se recorre el principio de la lista a trozos, y sumándolo se encuentran las casillas que hay que corregir.',
  frontera:
    'Contesta sumas que empiezan en el primer elemento, y las demás se sacan restando. Por eso pide una operación que se pueda deshacer.',
  falsosAmigos: [
    {
      palabra: 'BIT',
      idioma: 'en',
      aclaracion: 'Son las siglas de *binary indexed tree*, el nombre que le puso su autor. No es un bit.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-de-segmentos',
      vinculo: 'alternativa-a',
      explicacion:
        'Ocupa la mitad y se escribe en menos líneas. El de segmentos vale además para operaciones que no se pueden deshacer, como el mínimo.',
    },
    {
      termino: 'complemento-a-dos',
      vinculo: 'se-implementa-con',
      explicacion: '`k & -k` deja solo el último uno porque el negativo se escribe en complemento a dos.',
    },
  ],
  citas: [
    { recurso: 'fenwick-1993-bit-tr88', lugar: '«Principles», p. 1' },
    { recurso: 'cpalg-2026-fenwick_tree_bit', lugar: '«One-based indexing approach»' },
  ],
});
