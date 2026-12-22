import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'entrada-de-tabla-de-paginas',
  nombre: 'entrada de tabla de páginas',
  ingles: 'page table entry',
  variantes: ['entradas de tabla de páginas', 'entradas de tablas de páginas', 'page table entry', 'PTE'],
  necesidad:
    'El número de marco no basta. También hay que saber si la página está, qué se puede hacer con ella y si alguien la ha tocado, y todo tiene que caber en lo que el procesador lee de una vez.',
  definicion:
    'Una línea de una [[tabla-de-paginas|tabla de páginas]]. Guarda la dirección física del [[marco-de-pagina|marco]] al que lleva y, en los bits que esa dirección no usa, si vale, los permisos y si se ha usado. En x86-64 ocupa 8 bytes.',
  frontera:
    'Solo las del último piso llevan a una página del programa. Las demás llevan a otra tabla. Si el bit de presente está a cero, el procesador no mira el resto, y el sistema operativo puede guardar ahí lo que quiera.',
  falsosAmigos: [
    {
      palabra: 'PTE',
      idioma: 'en',
      aclaracion:
        'En el código de Linux es también el nombre de la última tabla entera, porque al principio solo había una.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tabla-de-paginas',
      vinculo: 'parte-de',
      explicacion:
        'Su posición en la tabla son nueve bits de la dirección virtual. Por eso no hace falta apuntar de qué página es.',
    },
    {
      termino: 'marco-de-pagina',
      vinculo: 'presupone',
      explicacion: 'Lo principal que guarda es un número de marco.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: 'tabla 5-20' },
    { recurso: '03-especificacion-2021-riscv-priv', lugar: '§4.3.1' },
    { recurso: '03-libro-2023-ostep-18-vm-paging', lugar: '§18.3' },
  ],
});
