import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inicializacion-por-defecto',
  nombre: 'inicialización por defecto',
  ingles: 'default-initialization',
  variantes: ['inicializar por defecto'],
  necesidad:
    'Se declara una variable y no se dice con qué empieza. Hay que saber si alguien se ocupa de ella o si se queda con lo que hubiera en ese sitio.',
  definicion:
    'La que hay cuando no se escribe nada, como en `T x;`. Una clase llama a su constructor sin argumentos, y un número o un puntero se queda como esté.',
  frontera:
    'Con un número, el nombre engaña, porque no hay ningún valor por defecto. Si la variable es global o `static` vale cero, y no por esta regla. Es que toda esa memoria empieza a cero.',
  falsosAmigos: [
    {
      palabra: 'por defecto',
      idioma: 'es',
      aclaracion:
        'En casi todos los programas quiere decir «el valor que se usa si no eliges». Aquí puede querer decir que no hay ninguno.',
    },
  ],
  lenguajes: {
    c: { como: 'Una variable local sin valor inicial tiene un valor indeterminado.', codigo: 'int puntos;' },
    cpp: {
      como: 'En C++26 deja de ser comportamiento indefinido leer un número así, y sigue siendo un error.',
      codigo: 'std::string nombre;  // vacío\nint puntos;          // sin valor',
    },
    java: { noExiste: 'Una variable local sin valor no se puede leer. Los campos valen cero o `null`.' },
    python: { noExiste: 'No se puede crear un nombre sin darle algo.' },
    rust: {
      noExiste:
        'El compilador no deja leer una variable sin valor. El que se use por costumbre hay que pedirlo con `Default::default()`.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'inicializacion',
      vinculo: 'es-un',
      explicacion: 'Es la que hay cuando no se escribe ninguna otra.',
    },
    {
      termino: 'constructor',
      vinculo: 'presupone',
      explicacion: 'En una clase, todo el trabajo lo hace uno.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.1, párrs. 7 y 12' }],
});
