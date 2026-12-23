import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'despacho-estatico',
  nombre: 'despacho estático',
  ingles: 'static dispatch',
  variantes: ['enlace temprano', 'ligadura estática', 'static dispatch', 'early binding'],
  necesidad:
    'La mayoría de las llamadas van siempre a la misma función. Preguntar en cada una sería perder el tiempo.',
  definicion: 'Elegir al compilar qué función se ejecuta, según los tipos que están escritos en el programa.',
  frontera:
    'Que sea estático no quiere decir que haya una sola función. Con sobrecargas o plantillas puede haber muchas, y el compilador elige en cada llamada.',
  falsosAmigos: [
    {
      palabra: 'función `static`',
      idioma: 'es',
      aclaracion: 'La que no necesita un objeto, o la que no se ve desde otro archivo. Es otra cosa.',
    },
  ],
  lenguajes: {
    c: { como: 'Todas las llamadas por su nombre.', codigo: 'valor_de_numero(n)' },
    cpp: {
      como: 'Las funciones que no son virtuales, y las virtuales cuando se sabe la clase.',
      codigo: 'dos.Numero::valor()',
    },
    java: { como: 'Los métodos `static`, `private` y `final`.', codigo: 'Math.sqrt(x)' },
    python: { noExiste: 'Todo se busca al ejecutar.' },
    rust: { como: 'Es lo normal, también con genéricos.', codigo: 'fn f<N: Nodo>(n: &N)' },
    cuda: { como: 'Es lo habitual en el código de la GPU.' },
  },
  vecinos: [
    {
      termino: 'despacho-dinamico',
      vinculo: 'se-distingue-de',
      explicacion: 'El que se decide al ejecutar.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.3, párr. 10' }],
});
