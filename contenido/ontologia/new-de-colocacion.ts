import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'new-de-colocacion',
  nombre: 'new de colocación',
  ingles: 'placement new',
  variantes: ['`new` de colocación', 'placement new', 'placement-new', 'placement new-expression'],
  necesidad:
    'Un contenedor tiene sitio para mil objetos y solo tres dentro. Cuando llega el cuarto hay que construirlo en un sitio ya elegido, sin pedir más memoria.',
  definicion:
    '[[expresion-new|Expresión new]] que lleva entre paréntesis la dirección donde construir. No pide memoria. El objeto hay que destruirlo llamando a su [[destructor]] a mano.',
  frontera:
    'Nadie comprueba que quepa ni que la dirección esté alineada. En la norma se llama de colocación a cualquier `new` con argumentos entre paréntesis, también a `new (std::nothrow) T`, que sí pide memoria. Al hablar, casi siempre se quiere decir el de la dirección.',
  falsosAmigos: [
    {
      palabra: 'std::construct_at',
      idioma: 'en',
      aclaracion:
        'Hace lo mismo con una función de la biblioteca. Recibe un `T*` en lugar de un `void*`, y se puede usar mientras se compila.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay constructores que llamar. Se escriben los campos en el sitio que se quiera.' },
    cpp: {
      como: 'Con la cabecera `<new>`.',
      codigo: 'Particula* p = new (sitio) Particula(1, 2);\np->~Particula();',
    },
    java: { noExiste: 'La máquina virtual decide dónde va cada objeto y puede moverlo después.' },
    python: { noExiste: 'Un programa no elige la dirección de sus objetos.' },
    rust: {
      como: 'Se escribe un valor en una dirección con `std::ptr::write`, o en un `MaybeUninit` con `write`. Para destruirlo está `std::ptr::drop_in_place`.',
    },
    cuda: {
      como: 'Es el de C++, y vale dentro de un kernel. Sirve para que un objeto con funciones virtuales se construya en la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'expresion-new',
      vinculo: 'es-un',
      explicacion:
        'Sigue los mismos pasos, con una función de asignación que solo da por respuesta la dirección que recibe.',
    },
    {
      termino: 'destructor',
      vinculo: 'presupone',
      explicacion: 'Quien construye así tiene que llamarlo por su cuenta.',
    },
    {
      termino: 'reutilizacion-de-almacenamiento',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que ocurre si en esa dirección ya había otro objeto.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.2.8, párr. 18, y §17.6.3.4' }],
});
