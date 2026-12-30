import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'controlador-del-compilador',
  nombre: 'controlador del compilador',
  ingles: 'compiler driver',
  variantes: ['controlador', 'driver'],
  necesidad:
    'Compilar un programa es trabajo de varios programas, cada uno con sus opciones y sus archivos de paso. Llamarlos a mano obliga a saber cuáles son, en qué orden van y qué hay que añadir en cada sistema.',
  definicion:
    'Programa que recibe la orden de compilar, decide qué etapas hacen falta, llama en orden a los programas que las hacen y borra los archivos que se han ido pasando. Es lo que hay detrás de los nombres `gcc` y `clang`.',
  frontera:
    'Él no traduce nada. Traduce el programa al que llama, `cc1` en GCC. En Clang los dos papeles los hace el mismo archivo, que compila si su primer argumento es `-cc1` y controla si no lo es.',
  falsosAmigos: [
    {
      palabra: 'device driver',
      idioma: 'en',
      aclaracion:
        'Un controlador de dispositivo es la parte del sistema operativo que habla con un aparato. En inglés se llaman igual, *driver*, y no tienen nada más en común.',
    },
  ],
  lenguajes: {
    c: {
      como: '`gcc` y `clang`. En Unix hay además un `cc`, que suele ser un enlace a uno de los dos.',
    },
    cpp: {
      como: '`g++` y `clang++`. Son el mismo controlador con otras costumbres, y la más visible es que añaden la biblioteca de C++ al enlazar.',
    },
    java: {
      como: 'No hace falta. `javac` escribe los archivos `.class` y nadie los enlaza hasta que el programa corre.',
    },
    python: {
      como: 'No hay. El intérprete compila cada módulo la primera vez que lo importa.',
    },
    rust: {
      como: '`rustc` compila y llama él mismo al enlazador. Por encima suele estar `cargo`, que decide qué paquetes hay que compilar.',
    },
    cuda: {
      como: '`nvcc` es un controlador. Con `--dryrun` enseña las órdenes que daría, entre ellas la que llama al compilador de C++ para la parte de la CPU.',
    },
  },
  vecinos: [
    {
      termino: 'compilador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El compilador entiende el lenguaje. El controlador entiende la orden, y por eso el de GCC es casi treinta veces más pequeño que su compilador.',
    },
    {
      termino: 'cadena-de-herramientas',
      vinculo: 'parte-de',
      explicacion: 'Es la pieza que conoce a las demás y las llama.',
    },
  ],
  citas: [
    { recurso: '06-2026-clang-driver-design-internals', lugar: '«Driver Stages»' },
    { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§3.2, p. 34 y 41' },
  ],
});
