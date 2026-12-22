import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tlb',
  nombre: 'TLB',
  ingles: 'translation lookaside buffer',
  variantes: [
    'TLB',
    'TLBs',
    'translation lookaside buffer',
    'caché de traducciones',
    'búfer de traducciones',
  ],
  necesidad:
    'Traducir una dirección con tablas de cuatro niveles obliga a leer la memoria cuatro veces antes de leer el dato. Un programa que lo hiciera en cada acceso iría varias veces más despacio.',
  definicion:
    'Caché pequeña que lleva dentro cada [[nucleo-de-procesador|núcleo]] y que guarda las últimas traducciones que ha hecho: para cada [[pagina|página]], en qué [[marco-de-pagina|marco]] está y qué se puede hacer con ella. Si la traducción está ahí, no hace falta el [[recorrido-de-tablas|recorrido de las tablas]].',
  frontera:
    'Guarda traducciones y permisos, nunca los datos de la página. Un dato puede estar en la caché L1 y su traducción faltar en la TLB, o al revés. Tampoco se entera sola de que una tabla ha cambiado. Tiene que avisarla el sistema operativo.',
  falsosAmigos: [
    {
      palabra: 'fallo de TLB',
      idioma: 'es',
      aclaracion:
        'Se parece a «fallo de página» y es otra cosa. En un fallo de TLB la traducción existe y está en las tablas, y en x86-64 la trae el propio procesador sin avisar a nadie. En un fallo de página la tabla no tiene esa traducción, o no permite el acceso, y tiene que intervenir el sistema operativo.',
    },
    {
      palabra: 'buffer',
      idioma: 'en',
      aclaracion:
        'Aquí no es un sitio de paso donde los datos esperan turno. En el Manchester de los años sesenta llamaban *lookaside buffer* a lo que hoy llamamos caché, y el nombre se quedó en estas siglas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'es-un',
      explicacion:
        'Funciona como cualquier otra caché, con aciertos, fallos y reemplazo. Lo que guarda son traducciones en lugar de líneas de datos.',
    },
    {
      termino: 'mmu',
      vinculo: 'parte-de',
      explicacion: 'Es lo primero que consulta la MMU. Solo si no encuentra la página recorre las tablas.',
    },
    {
      termino: 'tabla-de-paginas',
      vinculo: 'se-distingue-de',
      explicacion:
        'La tabla está en la memoria, la escribe el sistema operativo y está completa. La TLB está en el procesador y tiene copia de unas pocas entradas.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-19-vm-tlbs', lugar: 'introducción y §19.1' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.10.2' },
  ],
});
