import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'copia-en-escritura',
  nombre: 'copia en escritura',
  ingles: 'copy-on-write',
  variantes: ['copia en escritura', 'copia al escribir', 'copy-on-write', 'copy on write', 'COW'],
  necesidad:
    '`fork` tiene que dejar dos procesos con los mismos datos y libres de cambiarlos por separado. Copiarlo todo en el momento es lento, y casi siempre inútil, porque el hijo suele borrar esa memoria enseguida para lanzar otro programa.',
  definicion:
    'Manera de dar una copia sin hacerla. Los dos usan los mismos [[marco-de-pagina|marcos]], sin permiso para escribir. Cuando uno escribe hay un [[fallo-de-pagina|fallo de página]], y en él se copia esa página, que pasa a ser solo suya.',
  frontera:
    'Quien escribe paga la copia y además el fallo. Si los dos acaban cambiándolo todo, sale más cara que haberlo copiado al principio. Y cuando solo queda un dueño, el fallo sigue ocurriendo pero ya no se copia nada.',
  falsosAmigos: [
    {
      palabra: 'copy-on-write',
      idioma: 'en',
      aclaracion:
        'Se llama igual a una técnica de estructuras de datos y de sistemas de archivos en la que nunca se escribe encima de lo que había. La idea se parece, y allí no intervienen ni la MMU ni los fallos de página.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-de-pagina',
      vinculo: 'se-implementa-con',
      explicacion: 'Sin el aviso de que alguien quiere escribir no habría un momento en el que copiar.',
    },
    {
      termino: 'proceso',
      vinculo: 'presupone',
      explicacion: 'Su uso más conocido es `fork`, que crea un proceso igual a otro.',
    },
  ],
  citas: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§5.3' },
    { recurso: '03-guia_curso-2024-mit-6.1810-cow', lugar: 'introducción' },
    { recurso: '03-libro-2023-ostep-23-vm-complete', lugar: '§23.1, p. 8' },
  ],
});
