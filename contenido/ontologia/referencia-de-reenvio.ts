import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'referencia-de-reenvio',
  nombre: 'referencia de reenvío',
  ingles: 'forwarding reference',
  variantes: ['referencias de reenvío', 'universal reference', 'referencia universal'],
  necesidad:
    'Una función que solo pasa sus argumentos a otra tiene que aceptar variables y temporales, y saber después cuál de los dos ha llegado.',
  definicion:
    'Un parámetro escrito `T&&` cuya `T` se deduce en la llamada, o un `auto&&`. Se liga a cualquier cosa. Si llega un [[lvalue]], `T` se deduce como una referencia, y si llega un [[rvalue]], como el tipo a secas.',
  frontera:
    'Hace falta que sea `T&&` exactamente. Con un `const`, con un `std::vector<T>&&` o con la `T` de una clase ya escrita es una [[referencia-a-rvalue|referencia a rvalue]], y no acepta variables.',
  falsosAmigos: [
    {
      palabra: '&&',
      idioma: 'es',
      aclaracion: 'Los mismos dos signos son otra cosa cuando el tipo está decidido.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No tiene referencias.' },
    cpp: {
      como: 'Un `T&&` en una plantilla de función, o `auto&&`.',
      codigo: 'template <typename T> void pasar(T&& x);',
    },
    java: { noExiste: 'A los métodos siempre les llega una copia de la referencia.' },
    python: { noExiste: 'Todos los argumentos llegan igual.' },
    rust: {
      noExiste: 'Un parámetro de tipo `T` ya acepta un valor o un préstamo, y quien llama dice cuál es.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'referencia-a-rvalue',
      vinculo: 'se-distingue-de',
      explicacion: 'Se escriben igual, y esta solo se liga a rvalues.',
    },
    {
      termino: 'deduccion-de-argumentos-de-plantilla',
      vinculo: 'presupone',
      explicacion: 'Sin deducir `T` no hay nada que averiguar.',
    },
  ],
  citas: [
    { recurso: '08-spec-2026-eel-temp-deduct-call', lugar: 'párr. 3' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.10.3.2, párr. 3' },
  ],
});
