import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'destructor',
  nombre: 'destructor',
  ingles: 'destructor',
  variantes: ['destructores', 'destructors', 'dtor'],
  necesidad:
    'Un objeto que ha abierto un archivo tiene que cerrarlo, y una función puede acabar por cinco sitios distintos. Alguien tiene que acordarse en los cinco.',
  definicion:
    'Función de una clase que se ejecuta cuando la vida de uno de sus objetos se acaba. Se llama como la clase con una `~` delante y no recibe nada. Después de su cuerpo se destruyen los miembros, del último al primero.',
  frontera:
    'No libera la memoria del propio objeto, que vuelve a la pila o al montón después. Si el programa acaba con `std::abort` o lo mata el sistema, los destructores no se ejecutan. Y lo que se pide con `new` no se destruye solo.',
  falsosAmigos: [
    {
      palabra: 'delete',
      idioma: 'en',
      aclaracion:
        '`delete` llama al destructor y después libera la memoria. Una variable corriente se destruye sin ningún `delete`.',
    },
    {
      palabra: 'finalizer',
      idioma: 'en',
      aclaracion:
        'Un finalizador lo ejecuta un recolector de basura cuando le parece, o nunca. Un destructor se ejecuta en un punto conocido del programa.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'Se escribe una función que recoge y se la llama a mano antes de cada salida.',
    },
    cpp: {
      como: 'El compilador pone la llamada al final del bloque.',
      codigo: '~Archivo() { std::fclose(f_); }',
    },
    java: {
      noExiste:
        'Los objetos los recoge el recolector de basura sin avisar. Para cerrar algo en un punto fijo están el método `close` y el bloque `try` con recursos.',
    },
    python: {
      como: '`__del__` se ejecuta en CPython cuando nadie más usa el objeto, y no conviene fiarse de cuándo. Para cerrar algo se usa `with`.',
    },
    rust: {
      como: 'El rasgo `Drop`, con una función `drop` que se ejecuta al salir del bloque. Los campos se destruyen en el orden en que se declararon, al revés que en C++.',
    },
    cuda: {
      como: 'Es el de C++, y necesita `__device__` si el objeto muere dentro de un kernel.',
    },
  },
  vecinos: [
    {
      termino: 'constructor',
      vinculo: 'se-distingue-de',
      explicacion:
        'Todo objeto que terminó de construirse se destruye una vez, salvo que el programa se olvide de él.',
    },
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'presupone',
      explicacion: 'De ella depende el momento en que se ejecuta.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.7, párr. 13 y 14' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.30 y C.31' },
  ],
});
