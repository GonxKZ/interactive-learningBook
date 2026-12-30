import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'traduccion-anidada',
  nombre: 'Traducción anidada',
  ingles: 'nested paging',
  variantes: [
    'traducción anidada',
    'traducciones anidadas',
    'nested paging',
    'extended page tables',
    'nested page tables',
  ],
  necesidad:
    'Una MMU que solo sabe recorrer un juego de tablas obliga al hipervisor a vigilar cada cambio que hace el invitado en las suyas.',
  definicion:
    'Que la [[mmu|MMU]] traduzca dos veces seguidas en cada acceso, primero con las [[tabla-de-paginas|tablas]] del invitado, de dirección virtual a «física», y después con las del [[hipervisor|hipervisor]], de «física» a máquina. En la [[tlb|TLB]] se guarda el resultado de las dos.',
  frontera:
    'La segunda traducción se aplica también a las direcciones de las propias tablas del invitado. Con cuatro niveles en cada lado, un [[recorrido-de-tablas|recorrido]] sin nada guardado son 24 lecturas y no 8.',
  falsosAmigos: [
    {
      palabra: 'virtualización anidada',
      idioma: 'es',
      aclaracion:
        'Es ejecutar un hipervisor dentro de una máquina virtual. La traducción anidada hace falta ya con un solo hipervisor.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recorrido-de-tablas',
      vinculo: 'presupone',
      explicacion:
        'Es un recorrido en el que cada paso necesita otro recorrido entero para saber dónde está la tabla.',
    },
    {
      termino: 'pagina-enorme',
      vinculo: 'se-distingue-de',
      explicacion:
        'Quita niveles, y aquí cada nivel que se quita se ahorra varias veces. Por eso rinde más dentro de una máquina virtual.',
    },
    {
      termino: 'maquina-virtual-de-sistema',
      vinculo: 'parte-de',
      explicacion: 'Le da una memoria «física» que empieza en cero, como la de un ordenador de verdad.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2017-intel-5level-wp', lugar: '§1.3, pág. 14' },
    { recurso: '03-paper-2010-barr-pwc-2010', lugar: '§8' },
  ],
});
