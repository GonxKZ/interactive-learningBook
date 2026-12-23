import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comunicacion-entre-procesos',
  nombre: 'comunicación entre procesos',
  ingles: 'inter-process communication',
  variantes: ['inter-process communication', 'interprocess communication'],
  necesidad:
    'Cada [[proceso|proceso]] tiene su memoria y no puede ver la de los demás. Dos programas que trabajan juntos necesitan que el sistema les ponga algo en común.',
  definicion:
    'Pasar datos de un proceso a otro con ayuda del sistema operativo. Unas maneras copian los bytes a través del núcleo, como las tuberías y los sockets. Otras ponen un mismo trozo de memoria en el mapa de los dos.',
  frontera:
    'La memoria compartida quita las copias y las llamadas al sistema, pero no trae ningún aviso. Los dos procesos tienen que ponerse de acuerdo en quién escribe y cuándo, con operaciones atómicas o pidiéndole al núcleo que los duerma y los despierte.',
  falsosAmigos: [
    {
      palabra: 'IPC',
      idioma: 'en',
      aclaracion:
        'Las mismas letras son también *instructions per cycle*, instrucciones por ciclo, que es una medida del procesador. En este libro IPC es siempre eso.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con las llamadas de Unix: `pipe`, `socketpair`, o `mmap` con `MAP_SHARED`.',
      codigo: 'int par[2];\nsocketpair(AF_UNIX, SOCK_STREAM, 0, par);',
    },
    cpp: {
      como: 'La biblioteca estándar no conoce los procesos. Se usan las llamadas del sistema, como en C.',
    },
    java: {
      como: '`ProcessBuilder` arranca otro programa y da tuberías para hablar con él. Desde Java 16 hay también sockets de Unix con `SocketChannel`.',
    },
    python: {
      como: 'El módulo `multiprocessing` trae colas, tuberías y `shared_memory`.',
      codigo: 'from multiprocessing import Pipe\nuno, otro = Pipe()',
    },
    rust: {
      como: '`Command` da tuberías con el programa que arranca, y en Unix está `UnixStream::pair`. La biblioteca estándar no trae memoria compartida entre procesos.',
    },
    cuda: {
      como: 'Un proceso puede exportar un trozo de la memoria de la GPU con `cudaIpcGetMemHandle`, y otro lo abre con `cudaIpcOpenMemHandle`. Los dos usan entonces la misma memoria de la tarjeta.',
    },
  },
  vecinos: [
    {
      termino: 'proceso',
      vinculo: 'presupone',
      explicacion: 'Hace falta porque cada proceso tiene su propio espacio de direcciones.',
    },
    {
      termino: 'llamada-al-sistema',
      vinculo: 'se-implementa-con',
      explicacion: 'El núcleo pone el canal, y en la mayoría de los casos también lleva los bytes.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2013_posa_high_perf_networking_chrome',
      lugar: '«Inter-process Communication and Multi-process Resource Loading»',
    },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§2.1.1, págs. 153 y 154',
    },
  ],
});
