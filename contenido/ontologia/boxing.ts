import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'boxing',
  nombre: 'boxing',
  ingles: 'boxing',
  variantes: ['encajar', 'autoboxing', 'meter en una caja', 'boxing conversion'],
  necesidad:
    'Una lista está hecha para guardar referencias a objetos, y un número suelto no es ninguno. Hay que poder meterlo en la lista de alguna manera.',
  definicion:
    'Guardar un valor simple, como un `int`, dentro de un [[objeto]] para poder usarlo donde solo se admiten objetos. La operación contraria, sacarlo, se llama *unboxing*.',
  frontera:
    'En Java el compilador lo hace sin que se escriba nada, y eso esconde que se pide memoria y que lo que se compara con `==` son dos cajas. Envolver un valor en una clase para darle un nombre es otra cosa, aunque el resultado se parezca.',
  falsosAmigos: [
    {
      palabra: 'Box',
      idioma: 'en',
      aclaracion:
        'En Rust, `Box<T>` es el dueño de un valor que está en el montón. Se escribe a mano y nadie lo comparte.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se puede pedir memoria para un `int` y guardar su puntero, y nadie lo hace por ti.' },
    cpp: {
      noExiste:
        'Las plantillas hacen una versión de cada contenedor para cada tipo, y un `vector<int>` guarda los `int` seguidos.',
    },
    java: {
      como: 'Hay una clase por cada tipo primitivo, y la conversión se escribe sola.',
      codigo: 'Integer caja = 5;      // Integer.valueOf(5)\nint n = caja + 1;      // caja.intValue() + 1',
    },
    python: { como: 'No hay otra manera. Todo entero es ya un objeto.' },
    rust: { noExiste: 'Como en C++, `Vec<i32>` guarda los números seguidos.' },
    cuda: { noExiste: 'Se trabaja con arrays de números.' },
  },
  vecinos: [
    {
      termino: 'identidad-de-objeto',
      vinculo: 'presupone',
      explicacion: 'Dos cajas con el mismo número pueden ser dos objetos.',
    },
    {
      termino: 'cabecera-de-objeto',
      vinculo: 'presupone',
      explicacion: 'Es lo que convierte cuatro bytes en dieciséis.',
    },
  ],
  citas: [{ recurso: '09-2026-jls27', lugar: '§5.1.7, pp. 126 y 127' }],
});
