import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propiedad',
  nombre: 'propiedad',
  ingles: 'ownership',
  variantes: [],
  necesidad:
    'Varias partes de un programa pueden tener la dirección del mismo trozo de memoria. Si lo liberan dos, malo, y si cada una cree que lo hará la otra, también. Hay que saber a quién le toca.',
  definicion:
    'Responsabilidad de liberar un recurso, que en cada momento tiene una parte concreta del programa, el dueño. El dueño puede prestar el recurso para que otros lo usen o cederlo, y entonces la responsabilidad pasa a quien lo recibe.',
  frontera:
    'Tener un puntero a algo no convierte a nadie en dueño. En C es un acuerdo entre personas, escrito en un comentario o en la documentación, y el compilador no lo conoce. Vale igual para un archivo abierto o un cerrojo.',
  falsosAmigos: [
    {
      palabra: 'property',
      idioma: 'en',
      aclaracion:
        'También se traduce por propiedad, y es otra cosa, una característica (la conmutativa de la suma) o, en algunos lenguajes, un campo que se lee y se escribe a través de funciones.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe en la cabecera, junto a la función. `strdup` devuelve algo que es de quien llama, y `getenv` algo que no lo es, con el mismo tipo.',
      codigo:
        '/* Devuelve una partícula nueva. Es de quien llama. */\nstruct particula *nacer(int x, int v);',
    },
    cpp: {
      como: 'Se puede poner en el tipo. Un `std::unique_ptr` es dueño de lo que guarda y lo libera al desaparecer, y cederlo se escribe con `std::move`.',
      codigo: 'std::unique_ptr<Particula> nacer(int x, int v);',
    },
    java: {
      noExiste:
        'La memoria no necesita dueño, porque la recupera el recolector. Con un archivo o una conexión el problema sigue existiendo, y para eso está `try` con recursos.',
    },
    python: {
      noExiste:
        'No hace falta para la memoria. Para un archivo se usa `with`, que lo cierra al salir del bloque.',
    },
    rust: {
      como: 'Es una regla del lenguaje. Cada valor tiene un dueño, darlo a otro impide seguir usándolo y el compilador rechaza el programa que no la cumple.',
      codigo:
        'let a = String::from("hola");\nlet b = a;      // ahora es de b\n// println!("{a}") no compila',
    },
    cuda: {
      como: 'Como en C. Lo que se pide con `cudaMalloc` lo tiene que liberar alguien con `cudaFree`, y el tipo `float *` no dice ni de quién es ni en qué memoria está.',
    },
  },
  vecinos: [
    {
      termino: 'memoria-dinamica',
      vinculo: 'presupone',
      explicacion: 'En C es sobre todo la memoria pedida con `malloc` la que necesita un dueño.',
    },
    {
      termino: 'fuga-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'La fuga es lo que pasa cuando el dueño desaparece sin liberar ni ceder.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§7.26.2.6 y §7.24.4.6' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.3.1.1, párr. 1' },
    { recurso: '10-2026-rustonomicon-print', lugar: 'Ownership and Lifetimes' },
  ],
});
