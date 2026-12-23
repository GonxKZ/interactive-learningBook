import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'miembro-especial',
  nombre: 'función miembro especial',
  ingles: 'special member function',
  variantes: [
    'miembro especial',
    'miembros especiales',
    'funciones miembro especiales',
    'special member function',
    'special member functions',
  ],
  necesidad:
    'Toda clase tiene que saber nacer, copiarse, moverse y morir. Escribirlo a mano en cada una sería largo, y casi siempre se escribiría lo mismo.',
  definicion:
    'Cada una de las seis que el compilador puede escribir solo: el [[constructor|constructor]] por defecto, el [[destructor|destructor]], el constructor y la asignación de copia, y el constructor y la asignación de movimiento.',
  frontera:
    'Que el compilador la declare no quiere decir que se pueda usar. Puede declararla eliminada, y entonces usarla es un error. Y las de movimiento, si no puede ponerlas, ni las declara.',
  falsosAmigos: [
    {
      palabra: 'operador',
      idioma: 'es',
      aclaracion:
        'Las dos asignaciones son operadores sobrecargados, y aun así están en la lista. Los demás operadores no los escribe nadie si no se piden.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Las `struct` se copian miembro a miembro y no hay ninguna función de por medio.' },
    cpp: {
      como: 'Son seis. Se pide la del compilador con `= default` y se prohíbe con `= delete`.',
      codigo: 'Estela(const Estela&) = default;',
    },
    java: {
      noExiste:
        'El compilador solo escribe un constructor sin argumentos, si la clase no tiene ninguno. No hay copia ni destrucción que definir.',
    },
    python: {
      noExiste:
        'Las que se le parecen, `__copy__` y `__deepcopy__`, son métodos corrientes que mira el módulo `copy`.',
    },
    rust: {
      noExiste:
        'Mover es siempre copiar los bytes, y no se puede cambiar. `Clone`, `Default` y `Drop` son rasgos que se piden uno a uno.',
    },
    cuda: {
      como: 'Las de C++. Las que escribe el compilador se compilan para la CPU, para la GPU o para las dos, según desde dónde se las llame.',
    },
  },
  vecinos: [
    {
      termino: 'constructor',
      vinculo: 'se-distingue-de',
      explicacion:
        'De los constructores, solo son especiales el que no necesita argumentos y los que reciben otro objeto de la misma clase.',
    },
    {
      termino: 'regla-del-cinco',
      vinculo: 'se-distingue-de',
      explicacion: 'Dice qué hacer con cinco de ellas cuando se escribe una.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.4, párr. 1' }],
});
