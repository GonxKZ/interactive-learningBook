import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'datagrama',
  nombre: 'datagrama',
  ingles: 'datagram',
  variantes: ['datagramas', 'datagram'],
  necesidad:
    'Una fila de bytes en orden tiene que esperar a lo que falte. Para lo que no puede esperar hacía falta mandar paquetes sueltos, y una palabra para distinguirlos.',
  definicion:
    'Paquete que lleva dentro todo lo necesario para llegar a su destino y que la red trata sin acordarse de los anteriores. En UDP, lo que se pone en una llamada para enviar sale en una llamada para recibir, o no sale.',
  frontera:
    'Que sea uno para el programa no quiere decir que viaje en uno. Si es grande, IP lo parte en trozos por el camino y lo junta al llegar. Con que falte un trozo se pierde entero.',
  falsosAmigos: [
    {
      palabra: 'packet',
      idioma: 'en',
      aclaracion:
        'Todo datagrama es un paquete. Un segmento de TCP también lo es, y no es un datagrama para el programa, porque se junta con los demás en una fila de bytes.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con un socket `SOCK_DGRAM` y las llamadas `sendto` y `recvfrom`.',
      codigo: 'int s = socket(AF_INET, SOCK_DGRAM, 0);',
    },
    cpp: { como: 'Igual que en C. La biblioteca estándar no tiene red.' },
    java: { como: 'Con `DatagramChannel`, o con las clases `DatagramSocket` y `DatagramPacket`.' },
    python: {
      como: 'Con un socket `SOCK_DGRAM`.',
      codigo: 's = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)',
    },
    rust: { como: 'Con `std::net::UdpSocket`.', codigo: 'let s = UdpSocket::bind("127.0.0.1:0")?;' },
    cuda: { noExiste: 'CUDA no tiene llamadas de red.' },
  },
  vecinos: [
    {
      termino: 'bloqueo-en-cabeza-de-linea',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que se evita al no ponerlos en fila.',
    },
  ],
  citas: [
    { recurso: 'postel-1980-rfc768-udp', lugar: '«Introduction»' },
    { recurso: '16_lib_2013_grigorik_hpbn_03_building_blocks_of_udp', lugar: 'introducción' },
  ],
});
