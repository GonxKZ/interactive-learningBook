import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'referencia',
  nombre: 'referencia',
  ingles: 'reference',
  variantes: ['reference', 'referencias'],
  necesidad:
    'Pasar un objeto grande a una función sin copiarlo pide decir «este mismo, el que ya tienes». Un puntero sirve, pero obliga a escribir `*` y `&` y admite el nulo. Casi todos los lenguajes tienen una forma más cómoda, y todos la llaman igual aunque no sea lo mismo.',
  definicion:
    'Algo que lleva a un [[objeto]] y se usa casi como si fuera el propio objeto. En C++ es otro nombre para un objeto que ya existe; en Java, Python y Rust es un [[valor]] que se guarda y se pasa.',
  frontera:
    'La palabra cambia de significado con el lenguaje, y ahí nacen muchos malentendidos. Una referencia de C++ no se puede cambiar para que se refiera a otro objeto. Una variable de Java que guarda una referencia, sí.',
  falsosAmigos: [
    {
      palabra: 'pass by reference',
      idioma: 'en',
      aclaracion:
        'Pasar por referencia es dar a la función la variable de quien la llama. Java no lo hace: copia el valor de la referencia, y asignar al parámetro no cambia nada fuera.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'No hay referencias. La norma usa la palabra en su sentido corriente, para decir que un puntero lleva a algo.',
    },
    cpp: {
      como: '`T&` es otro nombre para un objeto. Hay que decir cuál al declararla, y la norma no aclara si ocupa sitio.',
      codigo: 'int n = 1, m = 5;\nint& r = n;\nr = m;        // no cambia a quién se refiere r: copia 5 en n',
    },
    java: {
      como: 'Es un puntero a un objeto, o `null`. Todas las variables que no son de un tipo primitivo guardan una.',
    },
    python: {
      como: 'Los nombres, las listas y los atributos guardan referencias a objetos, nunca los objetos. No se ven: el lenguaje las sigue solo.',
    },
    rust: {
      como: '`&T` deja leer un valor que es de otro y `&mut T`, cambiarlo. Nunca son nulas, y el compilador comprueba que no duren más que lo que señalan.',
    },
    cuda: {
      como: 'Las de C++. Entre funciones que ya corren en la GPU se usan igual: la guía recomienda pasar así los *handles* de un grupo de hilos.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'Una referencia lo es siempre a algo que ya existe.',
    },
    {
      termino: 'vida-util',
      vinculo: 'presupone',
      explicacion:
        'Una referencia vale mientras vive su objeto. En C++ no le alarga la vida, salvo en casos contados, y si le sobrevive se dice que está colgando.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.4.3, párr. 4 y 5, y §9.4.4, párr. 2' },
    { recurso: '09-2026-jls27', lugar: '§4.3.1' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Pointer types»' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.4.3.2' },
  ],
});
