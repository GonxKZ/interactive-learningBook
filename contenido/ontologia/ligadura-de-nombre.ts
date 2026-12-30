import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ligadura-de-nombre',
  nombre: 'ligadura de un nombre',
  ingles: 'name binding',
  variantes: ['name binding', 'ligar un nombre', 'ligar el nombre'],
  necesidad:
    'Decir que `b = a` «copia» o «guarda» algo en `b` hace esperar dos listas donde hay una. Hace falta un verbo para lo que ocurre, que un nombre pasa a referirse a un objeto que ya existe.',
  definicion:
    'Asociación entre un [[nombre|nombre]] y un [[objeto|objeto]] en una parte del programa. Ligar un nombre es crearla o cambiarla, y al objeto no le hace nada.',
  frontera:
    'Un nombre solo se liga con una asignación si está suelto a la izquierda del igual. `b[0] = 1` y `p.x = 1` cambian el objeto y dejan las ligaduras de `b` y de `p` como estaban.',
  falsosAmigos: [
    {
      palabra: 'enlace',
      idioma: 'es',
      aclaracion:
        'En C y C++, el enlace (*linkage*) dice si un nombre escrito en dos archivos es la misma función o la misma variable. Se decide al construir el programa, y no cambia mientras se ejecuta.',
    },
    {
      palabra: 'binding',
      idioma: 'en',
      aclaracion:
        'También se llama así a la capa que permite usar desde un lenguaje una biblioteca escrita en otro, como en *Python bindings*.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'La declaración une el nombre a un objeto o a una función, y esa unión dura todo su ámbito. El igual escribe en el objeto.',
    },
    cpp: {
      como: 'Se liga una referencia al inicializarla, y se queda así para siempre. Después, `r = y` cambia el objeto al que se refiere.',
      codigo: 'int x = 1, y = 2;\nint& r = x;   // r se liga a x\nr = y;        // x vale 2, y r sigue en x',
    },
    java: {
      como: 'No usa la palabra. Asignar a una variable de tipo clase copia en ella una referencia, y con objetos el efecto es el mismo que ligar.',
    },
    python: {
      como: 'Lo hacen la asignación, los parámetros, `def`, `class`, `for`, `import` y el `as` de `with` y de `except`, entre otras construcciones. `del` deshace la ligadura.',
      codigo:
        'a = [0, 3]\nb = a        # b se liga a la misma lista\nb = 5        # b se liga a otro objeto; a no cambia',
    },
    rust: {
      como: '`let` liga un patrón a un valor, y lo normal es que el valor se mueva o se copie a la variable. Declarar otra vez el mismo nombre crea una variable nueva que oculta a la anterior.',
    },
    cuda: {
      como: 'Igual que en C++.',
    },
  },
  vecinos: [
    {
      termino: 'nombre',
      vinculo: 'presupone',
      explicacion: 'La ligadura es lo que hace que un nombre lleve a algún sitio.',
    },
    {
      termino: 'variable',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una variable de C es un objeto con nombre. En Python, la variable es el nombre con su ligadura, y el objeto va aparte.',
    },
    {
      termino: 'aliasing',
      vinculo: 'se-distingue-de',
      explicacion:
        'Hay alias cuando dos nombres llevan al mismo objeto. Para eso hay que haberlos ligado a él, uno y otro.',
    },
  ],
  citas: [
    { recurso: '09-2026-python-executionmodel', lugar: '§4.2.1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.4' },
  ],
});
