import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rtti',
  nombre: 'RTTI',
  ingles: 'run-time type information',
  variantes: [
    'información de tipos en ejecución',
    'run-time type information',
    'run-time type identification',
  ],
  necesidad:
    'Se tiene un `Nodo*` y hay que saber si el objeto es además un observador. Los tipos que había en el código ya no están.',
  definicion:
    'La información sobre las clases que el compilador deja en el programa para poder preguntar por ellas mientras corre, y las operaciones que la usan, `typeid` y `dynamic_cast`.',
  frontera:
    'No cuenta casi nada de una clase. Dice su nombre y cuáles son sus bases, y no dice qué miembros ni qué funciones tiene.',
  falsosAmigos: [
    {
      palabra: 'reflexión',
      idioma: 'es',
      aclaracion: 'Poder recorrer los miembros y las funciones de una clase. Es mucho más que esto.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se guarda a mano un número o un puntero a la tabla.' },
    cpp: {
      como: 'Con `typeid` y `dynamic_cast`, en clases con alguna función virtual.',
      codigo: 'dynamic_cast<Celda*>(nodo)',
    },
    java: { como: 'Con `instanceof` y `getClass`, en cualquier objeto.', codigo: 'nodo instanceof Celda' },
    python: { como: 'Con `isinstance` y `type`.', codigo: 'isinstance(nodo, Celda)' },
    rust: { como: 'Solo en los tipos que pasan por `Any`.', codigo: 'nodo.downcast_ref::<Celda>()' },
    cuda: { noExiste: 'En el código de la GPU no se admiten `typeid` ni `dynamic_cast`.' },
  },
  vecinos: [
    { termino: 'type-info', vinculo: 'se-implementa-con', explicacion: 'La ficha de cada tipo.' },
    { termino: 'vtable', vinculo: 'presupone', explicacion: 'Es el camino del objeto a la ficha.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.1.7, §7.6.1.8 y §17.7.3' },
    { recurso: '07-spec-2006-iso-tr18015', lugar: '§5.3.7 y §5.3.8, pp. 29 a 31' },
  ],
});
