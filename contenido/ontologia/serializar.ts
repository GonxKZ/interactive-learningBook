import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'serializar',
  nombre: 'serializar',
  ingles: 'serialize',
  variantes: [
    'serializa',
    'serializado',
    'serializada',
    'serialización',
    'deserializar',
    'deserialización',
    'serialization',
  ],
  necesidad:
    'Un dato vive en la memoria de un proceso, repartido en varios sitios y colocado como quiso el compilador. Un cable y un archivo solo admiten una fila de bytes.',
  definicion:
    'Escribir un dato como una fila de bytes con la que otro programa, quizá en otra máquina y con otro lenguaje, pueda volver a tenerlo. La vuelta se llama deserializar.',
  frontera:
    'No es copiar la memoria tal como está. Eso solo sirve si el que lee tiene el mismo programa y la misma clase de máquina. Tampoco es comprimir ni cifrar, que trabajan con los bytes que salen de aquí.',
  falsosAmigos: [
    {
      palabra: 'serie',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con hacer las cosas de una en una. Es poner un dato en fila, un byte detrás de otro.',
    },
    {
      palabra: 'serializable',
      idioma: 'es',
      aclaracion:
        'En las bases de datos es una promesa sobre transacciones, que el resultado sea el de hacerlas de una en una.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'endianness',
      vinculo: 'presupone',
      explicacion: 'Quien escribe y quien lee tienen que ponerse de acuerdo en el orden de los bytes.',
    },
    {
      termino: 'relleno',
      vinculo: 'se-distingue-de',
      explicacion: 'El relleno está en la memoria para alinear, y un formato puede quitarlo o dejarlo.',
    },
  ],
  citas: [{ recurso: '16_esp_2026_flatbuffers_white_paper', lugar: '«Motivation»' }],
});
