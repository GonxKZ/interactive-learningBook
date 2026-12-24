import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'empalme',
  nombre: 'empalme',
  ingles: 'splice',
  variantes: ['splice', 'splicer', 'splicing', 'empalmar'],
  necesidad:
    'Un valor que representa al tipo `int` sirve para calcular y para comparar. Para declarar una variable hace falta `int`, y no un valor que lo represente.',
  definicion:
    'La construcción `[: r :]`, que pone en el código la cosa representada por el reflejo `r`. Puede ser un tipo, un campo, una función, una plantilla, un valor o un espacio de nombres.',
  frontera:
    'No pega texto. Designa una cosa concreta, y no vuelve a buscar su nombre ni a comprobar si se tiene permiso para usarla.',
  falsosAmigos: [
    {
      palabra: 'splice',
      idioma: 'en',
      aclaracion: 'En `std::list`, `splice` pasa nodos de una lista a otra. No tiene relación.',
    },
  ],
  lenguajes: {
    c: { como: 'No existe. `##` junta letras en el preprocesador, que es otra cosa.' },
    cpp: {
      como: 'Desde C++26. Delante lleva `typename` o `template` cuando el compilador no puede saber qué clase de cosa viene.',
      codigo: 'p.[:campo:] = 8;',
    },
    java: {
      como: 'Lo más parecido es usar un campo a través de su objeto `Field`, al ejecutar.',
      codigo: 'campo.set(p, 8)',
    },
    python: { como: 'Al ejecutar, con el nombre en un texto.', codigo: 'setattr(p, nombre, 8)' },
    rust: {
      como: 'Dentro de `quote!`, que es una biblioteca para macros, `#campo` pone lo que haya en esa variable. Son palabras sueltas del programa, todavía sin significado.',
      codigo: 'quote! { p.#campo = 8; }',
    },
    cuda: { como: 'Depende de la edición de C++ que admita el compilador de CUDA que se use.' },
  },
  vecinos: [
    {
      termino: 'reflexion-estatica',
      vinculo: 'parte-de',
      explicacion: 'Es el camino de vuelta, del valor al código.',
    },
    {
      termino: 'macro',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una macro pone palabras, que significan lo que toque en ese sitio. El empalme pone la cosa.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§7.5.9 y §9.2.9.9' },
    { recurso: '08-paper-2025-childers-p2996r13-reflection', lugar: '§4.2' },
  ],
});
