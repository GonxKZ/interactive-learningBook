import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'miembro-mutable',
  nombre: 'miembro `mutable`',
  ingles: 'mutable member',
  variantes: ['miembro mutable', 'miembros mutable', 'mutable'],
  necesidad:
    'Una clase quiere guardarse una suma para no repetirla. Para quien la usa, pedir la suma no cambia nada, pero el objeto tiene que apuntarla en algún sitio.',
  definicion:
    'Un miembro que se puede cambiar aunque el objeto sea constante, y por tanto también desde una [[funcion-miembro-const]].',
  frontera:
    'Es para lo que no se nota desde fuera, como un resultado guardado o un cerrojo. Si dos hilos llaman a la vez a la función `const`, los dos escriben, y hay que protegerlo.',
  falsosAmigos: [
    {
      palabra: 'mutable',
      idioma: 'en',
      aclaracion:
        'En una lambda quiere decir que las copias que ha capturado se pueden cambiar. Es la misma palabra en otro sitio.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay. Se guarda fuera de la `struct` o se quita el `const` con un molde.' },
    cpp: { como: 'Delante del tipo del miembro.', codigo: 'mutable std::optional<int> suma_;' },
    java: { noExiste: 'No hace falta, porque no hay objetos constantes.' },
    python: { noExiste: 'No hace falta.' },
    rust: {
      como: 'Con tipos que lo permiten, `Cell`, `RefCell` o `Mutex`. Los dos primeros no dejan pasar referencias a otro hilo.',
      codigo: 'suma: Cell<Option<i32>>',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'funcion-miembro-const',
      vinculo: 'presupone',
      explicacion: 'Sin ellas no habría de qué librarse.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.2.2, párrs. 8 y 9' }],
});
