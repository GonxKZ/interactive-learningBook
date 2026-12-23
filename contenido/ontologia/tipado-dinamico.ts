import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipado-dinamico',
  nombre: 'tipado dinámico',
  ingles: 'dynamic typing',
  variantes: [
    'dynamic typing',
    'dynamically typed',
    'dinámicamente tipado',
    'comprobación dinámica',
    'dynamic checking',
  ],
  necesidad:
    'En Python, `x` puede guardar un número y dos líneas después un texto, y aun así `x - "hola"` se para con un mensaje que nombra los dos tipos. Si nadie los comprobó antes, tienen que estar en alguna parte mientras el programa corre.',
  definicion:
    'Que el [[tipo|tipo]] acompañe a cada valor durante la ejecución y se compruebe en el momento de operar con él.',
  frontera:
    'Cardelli evita la expresión y dice *comprobación dinámica*, porque guarda la palabra *tipo* para lo que se sabe antes de ejecutar. Un lenguaje de tipado estático puede llevar también tipos en ejecución, como hacen Java con sus objetos y C++ con las clases que tienen funciones virtuales.',
  falsosAmigos: [
    {
      palabra: 'auto',
      idioma: 'en',
      aclaracion:
        'En C++, el tipo de una variable `auto` lo decide el compilador y ya no cambia. Es tipado estático con el tipo sin escribir.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'En el programa compilado no queda nada que diga de qué tipo son unos bytes. Quien necesita saberlo guarda una etiqueta a mano al lado de una `union`.',
    },
    cpp: {
      como: 'Solo a petición. `dynamic_cast` y `typeid` consultan el tipo de un objeto mientras el programa corre, si su clase tiene funciones virtuales.',
    },
    java: {
      como: 'Cada objeto lleva la clase con la que se creó. La miran `instanceof`, los moldes y los arrays cuando se guarda algo en ellos.',
    },
    python: {
      como: 'El tipo es del objeto, y el nombre no tiene ninguno. `type(x)` lo da, y cada operación lo consulta.',
      codigo: 'x = 1\nx = "hola"   # vale\nx - 1        # TypeError al llegar aquí',
    },
    rust: {
      como: 'Solo si se pide, con `dyn Any`, que guarda junto al valor con qué preguntar de qué tipo es.',
    },
    cuda: { noExiste: 'Se añade a lo de C++ que el código de la GPU no admite `dynamic_cast` ni `typeid`.' },
  },
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Lo que se comprueba al operar es el tipo del valor.',
    },
  ],
  citas: [
    { recurso: '08-paper-1996-cardelli-type-systems', lugar: 'pág. 1 y 4' },
    { recurso: '08-guide-2026-python-datamodel', lugar: '§3.1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.1.7 y §7.6.1.8' },
    { recurso: '09-2026-jls27', lugar: '§4.12.6' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.3.10.1' },
  ],
});
