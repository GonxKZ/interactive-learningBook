import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estacion-de-reserva',
  nombre: 'estación de reserva',
  ingles: 'reservation station',
  variantes: ['estaciones de reserva', 'reservation stations'],
  necesidad:
    'Si una instrucción espera sus datos dentro de la unidad que la va a ejecutar, la unidad está parada y no deja pasar a otra que ya los tiene. Hacía falta un sitio donde esperar al lado de la unidad sin ocuparla.',
  definicion:
    'Hueco en el que espera una instrucción ya decodificada hasta que tiene sus operandos. Guarda la operación y, por cada operando, el valor o la etiqueta de quien lo va a producir. La que primero se completa ocupa la unidad.',
  frontera:
    'En la máquina de 1967 cada estación pertenecía a una unidad y copiaba los valores. En muchos núcleos actuales la espera se hace en planificadores que sirven a varias unidades y guardan solo números de registro, pero se les sigue llamando así.',
  falsosAmigos: [
    {
      palabra: 'reserva',
      idioma: 'es',
      aclaracion:
        'No reserva memoria ni un turno en la unidad. Es la instrucción la que ocupa la estación, y empieza a ejecutarse cuando tiene todo, no cuando le llega la vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'renombrado-de-registros',
      vinculo: 'se-distingue-de',
      explicacion:
        'El renombrado decide de quién espera cada instrucción sus operandos; la estación es donde los espera.',
    },
    {
      termino: 'dependencia-verdadera',
      vinculo: 'presupone',
      explicacion: 'Lo que se espera en ella son los datos de las dependencias verdaderas.',
    },
  ],
  citas: [{ recurso: 'tomasulo-1967-multiple-arithmetic-units', lugar: 'págs. 29 a 31' }],
});
