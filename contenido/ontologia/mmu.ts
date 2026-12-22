import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mmu',
  nombre: 'MMU',
  ingles: 'memory management unit',
  variantes: ['MMU', 'unidad de gestión de memoria', 'memory management unit'],
  necesidad:
    'Si la traducción la hiciera el programa, podría saltársela, y si la hiciera el sistema operativo, habría que entrar en él en cada lectura. Tiene que hacerla el procesador.',
  definicion:
    'Parte del procesador que recibe cada [[direccion-virtual|dirección virtual]], comprueba si el acceso está permitido y la cambia por una [[direccion-fisica|dirección física]] con los datos que ha dejado preparados el sistema operativo. Si no puede, lanza una [[excepcion-del-procesador|excepción del procesador]].',
  frontera:
    'La MMU no decide nada. No sabe por qué falta una página ni a quién echar cuando la RAM se llena. Eso lo decide el sistema operativo, que es quien escribe las tablas. Muchos microcontroladores no tienen MMU. Algunos tienen una MPU, que comprueba permisos y no traduce.',
  falsosAmigos: [
    {
      palabra: 'gestión de memoria',
      idioma: 'es',
      aclaracion:
        'También se llama así a lo que hacen `malloc`, un recolector de basura o el propio sistema operativo. La MMU no reparte memoria. Traduce direcciones y comprueba permisos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-virtual',
      vinculo: 'parte-de',
      explicacion:
        'Es la mitad de hardware del mecanismo. La otra mitad son las tablas que escribe el núcleo.',
    },
    {
      termino: 'iommu',
      vinculo: 'se-distingue-de',
      explicacion:
        'El IOMMU hace un trabajo parecido con las direcciones que usan los dispositivos, que no pasan por la MMU del procesador.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-15-vm-mechanism', lugar: '§15.3' },
    { recurso: '03-especificacion-2025-linux-page-tables', lugar: '«MMU, TLB, and Page Faults»' },
  ],
});
