import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'forma-ssa',
  nombre: 'forma SSA',
  ingles: 'static single assignment form',
  variantes: ['SSA', 'static single assignment', 'asignación única estática'],
  necesidad:
    'Una misma variable guarda valores distintos en momentos distintos, y para cambiar una lectura por un valor hay que averiguar cuál de las asignaciones ha llegado hasta ella.',
  definicion:
    'Un programa está en forma SSA cuando cada nombre se asigna en una sola instrucción de su texto. Donde se juntan caminos con valores distintos, una función φ elige uno y le da un nombre nuevo.',
  frontera:
    'La asignación es única en el texto y no en la ejecución. Dentro de un bucle, el mismo nombre recibe un valor en cada vuelta. Lo que está en memoria queda fuera, porque dos punteros pueden llevar al mismo sitio y un cambio de nombres no lo ve.',
  falsosAmigos: [
    {
      palabra: 'constante',
      idioma: 'es',
      aclaracion:
        'Una variable `const` de C o `final` de Java tampoco se puede volver a asignar, pero lo decide quien escribe. La forma SSA la construye el compilador para todas las variables, cambien o no.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'representacion-intermedia',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es una propiedad que puede tener una representación intermedia, y muchas la tienen solo durante parte de la compilación.',
    },
    {
      termino: 'funcion-phi',
      vinculo: 'se-implementa-con',
      explicacion:
        'Sin φ, solo un programa sin uniones podría tener un nombre por asignación. Los parámetros de bloque hacen el mismo papel.',
    },
    {
      termino: 'renombrado-de-registros',
      vinculo: 'se-distingue-de',
      explicacion:
        'El procesador también estrena un registro físico en cada escritura, pero lo hace mientras ejecuta y sin ver el programa entero.',
    },
  ],
  citas: [
    { recurso: '06-2015-rastello-et-al-static-single-assignment-book', lugar: '§1.1, p. 6' },
    { recurso: '06-1991-cytron-et-al-efficiently-computing-ssa', lugar: 'p. 459' },
  ],
});
