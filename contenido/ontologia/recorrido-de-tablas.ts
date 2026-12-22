import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recorrido-de-tablas',
  nombre: 'recorrido de tablas',
  ingles: 'page walk',
  variantes: [
    'recorridos de tablas',
    'page walk',
    'page walks',
    'page table walk',
    'recorrido de la tabla de páginas',
  ],
  necesidad:
    'Encontrar un marco cuesta varias lecturas de memoria, una detrás de otra. Hace falta un nombre para todas juntas, porque es lo que se intenta evitar.',
  definicion:
    'Bajada por la [[tabla-de-paginas|tabla de páginas]] de un proceso, desde la primera tabla hasta la [[entrada-de-tabla-de-paginas|entrada]] que lleva al marco. En cada piso se lee una entrada, y esa entrada dice dónde está la tabla siguiente.',
  frontera:
    'En x86-64 y en AArch64 lo hace la [[mmu|MMU]] sola. Ha habido procesadores en los que lo hacía el sistema operativo, atendiendo una excepción. El propio núcleo del sistema operativo también recorre las tablas, con código, cuando quiere cambiarlas.',
  falsosAmigos: [
    {
      palabra: 'fallo de página',
      idioma: 'es',
      aclaracion: 'Un recorrido no es un fallo. Casi todos acaban bien y el programa no se entera.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tabla-de-paginas',
      vinculo: 'presupone',
      explicacion: 'El número de lecturas es el número de pisos del árbol.',
    },
    {
      termino: 'mmu',
      vinculo: 'se-implementa-con',
      explicacion: 'La MMU tiene un circuito que hace las lecturas y comprueba los permisos por el camino.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.5.4' },
    { recurso: '03-especificacion-2021-riscv-priv', lugar: '§4.3.2' },
  ],
});
