import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-paginas',
  nombre: 'tabla de páginas',
  ingles: 'page table',
  variantes: ['tablas de páginas', 'page table', 'page tables'],
  necesidad:
    'Una página puede estar en cualquier marco. En alguna parte tiene que estar apuntado en cuál, y el procesador tiene que saber leerlo.',
  definicion:
    'Estructura que dice en qué [[marco-de-pagina|marco]] está cada [[pagina|página]] de un [[espacio-de-direcciones|espacio de direcciones]] y qué se puede hacer con ella. La escribe el sistema operativo y la lee la [[mmu|MMU]]. Hoy se guarda casi siempre como un árbol, en trozos de una página.',
  frontera:
    'Se usa la misma palabra para dos cosas, el árbol entero de un proceso y cada uno de sus trozos. En x86-64, además, «PT» es el nombre propio de los trozos del último piso. En este libro, «la tabla de páginas de un proceso» es el árbol, y «una tabla», un trozo.',
  falsosAmigos: [
    {
      palabra: 'tabla',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con la caché de traducciones, la TLB, que guarda copias de algunas entradas y también se dibuja como una tabla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'entrada-de-tabla-de-paginas',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada trozo es un array de entradas, 512 en x86-64 con páginas de 4 KiB.',
    },
    {
      termino: 'mmu',
      vinculo: 'se-distingue-de',
      explicacion: 'La tabla está en la RAM y es un dato. La MMU es el circuito que la lee.',
    },
    {
      termino: 'memoria-virtual',
      vinculo: 'parte-de',
      explicacion: 'Es donde está escrito el espacio de cada proceso.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-18-vm-paging', lugar: '§18.1 y §18.3' },
    { recurso: '03-especificacion-2025-linux-page-tables', lugar: '«Page Tables»' },
  ],
});
