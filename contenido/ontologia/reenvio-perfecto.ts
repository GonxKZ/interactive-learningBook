import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reenvio-perfecto',
  nombre: 'reenvío perfecto',
  ingles: 'perfect forwarding',
  variantes: ['reenviar un argumento', 'reenviar los argumentos'],
  necesidad:
    'Al pasar por una función intermedia, un temporal se convierte en una variable con nombre, y la función siguiente lo copia en lugar de vaciarlo.',
  definicion:
    'Recibir cada argumento por [[referencia-de-reenvio|referencia de reenvío]] y entregarlo con `std::forward<T>`, para que llegue con el mismo tipo y la misma [[categoria-de-valor|categoría]] con que entró.',
  frontera:
    'Lo de «perfecto» tiene excepciones. Unas llaves, un 0 que hace de puntero nulo, una función con varias versiones o un campo de bits no pasan, y un objeto que se construía en su sitio necesita una mudanza.',
  falsosAmigos: [
    {
      palabra: 'forward',
      idioma: 'en',
      aclaracion: 'No envía nada a ninguna parte. Es una conversión de tipo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Un argumento es siempre una copia.' },
    cpp: {
      como: 'Con `T&&` y `std::forward`.',
      codigo: 'template <typename T>\nvoid pasar(T&& x) { otra(std::forward<T>(x)); }',
    },
    java: {
      noExiste: 'No hace falta. Al método le llega una copia de la referencia, y el objeto es el mismo.',
    },
    python: { noExiste: 'No hace falta. A la función le llega el mismo objeto.' },
    rust: { noExiste: 'No hace falta. Pasar un valor a otra función ya es entregarlo.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'referencia-de-reenvio',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la mitad de la receta.',
    },
    {
      termino: 'semantica-de-movimiento',
      vinculo: 'presupone',
      explicacion: 'Sin mover, daría igual qué ha llegado.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-eel-forward', lugar: 'párrs. 1 a 4' },
    { recurso: '07-paper-2006-n2027-rvalue-references', lugar: '«Perfect Forwarding»' },
  ],
});
