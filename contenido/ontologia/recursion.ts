import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recursion',
  nombre: 'recursión',
  ingles: 'recursion',
  variantes: ['recursividad', 'recursiva', 'recursivo'],
  necesidad:
    'Hay problemas que se resuelven resolviendo antes el mismo problema con datos más pequeños. Para poder escribirlo así, una definición tiene que poder usarse a sí misma.',
  definicion:
    'Definir algo usando esa misma definición sobre un caso más pequeño, con al menos un caso que se contesta directamente. Una función recursiva es la que, por sí misma o a través de otras, acaba llamándose.',
  frontera:
    'Que una función sea recursiva no dice cómo se desarrolla la cuenta. Si después de la llamada no queda nada por hacer, el [[estado]] cabe en un número fijo de cantidades y el proceso es iterativo. Si queda trabajo pendiente, hay que recordarlo, y ese recuerdo crece con cada llamada.',
  falsosAmigos: [
    {
      palabra: 'proceso recursivo',
      idioma: 'es',
      aclaracion:
        'Abelson y Sussman reservan este nombre para la cuenta que acumula operaciones pendientes. Una función recursiva puede dar lugar a un proceso iterativo, como la de Euclides.',
    },
    {
      palabra: 'definición circular',
      idioma: 'es',
      aclaracion:
        'Una definición circular vuelve al mismo caso y no llega a ninguna parte. Una recursiva pasa cada vez a un caso más pequeño, hasta uno que se contesta solo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma obliga a admitir las llamadas recursivas, directas o a través de otras funciones. Cada llamada tiene sus propias variables locales. La norma no dice cuántas llamadas caben.',
      codigo: 'int mcd(int a, int b) {\n    return b == 0 ? a : mcd(b, a % b);\n}',
    },
    cpp: {
      como: 'Como en C. Una función `constexpr` recursiva se puede calcular entera al compilar.',
    },
    java: {
      como: 'Cada llamada usa sitio en la pila de su hilo. Si hace falta más del permitido, la máquina virtual lanza `StackOverflowError`.',
    },
    python: {
      como: 'CPython pone un límite a la profundidad, 1000 llamadas si no se cambia, y al pasarlo lanza `RecursionError`.',
      codigo: 'def mcd(a, b):\n    return a if b == 0 else mcd(b, a % b)',
    },
    rust: {
      como: 'Una función puede llamarse a sí misma. Un tipo también puede contenerse, pero entonces la parte que se repite tiene que ir detrás de un puntero, como `Box`, porque si no su tamaño sería infinito.',
    },
    cuda: {
      como: 'Una función `__device__` puede llamarse a sí misma. Un kernel (`__global__`) no, y tampoco las funciones `__tile__` ni `__tile_global__`.',
    },
  },
  vecinos: [
    {
      termino: 'terminacion',
      vinculo: 'presupone',
      explicacion:
        'Para que acabe, cada llamada tiene que acercarse al caso que se contesta solo. Es la misma cantidad que baja en un bucle.',
    },
  ],
  citas: [
    { recurso: '06-1996-abelson-sussman-sicp-2ed', lugar: '§1.2.1, pp. 44 y 45' },
    { recurso: 'dpv-2006-ch01', lugar: '§1.2.3, figura 1.5, p. 30' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.3.3, párr. 9' },
    { recurso: '09-2026-jvms27', lugar: '§2.5.2' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.3.10.5.1' },
  ],
});
