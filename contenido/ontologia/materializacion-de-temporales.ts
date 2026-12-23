import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'materializacion-de-temporales',
  nombre: 'materialización de temporales',
  ingles: 'temporary materialization conversion',
  variantes: [
    'materialización',
    'materializar un temporal',
    'materialización del temporal',
    'temporary materialization',
  ],
  necesidad: 'Un `42` no está en ningún sitio, y una referencia tiene que ligarse a algo que esté en alguno.',
  definicion:
    'Conversión que hace de un [[prvalue]] un [[xvalue]] del mismo tipo. Crea un objeto temporal, le da ese valor y deja una expresión que lo designa.',
  frontera:
    'Ocurre cuando hace falta un objeto y no antes. En `T a = crear();` el objeto que se necesita es `a`, y no aparece ningún temporal. Así es desde C++17.',
  falsosAmigos: [
    {
      palabra: 'reservar memoria',
      idioma: 'es',
      aclaracion:
        'El temporal suele ir a la pila, y si nadie lo mira el compilador puede dejarlo en un registro o quitarlo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'prvalue', vinculo: 'presupone', explicacion: 'Es de donde se parte.' },
    { termino: 'xvalue', vinculo: 'presupone', explicacion: 'Es lo que queda después.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.7, párr. 2, y §7.3.5' }],
});
