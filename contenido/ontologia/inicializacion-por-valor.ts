import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inicializacion-por-valor',
  nombre: 'inicialización por valor',
  ingles: 'value-initialization',
  variantes: ['inicializar por valor', 'inicialización a cero'],
  necesidad:
    'Se quiere un objeto vacío y se quiere que el vacío signifique algo. Con un número tiene que ser un cero, y con un texto, uno sin letras.',
  definicion:
    'La de unas llaves o unos paréntesis vacíos, como en `T x{};`. Un número queda a cero, y una clase que no tiene ningún constructor escrito a mano queda con sus miembros a cero, salvo los que traigan su propio valor.',
  frontera:
    'Si la clase tiene un constructor sin argumentos escrito por alguien, se llama y no se pone nada a cero antes. Un miembro del que ese constructor se olvide se queda sin valor.',
  falsosAmigos: [
    {
      palabra: 'paso por valor',
      idioma: 'es',
      aclaracion: 'Se parece solo en el nombre. Eso es dar una copia a una función.',
    },
  ],
  lenguajes: {
    c: { como: 'Desde C23, con unas llaves vacías.', codigo: 'int notas[5] = {};' },
    cpp: { como: 'Con `{}`. Los paréntesis vacíos declaran una función.', codigo: 'int puntos{};  // 0' },
    java: { como: 'Un array nuevo la tiene siempre.', codigo: 'int[] notas = new int[5];' },
    python: { como: 'Llamando al tipo sin argumentos.', codigo: 'puntos = int()  # 0' },
    rust: { como: 'Lo más parecido es `Default`.', codigo: 'let puntos = i32::default();' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'inicializacion',
      vinculo: 'es-un',
      explicacion: 'Es la de los paréntesis y las llaves sin nada dentro.',
    },
    {
      termino: 'inicializacion-por-defecto',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella deja un número sin valor. Esta le pone un cero.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.1, párrs. 6, 9 y 16.4' }],
});
