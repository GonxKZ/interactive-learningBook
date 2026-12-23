import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aceptor-conector',
  nombre: 'aceptor y conector',
  ingles: 'Acceptor-Connector',
  variantes: ['aceptor', 'conector', 'aceptores', 'conectores', 'Acceptor-Connector'],
  necesidad:
    'Cada servicio nuevo de un servidor repite el mismo código para abrir la puerta, aceptar la conexión y crear a quien la atiende. Y lo que hace el servicio cambia más a menudo que eso.',
  definicion:
    'Separar quien establece una conexión de quien la usa. El aceptor espera llamadas y el conector las hace. Los dos, cuando hay conexión, crean al que va a hablar por ella y ya no se ocupan más.',
  frontera:
    'Dice cómo empieza una conversación y no cómo se atiende. Lo que viene después puede ser un hilo, un Reactor o lo que sea. Con un solo servicio no se nota la diferencia.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Una función que acepta y recibe un puntero a la que atiende. Es lo que hacía `inetd`, con programas enteros.',
    },
    cpp: {
      como: 'Una plantilla que recibe la clase del servicio.',
      codigo: 'template <class Servicio>\nclass Aceptor;',
    },
    java: {
      como: 'En Netty, `ServerBootstrap` acepta y `Bootstrap` conecta, y a los dos se les da quien atiende.',
    },
    python: {
      como: '`asyncio.start_server` y `asyncio.open_connection`. Al primero se le pasa la función que atiende.',
    },
    rust: {
      como: '`TcpListener` y `TcpStream::connect`, y una función que recibe el `TcpStream` venga de donde venga.',
    },
    cuda: { como: 'No tiene equivalente.' },
  },
  vecinos: [
    {
      termino: 'reactor',
      vinculo: 'se-implementa-con',
      explicacion:
        'Los dos son manejadores del Reactor. El aceptor vive siempre, y el conector, hasta que le contestan.',
    },
    {
      termino: 'factory-method',
      vinculo: 'se-implementa-con',
      explicacion: 'Crear al que atiende es una función que cada servicio cambia.',
    },
  ],
  citas: [{ recurso: '16_pap_1996_schmidt_acceptor_connector_pattern', lugar: '§4.2, p. 3' }],
});
