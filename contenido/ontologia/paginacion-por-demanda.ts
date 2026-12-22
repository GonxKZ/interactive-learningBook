import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paginacion-por-demanda',
  nombre: 'paginación por demanda',
  ingles: 'demand paging',
  variantes: ['paginación por demanda', 'paginación bajo demanda', 'demand paging', 'a demanda'],
  necesidad:
    'Los programas piden mucha más memoria de la que tocan y traen mucho más código del que ejecutan. Prepararlo todo al principio gastaría tiempo y RAM en páginas que nadie va a usar.',
  definicion:
    'Manera de repartir la memoria en la que cada [[pagina|página]] recibe su [[marco-de-pagina|marco]] la primera vez que se toca, dentro del [[fallo-de-pagina|fallo de página]] que provoca ese primer acceso. Hasta entonces el núcleo del sistema operativo solo tiene apuntado que esas direcciones son del proceso.',
  frontera:
    'No abarata cada página. La encarece un poco, porque añade un fallo, y sale a cuenta por las que nunca se tocan. Un programa puede renunciar a ella para una región con `MAP_POPULATE` o con `mlock`.',
  falsosAmigos: [
    {
      palabra: 'demand paging',
      idioma: 'en',
      aclaracion:
        'Algunos libros usan el nombre solo para traer páginas de un archivo o del espacio de intercambio. A la memoria sin archivo la llaman *demand zeroing*, «ceros a demanda». El mecanismo es el mismo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-de-pagina',
      vinculo: 'se-implementa-con',
      explicacion: 'El fallo es el aviso de que ha llegado el momento de poner el marco.',
    },
    {
      termino: 'copia-en-escritura',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una retrasa el momento de dar un marco y la otra, el de copiar uno que ya se está usando.',
    },
  ],
  citas: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§5.1 y §5.4' },
    { recurso: '03-libro-2023-ostep-23-vm-complete', lugar: '§23.1, p. 7' },
  ],
});
