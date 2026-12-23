import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'socket',
  nombre: 'socket',
  ingles: 'socket',
  variantes: ['sockets', 'zócalo'],
  necesidad:
    'Un programa quiere hablar con otro que puede estar en la misma máquina o en otro continente. Hace falta algo que se pueda leer y escribir como un archivo y que al otro lado tenga un programa.',
  definicion:
    'Un extremo de una comunicación entre dos programas. El núcleo guarda para él su dirección, su estado y dos colas de bytes, lo que ha llegado y nadie ha leído y lo que se ha escrito y no se ha entregado. El programa lo maneja con un [[descriptor-de-archivo|descriptor]].',
  frontera:
    'Un socket que escucha no transporta datos. Solo sirve para que `accept` saque de él los sockets de cada conexión. Y que `write` acabe bien quiere decir que los bytes están en la cola del núcleo, no que el otro los haya recibido.',
  falsosAmigos: [
    {
      palabra: 'puerto',
      idioma: 'es',
      aclaracion:
        'Un puerto es un número de 16 bits que forma parte de la dirección. Con el mismo puerto de un servidor puede haber miles de sockets, uno por cliente.',
    },
    {
      palabra: 'WebSocket',
      idioma: 'en',
      aclaracion:
        'Es un protocolo que se habla por dentro de una conexión TCP ya abierta. Usa un socket y le pone reglas encima.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es un `int`, lo que devuelve `socket`. Todo esto es de POSIX, y la norma de C no habla de redes.',
      codigo: 'int s = socket(AF_INET, SOCK_STREAM, 0);',
    },
    cpp: {
      como: 'La biblioteca estándar no los trae. Se usan las funciones de C o una biblioteca como Asio.',
    },
    java: {
      como: '`Socket` para quien conecta y `ServerSocket` para quien escucha. `SocketChannel` permite además no esperar.',
      codigo: 'var s = new Socket("localhost", 7777);',
    },
    python: {
      como: 'El módulo `socket` tiene las mismas operaciones, con los mismos nombres.',
      codigo: 'import socket\ns = socket.create_connection(("localhost", 7777))',
    },
    rust: {
      como: '`TcpListener` y `TcpStream`, en `std::net`. Se cierran solos cuando acaba la vida de la variable.',
      codigo: 'let s = TcpStream::connect("localhost:7777")?;',
    },
    cuda: {
      noExiste:
        'El código de la GPU no abre conexiones. Las abre el proceso de la CPU, que le lleva los datos o le encarga a una biblioteca que la tarjeta de red los deje en la memoria de la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'descriptor-de-archivo',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo que el programa tiene en la mano para referirse a él.',
    },
    {
      termino: 'comunicacion-entre-procesos',
      vinculo: 'se-distingue-de',
      explicacion: 'Un socket sirve para eso y también para hablar con otra máquina.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2023_van_steen_tanenbaum_distributed_systems_4ed_slides',
      lugar: 'slides.04.pdf, diapositiva 21',
    },
    { recurso: 'man-pages-2026-listen', lugar: '«NOTES»' },
  ],
});
