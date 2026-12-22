import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algebra-de-boole',
  nombre: 'álgebra de Boole',
  ingles: 'Boolean algebra',
  variantes: ['álgebra booleana', 'Boolean algebra'],
  necesidad:
    'Quien proyectaba centralitas de relés dibujaba el circuito y lo simplificaba a ojo. Faltaba una manera de escribirlo como una fórmula, transformarla con reglas seguras y volver a dibujar el resultado.',
  definicion:
    'Cálculo con dos valores, 0 y 1, y tres operaciones: Y, O y NO. Sus leyes permiten cambiar una expresión por otra que da lo mismo en todos los casos.',
  frontera:
    'Las leyes hablan de valores y no de circuitos. Dos expresiones iguales pueden necesitar un número distinto de puertas y tardar tiempos distintos. En un programa hay otra diferencia: `a && b` de C no evalúa `b` si `a` es falso, así que cambiar el orden puede cambiar lo que hace el programa aunque el álgebra diga que da igual.',
  falsosAmigos: [
    {
      palabra: 'suma booleana',
      idioma: 'es',
      aclaracion:
        'Muchos libros escriben la O con un signo `+`, y entonces 1 + 1 es 1. En el artículo de Shannon de 1938 ese mismo signo quiere decir dos contactos en serie, porque para él el 1 es un circuito abierto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tabla-de-verdad',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una función tiene una sola tabla y muchas expresiones. El álgebra sirve para pasar de una expresión a otra sin cambiar la tabla.',
    },
    {
      termino: 'puerta-logica',
      vinculo: 'se-implementa-con',
      explicacion:
        'Cada operación de la expresión se puede hacer con una puerta, y cada hilo es un resultado intermedio.',
    },
  ],
  citas: [
    { recurso: 'shannon-1938-relay-switching', lugar: 'pp. 471 a 475' },
    { recurso: 'csapp3e-2014-waside-boolean', lugar: 'pp. 1 y 2' },
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.2, tabla 4.2' },
  ],
});
