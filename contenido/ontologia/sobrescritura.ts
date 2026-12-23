import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sobrescritura',
  nombre: 'sobrescritura',
  ingles: 'overriding',
  variantes: [
    'sobrescribir',
    'sobrescribe',
    'sobrescrita',
    'sobreescribir',
    'anular un método',
    'overriding',
    'override',
  ],
  necesidad: 'La base dice que todo nodo tiene un valor. Falta que cada clase diga cuál es el suyo.',
  definicion:
    'Declarar en una clase derivada una función con el mismo nombre, los mismos parámetros y los mismos `const` que una virtual de la base. Desde ahí, para los objetos de esa clase, se ejecuta la nueva.',
  frontera:
    'Si algo no coincide no se sobrescribe nada. Queda otra función que se llama igual, y sin `override` puede que nadie avise.',
  falsosAmigos: [
    {
      palabra: 'sobrecarga',
      idioma: 'es',
      aclaracion: 'Tener varias funciones con el mismo nombre y distintos parámetros. Se elige al compilar.',
    },
    {
      palabra: 'sobrescribir un archivo',
      idioma: 'es',
      aclaracion: 'Escribir encima. Aquí la versión de la base sigue existiendo y se puede llamar.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se pone otra función en la tabla.' },
    cpp: {
      como: 'Con `override`, para que el compilador compruebe que coincide.',
      codigo: 'double valor() const override;',
    },
    java: {
      como: 'Con la anotación `@Override`, que hace la misma comprobación.',
      codigo: '@Override double valor()',
    },
    python: { como: 'Basta con definir otra con ese nombre.', codigo: 'def valor(self): ...' },
    rust: {
      como: 'Dar otra versión de una función del rasgo que ya traía una.',
      codigo: 'impl Nodo for Numero { … }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'funcion-virtual', vinculo: 'presupone', explicacion: 'Solo se sobrescriben las virtuales.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.3, párr. 2, 5 y 8' },
    { recurso: '07-course-2011-mit-6096-lec07', lugar: 'p. 6' },
  ],
});
