import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'renombrado-de-registros',
  nombre: 'renombrado de registros',
  ingles: 'register renaming',
  variantes: ['renombrar registros', 'tabla de renombrado', 'register alias table', 'RAT'],
  necesidad:
    'Una ISA tiene pocos registros y los programas los reutilizan sin parar. Instrucciones que no se pasan ningún dato acababan esperándose solo porque usaban el mismo nombre.',
  definicion:
    'Técnica por la que el núcleo da un [[registro-fisico|registro físico]] nuevo a cada instrucción que escribe un registro, y apunta en una tabla en cuál está ahora el valor de cada nombre. Las instrucciones posteriores leen de la tabla de dónde tienen que coger sus operandos.',
  frontera:
    'Quita las antidependencias y las dependencias de salida entre registros. No quita las verdaderas ni acelera una cadena de instrucciones en la que cada una usa el resultado de la anterior. Tampoco se ocupa de la memoria, donde dos direcciones solo se pueden comparar cuando se conocen.',
  falsosAmigos: [
    {
      palabra: 'asignación de registros',
      idioma: 'es',
      aclaracion:
        'La asignación de registros la hace el compilador, que elige entre los nombres de la ISA al compilar. El renombrado lo hace el procesador, mientras ejecuta, con registros que el compilador no ve.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-arquitectonico',
      vinculo: 'presupone',
      explicacion: 'Son los nombres que se cambian.',
    },
    {
      termino: 'registro-fisico',
      vinculo: 'se-implementa-con',
      explicacion: 'Son los sitios que se reparten.',
    },
    {
      termino: 'estacion-de-reserva',
      vinculo: 'se-distingue-de',
      explicacion:
        'En la máquina de Tomasulo, el nombre nuevo de un resultado era el de la estación que lo iba a producir. Hoy suele ser el número de un registro físico.',
    },
  ],
  citas: [
    { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diap. 6' },
    { recurso: 'tomasulo-1967-multiple-arithmetic-units', lugar: 'págs. 30 y 31' },
  ],
});
