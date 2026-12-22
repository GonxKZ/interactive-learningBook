import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variable',
  nombre: 'variable',
  ingles: 'variable',
  variantes: ['variables'],
  necesidad:
    'Un programa tiene que volver una y otra vez al mismo dato, y para eso le pone un nombre. Lo que sale de juntar un [[objeto]] con un nombre se usa tanto que necesita su propia palabra.',
  definicion:
    'Un objeto, o una referencia a uno, que se ha declarado con un nombre para usarlo desde el programa.',
  frontera:
    'No todo lo que guarda un dato es una variable: ni las casillas de un array, ni lo que reserva `malloc`, ni un temporal tienen nombre propio. Y en Python una variable es solo el nombre, sin sitio donde guardar nada.',
  falsosAmigos: [
    {
      palabra: 'variable',
      idioma: 'es',
      aclaracion:
        'En matemáticas no cambia mientras se resuelve el problema: la x de una ecuación vale siempre lo mismo. La de un programa puede cambiar de valor en cada línea. Y una que no puede cambiar, como `const int n = 3;`, se sigue llamando variable.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma usa la palabra sin definirla. Lo que define son los identificadores, que pueden designar un objeto, una función y otras cosas.',
    },
    cpp: {
      como: 'La introduce la declaración de un objeto o de una referencia. Una referencia que es miembro no estático de una clase no cuenta como variable.',
    },
    java: {
      como: 'Es un lugar de almacenamiento con un tipo. La norma llama así también a los campos y a los elementos de un array, que no tienen nombre.',
    },
    python: {
      como: 'Es un nombre que se refiere a un objeto. Asignar no copia ni cambia el objeto anterior: hace que el nombre se refiera a otro.',
      codigo:
        'a = [1, 2]\nb = a        # otro nombre para la misma lista\nb.append(3)  # a también la ve: [1, 2, 3]',
    },
    rust: {
      como: 'Es un hueco de la pila: un parámetro, una variable local con nombre o un temporal sin él. No se puede cambiar, salvo que se declare con `mut`.',
    },
    cuda: {
      como: 'La de C++. `__device__`, `__shared__` y `__constant__` dicen en qué memoria de la GPU va cada una.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'Una variable es una manera de llegar a un objeto: por su nombre.',
    },
    {
      termino: 'nombre',
      vinculo: 'presupone',
      explicacion: 'Lo que la separa de cualquier otro objeto es que tiene nombre.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.1, párr. 6' },
    { recurso: '09-2026-jls27', lugar: '§4.12' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Variables»' },
    { recurso: '09-2026-python-executionmodel', lugar: '§4.2.1' },
  ],
});
