import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proceso',
  nombre: 'proceso',
  ingles: 'process',
  variantes: ['process', 'job'],
  necesidad:
    'El mismo programa puede estar en marcha dos veces a la vez, con datos distintos, y a medio camino puede cambiarse por otro. Hace falta un nombre para lo que está en marcha que no sea el del archivo, porque es a eso a lo que se le dan memoria, turnos y permisos.',
  definicion:
    'La ejecución de un programa, con todo lo que el [[nucleo-del-sistema-operativo|núcleo]] guarda para poder pararla y seguirla: su memoria, sus registros, sus archivos abiertos, su carpeta de trabajo, su dueño y un número que la identifica, el PID.',
  frontera:
    'La definición supone una sola línea de ejecución por proceso, y muchos programas de hoy llevan varias dentro que comparten la memoria. Entonces hay un juego de registros por cada una de ellas. Tampoco está siempre claro dónde acaba uno. En Linux se puede crear algo que comparta con su padre la memoria y no los archivos, y al revés.',
  falsosAmigos: [
    {
      palabra: 'programa',
      idioma: 'es',
      aclaracion:
        'Es el archivo que está en el disco. No tiene número, ni memoria, ni gasta nada mientras nadie lo ejecuta.',
    },
    {
      palabra: 'process',
      idioma: 'en',
      aclaracion:
        'En un chip es otra cosa. *5 nm process* habla de la receta con la que se fabrican los transistores.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No los menciona la norma, son cosa del sistema operativo. En Unix se crean con `fork` y cambian de programa con la familia de `exec`.',
      codigo: 'pid_t pid = fork();\nif (pid == 0) execvp(args[0], args);\nwaitpid(pid, &estado, 0);',
    },
    cpp: {
      como: 'Tampoco están en la biblioteca estándar, que solo tiene hilos. Se usan las mismas llamadas que en C o una biblioteca como Boost.Process.',
    },
    java: {
      como: '`ProcessBuilder` arranca un programa y devuelve un `Process`, con sus tres canales ya conectados a la máquina virtual. No hay ningún equivalente de `fork`, porque copiar una máquina virtual con todos sus hilos a medias no funcionaría.',
      codigo: 'var p = new ProcessBuilder("ls", "-l").start();\nint codigo = p.waitFor();',
    },
    python: {
      como: '`subprocess` arranca otro programa y `multiprocessing` ejecuta una función de Python en otro proceso. `os.fork` es la llamada del sistema tal cual.',
      codigo: 'r = subprocess.run(["ls", "-l"], capture_output=True)\nprint(r.returncode)',
    },
    rust: {
      como: '`std::process::Command` prepara y arranca un programa. `fork` no está en la biblioteca estándar, y llamarla a través de `libc` es `unsafe`.',
      codigo: 'let estado = Command::new("ls").arg("-l").status()?;',
    },
    cuda: {
      noExiste:
        'Lo que se lanza a la GPU es un *kernel*, una función que ejecutan muchos hilos a la vez, y pertenece al proceso de la CPU que lo ha pedido. La GPU no tiene procesos propios.',
    },
  },
  vecinos: [
    {
      termino: 'ejecutable',
      vinculo: 'se-distingue-de',
      explicacion:
        'El ejecutable es el archivo. De un solo ejecutable pueden salir cien procesos, y un proceso puede cambiar de ejecutable sin dejar de ser el mismo.',
    },
    {
      termino: 'nucleo-del-sistema-operativo',
      vinculo: 'presupone',
      explicacion: 'Es quien guarda la ficha de cada proceso, reparte los turnos y separa las memorias.',
    },
    {
      termino: 'hilo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El hilo es lo que avanza por el código; el proceso es lo que tiene la memoria y los archivos. Dentro de un proceso puede haber varios hilos.',
    },
  ],
  citas: [
    { recurso: '03-paper-1974-ritchie-unix-1974', lugar: '§5, pág. 370' },
    { recurso: '03-libro-2023-ostep-04-cpu-intro', lugar: '§4.1' },
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§2.5, págs. 26 y 27' },
  ],
});
