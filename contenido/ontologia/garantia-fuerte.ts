import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'garantia-fuerte',
  nombre: 'garantía fuerte',
  ingles: 'strong exception guarantee',
  variantes: ['strong guarantee', 'todo o nada', 'garantía fuerte ante excepciones'],
  necesidad:
    'Meter una partícula son dos pasos, y falla el segundo. Si los datos quedan bien y no se sabe si la partícula está o no, el que atiende el error no sabe si volver a intentarlo.',
  definicion:
    'Promesa de que la operación termina bien o deja todo como estaba antes de empezar. Incluye la [[garantia-basica|garantía básica]].',
  frontera:
    'Habla de los datos del programa. Lo que ya se ha escrito en un disco o enviado por la red no vuelve solo. Y no es gratis. Suele hacer falta preparar el resultado aparte, con sitio para los dos a la vez, así que no conviene exigirla en todas partes.',
  falsosAmigos: [
    {
      palabra: 'garantía',
      idioma: 'es',
      aclaracion:
        'El fabricante de un coche responde de su garantía. La de una función es la palabra de quien la escribe, y el lenguaje no la comprueba.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Sin excepciones se habla de lo mismo con otras palabras, cómo quedan los datos cuando la función devuelve un error.',
    },
    cpp: {
      como: 'La da `push_back`, salvo si mover un elemento puede lanzar y no se puede copiar. Se consigue preparando una copia y cambiándola por el original al final.',
      codigo: 'Lote copia{lote};\ncopia.meter(p);\nlote.intercambiar(copia);',
    },
    java: {
      como: 'No tiene un nombre propio en la documentación, y la pregunta es la misma para cualquier método que pueda lanzar.',
    },
    python: { como: 'La pregunta es la misma, y las respuestas casi nunca están escritas.' },
    rust: {
      como: 'No tiene un nombre fijo. Se consigue igual, preparando el valor nuevo y poniéndolo al final con `std::mem::swap` o con una asignación.',
    },
    cuda: {
      noExiste:
        'En la GPU no hay excepciones. En las llamadas desde la CPU, la pregunta se hace con el código de error.',
    },
  },
  vecinos: [
    {
      termino: 'garantia-basica',
      vinculo: 'se-distingue-de',
      explicacion: 'La fuerte promete además que los valores son los de antes.',
    },
    {
      termino: 'garantia-sin-fallo',
      vinculo: 'presupone',
      explicacion: 'El último paso, el que hace visible el cambio, no puede fallar.',
    },
  ],
  citas: [
    { recurso: '07-paper-2001-stroustrup-exception-safety', lugar: '§2, p. 2, y §3.3, pp. 8 a 11' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§24.2.2.2, párr. 66' },
  ],
});
