import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'calificador-cv',
  nombre: 'calificador cv',
  ingles: 'cv-qualifier',
  variantes: ['calificadores cv', 'cv-qualifier', 'calificadores de tipo'],
  necesidad:
    'Una función que solo mira un entero y otra que lo cambia reciben las dos un puntero. En algún sitio tiene que poner cuál es cuál.',
  definicion:
    'Las palabras `const` y `volatile` cuando acompañan a un tipo. `const` dice que por ahí no se va a escribir. `volatile`, que cada lectura y cada escritura tienen que ocurrir de verdad.',
  frontera:
    'Hablan de un camino para llegar al objeto, y no siempre del objeto. Otro puntero sin `const` puede cambiar lo mismo. Cada piso de un tipo lleva los suyos.',
  falsosAmigos: [
    {
      palabra: 'nombre calificado',
      idioma: 'es',
      aclaracion: 'Es el que lleva `::`, como `std::vector`. No tiene que ver.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Son cuatro, `const`, `volatile`, `restrict` y `_Atomic`.',
      codigo: 'const volatile int *estado;',
    },
    cpp: { como: 'Solo dos. De sus iniciales viene *cv*.', codigo: 'int const* const p = &n;' },
    java: {
      noExiste:
        'Lo más parecido es `final`, que impide volver a asignar la variable y no dice nada del objeto.',
    },
    python: { noExiste: 'No hay nada que lo impida.' },
    rust: {
      como: 'Es al revés. Todo es de solo lectura y lo que cambia lleva `mut`.',
      codigo: 'let p: &mut i32 = &mut n;',
    },
    cuda: {
      como: 'Como en C++. Lo que está en `__constant__` tampoco se puede escribir desde la GPU, por otro motivo.',
    },
  },
  vecinos: [
    {
      termino: 'especificador-de-declaracion',
      vinculo: 'parte-de',
      explicacion: 'Al principio de la línea, van con los demás especificadores.',
    },
    {
      termino: 'conversion-de-calificacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa es la que los añade al pasar un puntero de un tipo a otro.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.2.9.2 y §6.8.5' }],
});
