import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pagina',
  nombre: 'página',
  ingles: 'page',
  variantes: [],
  necesidad:
    'Colocar trozos de tamaños distintos deja huecos que no sirven. Si todos los trozos miden lo mismo, cualquier hueco vale, y hace falta un nombre para ese trozo.',
  definicion:
    'Trozo de tamaño fijo en que se divide el [[espacio-de-direcciones|espacio de direcciones]]. Es la unidad con la que se traduce, se protege y se comparte la memoria. En x86-64 mide 4096 bytes, y hay además páginas grandes.',
  frontera:
    'El tamaño lo fija el procesador, dentro de lo que admita. En AArch64 puede ser de 4, 16 o 64 KiB, así que un programa que suponga 4096 falla en algunas máquinas. Lo correcto es preguntarlo con `sysconf(_SC_PAGESIZE)`.',
  falsosAmigos: [
    {
      palabra: 'page',
      idioma: 'en',
      aclaracion:
        'Se usa a menudo también para el trozo de memoria física. En este libro ese trozo es siempre un marco de página.',
    },
    {
      palabra: 'página de una base de datos',
      idioma: 'es',
      aclaracion:
        'Es el bloque que esa base de datos lee y escribe de una vez. No tiene por qué medir lo mismo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'marco-de-pagina',
      vinculo: 'se-distingue-de',
      explicacion: 'La página es lo que se guarda y el marco, el sitio de la RAM donde está ahora.',
    },
    {
      termino: 'espacio-de-direcciones',
      vinculo: 'parte-de',
      explicacion: 'Un espacio de 128 TiB son $2^{35}$ páginas de 4 KiB, casi todas sin usar.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-18-vm-paging', lugar: 'introducción y §18.1' },
    { recurso: '03-especificacion-2019-arm-mmu-guide-2020', lugar: '«Translation granule»' },
  ],
});
