import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especializacion-parcial',
  nombre: 'especialización parcial',
  ingles: 'partial specialization',
  variantes: ['especializaciones parciales'],
  necesidad:
    'Se quiere una versión aparte para todos los punteros, o para todas las parejas de dos iguales, y son infinitos tipos.',
  definicion:
    'Una versión de una plantilla de clase para los argumentos que encajen en un patrón, como `Tipo<T*>`. Sigue siendo una plantilla, y si encajan varias se usa la más particular.',
  frontera:
    'Solo la tienen las plantillas de clase y las de variable. Con las funciones se consigue algo parecido escribiendo otra plantilla con el mismo nombre.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No tiene plantillas.' },
    cpp: {
      como: 'De plantillas de clase y de variable.',
      codigo: 'template <typename T>\nstruct Tipo<T*> { … };',
    },
    java: { noExiste: 'Una clase genérica se compila una sola vez, para todos.' },
    python: { noExiste: 'No tiene plantillas.' },
    rust: {
      como: 'Lo más cercano es un `impl` para una familia de tipos, como `impl<T> Rasgo for Vec<T>`, y dos no pueden valer para el mismo.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'especializacion-explicita',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella no deja ningún hueco.',
    },
    {
      termino: 'orden-parcial-de-plantillas',
      vinculo: 'presupone',
      explicacion: 'Con él se elige entre varias.',
    },
  ],
  citas: [
    { recurso: '08-spec-2026-eel-temp-spec-partial', lugar: '[temp.spec.partial.match], párr. 1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.6' },
  ],
});
