import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'guarda-de-ambito',
  nombre: 'guarda de ámbito',
  ingles: 'scope guard',
  variantes: ['guardas de ámbito', 'scope guard', 'ScopeGuard', 'scope_exit'],
  necesidad:
    'A veces lo que hay que deshacer no se repite en ningún otro sitio del programa, como borrar un archivo temporal si lo siguiente falla. Escribir una clase para cada una de esas cosas cansa, y se acaba no haciendo.',
  definicion:
    'Objeto que guarda una acción cualquiera y la ejecuta en su destructor, al salir del bloque. Muchas se pueden desactivar antes, cuando todo ha ido bien y ya no hay nada que deshacer.',
  frontera:
    'La acción no debe lanzar, porque se ejecuta en un destructor. Para un recurso que se usa en más de un sitio es mejor su propia clase, que no hay que acordarse de escribir cada vez.',
  falsosAmigos: [
    {
      palabra: 'guarda',
      idioma: 'es',
      aclaracion:
        'En una expresión de `match` de Rust o en Haskell es una condición que acompaña a un caso. Aquí es un objeto.',
    },
    {
      palabra: 'guardián',
      idioma: 'es',
      aclaracion:
        '`std::lock_guard` es una clase para un recurso concreto, el cerrojo. La guarda de ámbito sirve para cualquier acción.',
    },
  ],
  lenguajes: {
    c: {
      como: 'GCC y Clang tienen el atributo `cleanup`, y el comité de C prepara `defer`, que ejecuta un bloque al salir del que lo contiene.',
    },
    cpp: {
      como: 'No está en C++23. La especificación técnica trae `scope_exit`, `scope_fail` y `scope_success`, y libstdc++ los tiene en `<experimental/scope>`.',
      codigo: 'std::experimental::scope_exit borrar{[] { unlink("partida.tmp"); }};',
    },
    java: { noExiste: 'Se escribe un `finally`.' },
    python: { como: 'El módulo `contextlib` permite hacer una con una función, y `with` la usa.' },
    rust: { como: 'Se escribe un tipo con `Drop` que lleve la acción dentro.' },
    cuda: { como: 'En el código de la CPU, como en C++.' },
  },
  vecinos: [
    {
      termino: 'raii',
      vinculo: 'es-un',
      explicacion: 'Es RAII con una acción cualquiera en lugar de un recurso con nombre.',
    },
    {
      termino: 'garantia-fuerte',
      vinculo: 'presupone',
      explicacion: 'Se usa casi siempre para darla, deshaciendo lo que ya se había hecho.',
    },
  ],
  citas: [
    { recurso: '07-paper-2019-sommerlad-p0052r10-scope-guard', lugar: '§7.5.2, pp. 15 a 18' },
    { recurso: '07-paper-2000-alexandrescu-marginean-scopeguard', lugar: '«Solution 2»' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'E.19' },
  ],
});
