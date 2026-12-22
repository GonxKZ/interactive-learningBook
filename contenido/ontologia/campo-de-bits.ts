import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'campo-de-bits',
  nombre: 'campo de bits',
  ingles: 'bit-field',
  variantes: ['campos de bits', 'bit-field', 'bit-fields'],
  necesidad:
    'Un dato que solo vale 0 o 1 gasta un byte entero, y ocho de ellos, ocho bytes. Si hay millones de objetos, o si un registro del hardware reparte sus 32 bits entre varios ajustes, hace falta poder decir cuántos bits tiene cada miembro.',
  definicion:
    'Miembro de una `struct` o de una unión que ocupa el número de bits que se escribe detrás de los dos puntos. Varios seguidos comparten una misma palabra, y el compilador pone las máscaras y los desplazamientos para leer y escribir cada uno.',
  frontera:
    'La norma no dice en qué orden van dentro de la palabra ni qué pasa con el que no cabe, y cada ABI lo resuelve a su manera. Un campo de bits no tiene dirección, así que no se le puede aplicar `&`. Tampoco es independiente de sus vecinos: para escribir en uno hay que volver a escribir los que comparten su palabra, y dos hilos que cambien dos campos seguidos se pisan.',
  falsosAmigos: [
    {
      palabra: 'bit field',
      idioma: 'en',
      aclaracion:
        'Muchos manuales llaman así a cualquier grupo de bits con nombre dentro de un registro, se escriba en C como se escriba.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Dos puntos y un número de bits. Conviene escribir `unsigned` o `bool`, porque con `int` cada compilador decide si tiene signo. Uno sin nombre y de cero bits obliga al siguiente a empezar en otra palabra.',
      codigo: 'struct { unsigned par : 1; unsigned vueltas : 31; };',
    },
    cpp: { como: 'Igual que en C. Desde C++20 se les puede dar un valor inicial en la declaración.' },
    java: {
      noExiste:
        'Se hace a mano, con máscaras y desplazamientos sobre un `int`. Para un grupo de opciones está `EnumSet`.',
    },
    python: {
      como: 'Solo con `ctypes`, para hablar con código en C: el tercer elemento de cada campo es cuántos bits tiene.',
      codigo: "_fields_ = [('par', c_uint, 1),\n            ('vueltas', c_uint, 31)]",
    },
    rust: {
      noExiste: 'No forma parte del lenguaje. Se escribe con máscaras y desplazamientos sobre un entero.',
    },
    cuda: { como: 'Los de C++, repartidos igual que en la CPU.' },
  },
  vecinos: [
    {
      termino: 'relleno',
      vinculo: 'alternativa-a',
      explicacion: 'Donde cada opción gastaría un byte, y a menudo más por el relleno, caben ocho.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.3.2, párr. 11 a 14, y §3.17' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2, «Bit-Fields», p. 19 y 20' },
  ],
});
