import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'garantia-sin-fallo',
  nombre: 'garantía de no lanzar',
  ingles: 'nothrow guarantee',
  variantes: ['nothrow guarantee', 'no-throw guarantee', 'garantía sin fallo', 'sin fallo'],
  necesidad:
    'Para deshacer algo a medias hay que ejecutar más código, y ese código también podría fallar. Sin unas pocas operaciones que no fallen nunca no se puede construir ninguna de las otras promesas.',
  definicion: 'Promesa de que la operación siempre termina bien y no lanza ninguna excepción.',
  frontera:
    'En C++ se escribe con `noexcept`. El compilador no comprueba que sea verdad, y si sale una excepción de una función así, el programa termina. Un destructor tiene esta promesa por omisión.',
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
      como: 'La dan `swap`, `pop_back`, `clear` y los destructores. Intercambiar dos vectores cambia de sitio sus punteros y no pide memoria.',
      codigo: 'void intercambiar(Lote& otro) noexcept;',
    },
    java: {
      como: 'No tiene un nombre propio en la documentación, y la pregunta es la misma para cualquier método que pueda lanzar.',
    },
    python: { como: 'La pregunta es la misma, y las respuestas casi nunca están escritas.' },
    rust: {
      como: 'No se declara en la firma. La documentación de cada función dice cuándo puede entrar en pánico.',
    },
    cuda: {
      noExiste:
        'En la GPU no hay excepciones. En las llamadas desde la CPU, la pregunta se hace con el código de error.',
    },
  },
  vecinos: [
    {
      termino: 'garantia-fuerte',
      vinculo: 'se-distingue-de',
      explicacion: 'La fuerte admite que la operación falle, y promete que entonces no habrá cambiado nada.',
    },
  ],
  citas: [
    { recurso: '07-paper-2001-stroustrup-exception-safety', lugar: '§2, p. 2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§24.2.2.2, párr. 66' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§14.5' },
  ],
});
