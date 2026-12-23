import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'if-constexpr',
  nombre: 'if constexpr',
  ingles: 'constexpr if',
  variantes: ['constexpr if'],
  necesidad:
    'En un `if` corriente las dos ramas tienen que compilar, y en una plantilla hay ramas que solo tienen sentido para algunos tipos.',
  definicion:
    'Un `if` cuya condición se calcula al compilar. La rama que no toca se descarta, y dentro de una plantilla eso quiere decir que no se rellena.',
  frontera:
    'Fuera de una plantilla la rama descartada se comprueba entera. Y dentro, lo que no depende de los parámetros se comprueba también.',
  falsosAmigos: [
    {
      palabra: '#if',
      idioma: 'es',
      aclaracion:
        'Lo resuelve el preprocesador, que no sabe nada de tipos, y lo que descarta ni siquiera tiene que ser C++.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Lo más parecido es `#if`, que no puede preguntar por tipos.' },
    cpp: { como: 'Desde C++17.', codigo: 'if constexpr (std::is_integral_v<T>) …' },
    java: { noExiste: 'Un genérico se compila una sola vez.' },
    python: { noExiste: 'Todo se decide al ejecutar.' },
    rust: { noExiste: 'No se puede escoger código según el tipo dentro de una función genérica.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'rasgo-de-tipo', vinculo: 'presupone', explicacion: 'Es lo que se suele poner de condición.' },
    {
      termino: 'sfinae',
      vinculo: 'alternativa-a',
      explicacion: 'Hace en una función lo que antes pedía varias.',
    },
  ],
  citas: [
    { recurso: '08-spec-2026-eel-stmt-if', lugar: 'párr. 2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§8.5.2, párr. 2' },
  ],
});
