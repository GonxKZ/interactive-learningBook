import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comportamiento-no-especificado',
  nombre: 'comportamiento no especificado',
  ingles: 'unspecified behavior',
  variantes: ['unspecified behavior', 'no especificado'],
  necesidad:
    'Los argumentos de una llamada se pueden calcular del primero al último o al revés, y a cada máquina le viene mejor una cosa. La norma deja elegir para no estorbar.',
  definicion:
    'El que puede ser de varias maneras según la norma, sin que nadie esté obligado a decir cuál toca en cada caso.',
  frontera:
    'La elección puede cambiar de una línea a otra del mismo programa. Lo que no puede es salirse de las posibilidades que se dan.',
  falsosAmigos: [
    {
      palabra: 'comportamiento indefinido',
      idioma: 'es',
      aclaracion: 'Suenan casi igual y prometen cosas muy distintas. El indefinido no promete ninguna.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El anexo J.1 de C23 junta 63 casos.',
      codigo: 'f(uno(), dos())',
    },
    cpp: { como: 'Hay una lista parecida, y desde 2017 algunos órdenes están fijados.' },
    java: { como: 'El orden de evaluación está dicho entero, de izquierda a derecha.' },
    python: { como: 'También va de izquierda a derecha, y está escrito en la referencia.' },
    rust: {
      como: 'No se dice en qué orden quedan en la memoria los campos de una `struct`, si no se pide el de C.',
      codigo: '#[repr(C)]',
    },
    cuda: { como: 'El de C++, y además no se dice en qué orden avanzan los hilos de una tarjeta.' },
  },
  vecinos: [
    {
      termino: 'comportamiento-definido-por-la-implementacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Ese también se elige, y además hay que contar en el manual lo que se ha elegido.',
    },
  ],
  citas: [{ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.5.4' }],
});
