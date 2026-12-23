import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'planificacion-de-instrucciones',
  nombre: 'planificación de instrucciones',
  ingles: 'instruction scheduling',
  variantes: ['instruction scheduler', 'planificar instrucciones'],
  necesidad:
    'Muchas instrucciones se pueden cambiar de sitio sin que cambie el resultado. En unos órdenes el procesador espera menos, y en otros hacen falta menos registros.',
  definicion:
    'La parte de un [[compilador]] que decide en qué orden se escriben las [[instruccion|instrucciones]]. Puede mover una mientras no se adelante a otra de la que lee un valor ni pise uno que alguien necesita.',
  frontera:
    'Un procesador con ejecución fuera de orden vuelve a ordenar lo que le llega, pero solo ve unas decenas o cientos de instrucciones y no puede quitar las cargas y las escrituras que se hayan añadido por falta de registros.',
  falsosAmigos: [
    {
      palabra: 'scheduler',
      idioma: 'en',
      aclaracion:
        'A secas suele ser el planificador del sistema operativo, que reparte el procesador entre los procesos. No tiene nada que ver con este.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'presupone',
      explicacion: 'Si toda instrucción tardara lo mismo, el orden casi no importaría.',
    },
    {
      termino: 'ejecucion-fuera-de-orden',
      vinculo: 'se-distingue-de',
      explicacion: 'Una la hace el compilador una sola vez, y la otra, el procesador en cada ejecución.',
    },
    {
      termino: 'asignacion-de-registros',
      vinculo: 'se-distingue-de',
      explicacion:
        'Se estorban. Adelantar una carga alarga la vida de su valor y ocupa un registro más tiempo.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-llvm-target-independent-code-generator',
      lugar: '«The high-level design of the code generator»',
    },
  ],
});
