import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estrechamiento',
  nombre: 'estrechamiento',
  ingles: 'narrowing conversion',
  variantes: ['conversión de estrechamiento', 'conversiones de estrechamiento'],
  necesidad:
    'Guardar 3,7 en un entero pierde el 0,7, y nadie dice nada. A veces se quiere y a veces es un error, y desde fuera no se distinguen.',
  definicion:
    'Una conversión que puede perder parte del valor, como la de un decimal a un entero o la de un `int` a un `char`. Entre llaves no compila.',
  frontera:
    'Mira los tipos, y no el valor, salvo que sea una constante. `char c{65};` vale porque el 65 está a la vista y cabe. `char c{n};` no vale aunque `n` sea 65.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Se hacen todas sin decir nada, también entre llaves. Algunos avisos se activan con `-Wconversion`.',
    },
    cpp: {
      como: 'Las llaves la prohíben. Con `=` y con paréntesis está permitida.',
      codigo: 'int a = 3.7;  // 3\nint b{3.7};   // no compila',
    },
    java: {
      como: 'Hay que escribir el molde. Una constante que cabe se admite.',
      codigo: 'int a = (int) 3.7;',
    },
    python: { noExiste: 'No hay variables con tipo a las que ajustar un valor.' },
    rust: {
      como: 'Siempre se escribe, con `as` si se acepta perder o con `try_from` si no.',
      codigo: 'let c = u8::try_from(n)?;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'inicializacion-de-lista',
      vinculo: 'parte-de',
      explicacion: 'Es la comprobación que hacen las llaves y no hace ninguna otra forma.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.5, párr. 7' }],
});
