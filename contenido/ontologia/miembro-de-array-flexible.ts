import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'miembro-de-array-flexible',
  nombre: 'miembro de array flexible',
  ingles: 'flexible array member',
  variantes: ['miembros de array flexibles', 'miembro flexible', 'flexible array member'],
  necesidad:
    'Un mensaje lleva una cabecera y un texto de longitud variable. Con un puntero al texto hay que pedir memoria dos veces, liberarla dos veces y dar un salto cada vez que se lee. Conviene que el texto vaya pegado detrás de la cabecera, en la misma petición.',
  definicion:
    'Último miembro de una `struct`, declarado como un array sin tamaño. No cuenta en `sizeof`. Quien pide la memoria decide cuántos elementos tendrá, y los pide de más, detrás de la cabecera.',
  frontera:
    'El programa no sabe cuántos elementos hay, así que lo corriente es guardar el número en otro miembro. Al copiar la `struct` con una asignación se copia la cabecera, sin el array. No hay arrays de `struct` que acaben en uno, porque el elemento siguiente empezaría encima.',
  falsosAmigos: [
    {
      palabra: 'array de tamaño variable',
      idioma: 'es',
      aclaracion:
        'Es otra cosa: un array local cuyo tamaño se calcula al llegar a su declaración, como `int v[n]`, y que desaparece al salir del bloque.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Desde C99, con los corchetes vacíos. GCC y Clang aceptan `counted_by`, que dice en qué miembro está la cuenta y permite vigilar los límites.',
      codigo: 'struct mensaje { size_t largo; char texto[]; };\nmalloc(sizeof(struct mensaje) + largo);',
    },
    cpp: {
      noExiste:
        'La norma no lo admite, aunque GCC lo acepta como extensión y avisa con `-pedantic`. Lo corriente es un `std::vector` o un `std::string`, que piden su memoria aparte.',
    },
    java: {
      noExiste: 'Un array es siempre otro objeto, y en el campo solo cabe la referencia.',
    },
    python: { noExiste: 'Una lista es un objeto aparte, y el atributo guarda una referencia a ella.' },
    rust: {
      como: 'El último campo de una `struct` puede ser `[T]`. Entonces no se puede guardar en una variable corriente, y quien apunta a ella lleva la longitud al lado de la dirección.',
      codigo:
        'struct Mensaje<T: ?Sized> { largo: usize, texto: T }\nlet m: &Mensaje<[u8]> = /* … */;  // 16 bytes',
    },
    cuda: { como: '`nvcc` lo acepta como extensión, igual que GCC en C++.' },
  },
  vecinos: [
    {
      termino: 'relleno',
      vinculo: 'presupone',
      explicacion:
        'El array puede empezar dentro del relleno final de la cabecera. En la `struct` del capítulo empieza en el byte 9, y `sizeof` dice 16.',
    },
  ],
  citas: [{ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.3.2, párr. 20 y 23' }],
});
