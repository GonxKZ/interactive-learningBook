import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero',
  nombre: 'puntero',
  ingles: 'pointer',
  variantes: ['punteros', 'pointer', 'pointers', 'apuntador'],
  necesidad:
    'Una función que tiene que frenar una partícula necesita llegar a la de quien la llama, y no a una copia. Hace falta un valor que se pueda guardar y pasar, y que lleve hasta un objeto que está en otra parte.',
  definicion:
    'Un valor que lleva a un [[objeto|objeto]] o a una función de un [[tipo|tipo]] determinado. Guarda una [[direccion|dirección]], y el lenguaje cuenta además con saber de qué objeto salió.',
  frontera:
    'No es la dirección a secas. Dos punteros pueden guardar el mismo número y no ser intercambiables, porque uno salió de un objeto que ya no existe o de otro que está al lado. Tampoco es el objeto al que lleva. Cambiar `p` y cambiar `*p` son dos cosas distintas.',
  falsosAmigos: [
    {
      palabra: 'apuntador',
      idioma: 'es',
      aclaracion:
        'Es la misma palabra en buena parte de América. En el teatro, el apuntador es quien le recuerda el texto a los actores.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se declara con `*` y se obtiene con `&`. `nullptr` es el que no lleva a ningún objeto.',
      codigo: 'int *p = &x;\n*p = 50;',
    },
    cpp: {
      como: 'Los de C, y además clases como `std::unique_ptr`, que guardan un puntero y se ocupan de liberar el objeto.',
    },
    java: {
      como: 'La especificación dice que una referencia es un puntero a un objeto. No se le puede sumar 1 para pasar al objeto de al lado, ni convertirla en un número.',
    },
    python: {
      como: 'No se ven en el lenguaje. En CPython, cada nombre es por dentro un puntero a un objeto.',
    },
    rust: {
      como: '`&T` y `&mut T` son referencias, que el compilador vigila. Los punteros como los de C se escriben `*const T` y `*mut T`, y solo se pueden seguir dentro de `unsafe`.',
    },
    cuda: {
      como: 'Los de C++. El número puede ser de la memoria de la GPU o de la del procesador, y el tipo no lo dice.',
    },
  },
  vecinos: [
    {
      termino: 'direccion',
      vinculo: 'presupone',
      explicacion: 'Es lo que queda del puntero en la máquina, un número.',
    },
    {
      termino: 'indice',
      vinculo: 'alternativa-a',
      explicacion:
        'Un índice necesita la colección para llegar al objeto. Un puntero llega solo, y por eso falla si el objeto se muda.',
    },
    {
      termino: 'handle',
      vinculo: 'alternativa-a',
      explicacion: 'Con un handle hay que preguntar a quien lo dio. Un puntero se sigue sin pedir permiso.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 25' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.4.2, párr. 3 y 4' },
    { recurso: '09-2026-jls27', lugar: '§4.3.1' },
    { recurso: '04-guia_curso-2018-ralfj-ptr1', lugar: '«A Simple Pointer Model»' },
  ],
});
