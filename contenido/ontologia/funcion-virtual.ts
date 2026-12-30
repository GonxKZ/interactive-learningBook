import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-virtual',
  nombre: 'función virtual',
  ingles: 'virtual function',
  variantes: [
    'funciones virtuales',
    'método virtual',
    'métodos virtuales',
    'virtual function',
    'virtual functions',
  ],
  necesidad:
    'Quien calcula una expresión tiene un `Nodo` y no sabe si es un número o una suma. El objeto sí lo sabe, y hay que preguntárselo a él.',
  definicion:
    'Función miembro que las clases derivadas pueden cambiar por la suya. Al llamarla se ejecuta la versión de la clase del objeto, aunque se la llame por un puntero o una referencia a la base.',
  frontera:
    'La norma dice qué función se tiene que ejecutar y no cómo se busca. No siempre hay búsqueda. Si el compilador sabe la clase, llama directamente.',
  falsosAmigos: [
    {
      palabra: 'memoria virtual',
      idioma: 'es',
      aclaracion: 'Las direcciones que ve un programa. Solo comparten el adjetivo.',
    },
    {
      palabra: 'herencia virtual',
      idioma: 'es',
      aclaracion: 'Usa la misma palabra para otra cosa, que una base repetida esté una sola vez.',
    },
  ],
  lenguajes: {
    c: { como: 'Un puntero a función, guardado en el objeto o en una tabla.', codigo: 'n->tabla->valor(n)' },
    cpp: {
      como: 'Con `virtual` en la base y `override` en las derivadas.',
      codigo: 'virtual double valor() const;',
    },
    java: {
      como: 'Todas las que no sean `static` ni `private`. Con `final` ya no se puede cambiar más.',
      codigo: '@Override double valor()',
    },
    python: { como: 'Todas. El nombre se busca en el objeto cada vez.', codigo: 'nodo.valor()' },
    rust: { como: 'Las de un rasgo, cuando se llama por `dyn`.', codigo: 'fn calcular(n: &dyn Nodo)' },
    cuda: { como: 'Se admiten, si el objeto se ha creado en la GPU.' },
  },
  vecinos: [
    {
      termino: 'despacho-dinamico',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo que ocurre al llamarla.',
    },
    { termino: 'sobrescritura', vinculo: 'presupone', explicacion: 'Lo que hace una derivada con ella.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.3, párr. 1, 2 y 10' },
    { recurso: '07-spec-2026-eel-class-virtual', lugar: 'párr. 1' },
  ],
});
