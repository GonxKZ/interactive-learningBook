import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ip = (lugar: string) => ({ recurso: 'postel-1981-rfc791-ip', lugar });
const tcp = (lugar: string) => ({ recurso: 'eddy-2022-rfc9293-tcp', lugar });
const opciones = (lugar: string) => ({ recurso: 'borman-2014-rfc7323-tcp-high-performance', lugar });

const POR_LINEA = 20;

const texto = `45 00 00 3c 5f 32 40 00 40 06 dd 87 7f 00 00 01 7f 00 00 01
b8 6e 1e 61 e7 c2 81 b6 00 00 00 00 a0 02 fa f0 fe 30 00 00
02 04 05 b4 04 02 08 0a fc 00 04 cd 00 00 00 00 01 03 03 0a
`;

/** El tramo que ocupan los `cuantos` bytes que empiezan en `desde`. No cruza de línea. */
const bytes = (desde: number, cuantos: number) => {
  const linea = Math.floor(desde / POR_LINEA) + 1;
  const columna = 1 + 3 * (desde % POR_LINEA);
  return [{ linea, columna, lineaFinal: linea, columnaFinal: columna + 3 * cuantos - 1 }] as const;
};

const diseccion: Diseccion = {
  id: 'dis-el-primer-paquete',
  titulo: 'El primer paquete de una conexión',
  pregunta: '¿Qué dicen los 60 bytes con los que un programa pide hablar con otro?',
  gramatica: 'txt',
  texto,
  seLee:
    'Soy un paquete de 60 bytes de esta máquina a esta misma máquina, y llevo TCP. Quiero abrir una conexión con el puerto 7777, y contaré mis bytes a partir del 3\u202F888\u202F284\u202F086. Me caben 64\u202F240 bytes. Admito segmentos de 1460, confirmaciones salteadas, marcas de tiempo y ventanas multiplicadas por 1024.',
  tramos: {
    ip: bytes(0, 20),
    'ip/version': bytes(0, 1),
    'ip/longitud': bytes(2, 2),
    'ip/trozos': bytes(4, 4),
    'ip/vida': bytes(8, 1),
    'ip/protocolo': bytes(9, 1),
    'ip/suma': bytes(10, 2),
    'ip/origen': bytes(12, 4),
    'ip/destino': bytes(16, 4),
    tcp: [{ linea: 2, columna: 1, lineaFinal: 3, columnaFinal: 60 }],
    'tcp/puerto-origen': bytes(20, 2),
    'tcp/puerto-destino': bytes(22, 2),
    'tcp/secuencia': bytes(24, 4),
    'tcp/confirmacion': bytes(28, 4),
    'tcp/longitud': bytes(32, 1),
    'tcp/banderas': bytes(33, 1),
    'tcp/ventana': bytes(34, 2),
    'tcp/suma': bytes(36, 2),
    'tcp/urgente': bytes(38, 2),
    'tcp/opciones': bytes(40, 20),
    'tcp/opciones/segmento': bytes(40, 4),
    'tcp/opciones/salteadas': bytes(44, 2),
    'tcp/opciones/tiempo': bytes(46, 10),
    'tcp/opciones/relleno': bytes(56, 1),
    'tcp/opciones/escala': bytes(57, 3),
  },
  piezas: [
    {
      id: 'ip',
      padre: null,
      nombre: 'La cabecera de IP',
      categoria: 'norma',
      queEs: 'Los 20 bytes que miran los routers. Dicen de dónde viene el paquete y a dónde va.',
      porQue:
        'Un router no guarda nada de las conexiones. Cada paquete tiene que traer escrito todo lo que hace falta para llevarlo.',
      sinElla: 'Ningún router sabría por qué cable sacarlo.',
      cita: ip('§3.1'),
    },
    {
      id: 'ip/version',
      padre: 'ip',
      nombre: 'Versión y tamaño',
      categoria: 'norma',
      queEs: 'El 4 es IPv4. El 5, que la cabecera ocupa cinco grupos de 4 bytes.',
      porQue: 'Va lo primero porque de ello depende cómo se lee todo lo demás.',
      detalle: ['En IPv6 el primer dígito es un 6 y la cabecera mide siempre 40 bytes.'],
    },
    {
      id: 'ip/longitud',
      padre: 'ip',
      nombre: 'Longitud',
      categoria: 'norma',
      queEs: '`00 3c` son 60, los bytes de todo el paquete con sus cabeceras.',
      porQue:
        'El cable puede añadir relleno detrás de un paquete corto. Con esto se sabe dónde acaba el de verdad.',
      sinElla: 'Quien lo recibe tomaría el relleno por datos.',
      detalle: ['Son 16 bits, así que ningún paquete de IPv4 pasa de 65\u202F535 bytes.'],
    },
    {
      id: 'ip/trozos',
      padre: 'ip',
      nombre: 'Para partirlo en trozos',
      categoria: 'norma',
      queEs:
        'Un número que identifica el paquete, `5f 32`, y detrás dónde va cada trozo si hubo que partirlo.',
      porQue:
        'Algunos tramos no admiten paquetes tan grandes. Quien recibe junta los trozos que llevan el mismo número.',
      sinElla: 'Un paquete grande no podría pasar por los tramos estrechos, ni partido ni entero.',
      detalle: [
        'El `40` es la orden de no partirlo. Un router que no pueda con él lo tira y avisa, y así TCP descubre qué tamaño cabe en todo el camino.',
      ],
    },
    {
      id: 'ip/vida',
      padre: 'ip',
      nombre: 'Tiempo de vida',
      ingles: 'time to live, TTL',
      categoria: 'norma',
      queEs: '`40` son 64. Es por cuántos routers puede pasar todavía.',
      porQue:
        'Si dos routers se pasan un paquete el uno al otro por error, el número se acaba y el paquete muere.',
      sinElla: 'Un paquete perdido en un círculo daría vueltas para siempre.',
      detalle: ['Es el número que cambia `traceroute` para que conteste cada router.'],
    },
    {
      id: 'ip/protocolo',
      padre: 'ip',
      nombre: 'Qué hay dentro',
      categoria: 'norma',
      queEs: 'Un 6 quiere decir TCP. Un 17, que en hexadecimal es `11`, UDP.',
      porQue: 'El núcleo del sistema operativo que lo reciba tiene que saber a qué parte suya dárselo.',
    },
    {
      id: 'ip/suma',
      padre: 'ip',
      nombre: 'Suma de la cabecera',
      categoria: 'norma',
      queEs:
        'Un número calculado con los otros 18 bytes de esta cabecera, para ver si alguno se ha estropeado.',
      porQue: 'Con la dirección cambiada, el paquete iría a parar a otro sitio.',
      detalle: ['Cada router la vuelve a calcular, porque ha cambiado el tiempo de vida. IPv6 la quitó.'],
    },
    {
      id: 'ip/origen',
      padre: 'ip',
      nombre: 'Dirección de origen',
      categoria: 'norma',
      queEs: '`7f 00 00 01` es 127.0.0.1, la propia máquina.',
      porQue: 'Es a donde hay que mandar la respuesta.',
      detalle: ['Es el campo que cambia un router con NAT cuando el paquete sale de casa.'],
    },
    {
      id: 'ip/destino',
      padre: 'ip',
      nombre: 'Dirección de destino',
      categoria: 'norma',
      queEs: 'Otra vez 127.0.0.1. El programa se ha llamado a sí mismo.',
      porQue: 'Es lo único que miran casi todos los routers para decidir por dónde sacarlo.',
    },
    {
      id: 'tcp',
      padre: null,
      nombre: 'La cabecera de TCP',
      categoria: 'norma',
      queEs: 'Lo que un extremo le dice al otro. Son 20 bytes fijos y, en este paquete, 20 de opciones.',
      porQue:
        'Los routers no necesitan nada de esto. Lo usan las dos máquinas de los extremos para que los bytes lleguen enteros y en orden.',
      cita: tcp('§3.1'),
    },
    {
      id: 'tcp/puerto-origen',
      padre: 'tcp',
      nombre: 'Puerto de origen',
      categoria: 'norma',
      queEs: '`b8 6e` es el 47\u202F214. Lo ha elegido el núcleo entre los que estaban libres.',
      porQue: 'Una máquina puede tener varias conexiones con el mismo servidor. Este número las distingue.',
    },
    {
      id: 'tcp/puerto-destino',
      padre: 'tcp',
      nombre: 'Puerto de destino',
      categoria: 'norma',
      queEs: '`1e 61` es el 7777, donde escucha el servidor.',
      porQue: 'En la máquina de destino puede haber muchos programas esperando llamadas.',
      detalle: ['El byte más alto va delante. Es el orden de la red.'],
      termino: 'orden-de-red',
    },
    {
      id: 'tcp/secuencia',
      padre: 'tcp',
      nombre: 'Número de secuencia',
      categoria: 'norma',
      queEs: 'Desde qué número va a contar sus bytes quien llama. El primero de datos llevará el siguiente.',
      porQue: 'Con los bytes numerados se pueden poner en orden, tirar los repetidos y pedir los que falten.',
      sinElla: 'Dos paquetes que llegaran cambiados dejarían los datos cambiados.',
      detalle: ['Se elige de manera que nadie de fuera lo adivine. En cada ejecución sale uno distinto.'],
      cita: tcp('§3.4.1'),
    },
    {
      id: 'tcp/confirmacion',
      padre: 'tcp',
      nombre: 'Confirmación',
      categoria: 'norma',
      queEs: 'En los demás paquetes dice cuál es el próximo byte que se espera del otro. Aquí va a cero.',
      porQue: 'Todavía no ha llegado nada que confirmar.',
      detalle: ['Solo cuenta cuando está encendida la bandera ACK, y en el primer paquete no lo está.'],
    },
    {
      id: 'tcp/longitud',
      padre: 'tcp',
      nombre: 'Tamaño de la cabecera',
      categoria: 'norma',
      queEs: 'La `a` es un 10. Son diez grupos de 4 bytes, 40 en total.',
      porQue: 'Como las opciones pueden ocupar más o menos, hay que decir dónde empiezan los datos.',
      detalle: ['Son 4 bits, así que la cabecera no puede pasar de 60 bytes, y las opciones, de 40.'],
    },
    {
      id: 'tcp/banderas',
      padre: 'tcp',
      nombre: 'Banderas',
      categoria: 'norma',
      queEs: 'Cada bit es un aviso. `02` es solo SYN, que pide abrir la conexión.',
      porQue:
        'El mismo formato de paquete vale para abrir, para mandar datos y para despedirse. Esto dice cuál es.',
      sinElla: 'No se distinguiría un paquete que abre una conexión de otro que lleva datos.',
      detalle: ['La respuesta del servidor lleva `12`, que es SYN y ACK a la vez.'],
      cita: tcp('§3.1 y §3.5'),
    },
    {
      id: 'tcp/ventana',
      padre: 'tcp',
      nombre: 'Ventana',
      categoria: 'norma',
      queEs: '`fa f0` son 64\u202F240. Es cuántos bytes le caben a quien manda este paquete.',
      porQue: 'El otro no puede enviar más de lo que aquí se diga hasta que haya un aviso nuevo.',
      sinElla: 'Un emisor rápido llenaría la memoria de un receptor lento.',
      detalle: [
        'En el SYN este número se lee tal cual. La escala empieza a contar en los paquetes siguientes.',
      ],
      cita: opciones('§2.2'),
    },
    {
      id: 'tcp/suma',
      padre: 'tcp',
      nombre: 'Suma de comprobación',
      categoria: 'norma',
      queEs: 'Un número calculado con toda la parte de TCP, los datos y las direcciones de IP.',
      porQue: 'Si algo cambia por el camino, no cuadra y el paquete se tira. Después alguien lo repetirá.',
      detalle: [
        'Este `fe 30` no es el valor bueno. Linux deja la cuenta a medias para la tarjeta de red, y un paquete que no sale de la máquina no pasa por ninguna.',
      ],
      cita: { recurso: 'linux-2025-checksum-offloads-6-18', lugar: '«TX Checksum Offload»' },
    },
    {
      id: 'tcp/urgente',
      padre: 'tcp',
      nombre: 'Puntero urgente',
      categoria: 'norma',
      queEs: 'Señalaba hasta dónde llegaban unos datos que había que atender antes que los demás.',
      porQue: 'La norma pide que los programas nuevos no lo usen, y el campo se queda en su sitio con ceros.',
      cita: tcp('§3.8.5'),
    },
    {
      id: 'tcp/opciones',
      padre: 'tcp',
      nombre: 'Las opciones',
      categoria: 'norma',
      queEs:
        'Lo que se ha ido añadiendo a TCP. Cada una empieza por un número que dice cuál es y otro que dice cuánto ocupa.',
      porQue:
        'La cabecera fija no se puede cambiar, porque la leen máquinas de todas las épocas. Una opción que no se conoce se salta.',
      sinElla: 'Se podría hablar igual, con las ventanas de 1981.',
      cita: tcp('§3.2'),
    },
    {
      id: 'tcp/opciones/segmento',
      padre: 'tcp/opciones',
      nombre: 'Tamaño de segmento',
      ingles: 'maximum segment size, MSS',
      categoria: 'norma',
      queEs: 'Es la opción 2, mide 4 bytes y dice `05 b4`, que son 1460.',
      porQue: 'Un paquete de 1500 bytes menos 20 de IP y 20 de TCP deja 1460 para los datos.',
      detalle: ['Va en el SYN y en el SYN-ACK, y nunca después.'],
      cita: tcp('§3.7.1'),
    },
    {
      id: 'tcp/opciones/salteadas',
      padre: 'tcp/opciones',
      nombre: 'Confirmaciones salteadas',
      ingles: 'SACK permitted',
      categoria: 'norma',
      queEs:
        'La opción 4. Dice que entiende confirmaciones con huecos, como «tengo hasta el 5000 y del 6460 al 9380».',
      porQue:
        'Sin ellas, quien envía solo sabe hasta dónde ha llegado todo seguido, y repite paquetes que no hacían falta.',
      cita: { recurso: 'mathis-1996-rfc2018-tcp-sack', lugar: '§2 y §3' },
    },
    {
      id: 'tcp/opciones/tiempo',
      padre: 'tcp/opciones',
      nombre: 'Marcas de tiempo',
      ingles: 'timestamps',
      categoria: 'norma',
      queEs:
        'La opción 8, de 10 bytes. Lleva la hora de quien envía y un sitio para la última que recibió del otro, que aquí está a cero.',
      porQue: 'El otro repite la hora en su confirmación. Restando se sabe cuánto ha durado la ida y vuelta.',
      termino: 'tiempo-de-ida-y-vuelta',
      cita: opciones('§3'),
    },
    {
      id: 'tcp/opciones/relleno',
      padre: 'tcp/opciones',
      nombre: 'Un byte de relleno',
      categoria: 'implementacion',
      queEs: 'La opción 1, que no hace nada.',
      porQue: 'La cabecera se mide en grupos de 4 bytes, y sin este serían 19 bytes de opciones.',
    },
    {
      id: 'tcp/opciones/escala',
      padre: 'tcp/opciones',
      nombre: 'Escala de la ventana',
      ingles: 'window scale',
      categoria: 'norma',
      queEs:
        'La opción 3, de 3 bytes, con un 10. Los números de sus próximas ventanas hay que multiplicarlos por 2¹⁰.',
      porQue: 'El campo de la ventana tiene 16 bits y no pasa de 65\u202F535. Así puede decir hasta 1 GiB.',
      sinElla: 'A 56 ms de distancia, ninguna conexión pasaría de 9,4 Mbit/s.',
      cita: opciones('§2.2 y §2.3'),
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'ip/version',
      hacia: 'ip',
      explicacion: 'Dice de qué versión es la cabecera y cuánto ocupa.',
    },
    {
      tipo: 'describe',
      desde: 'ip/longitud',
      hacia: 'tcp',
      explicacion: 'Los 60 bytes menos los 20 de IP son los 40 de TCP. No sobra ninguno para datos.',
    },
    {
      tipo: 'describe',
      desde: 'ip/protocolo',
      hacia: 'tcp',
      explicacion: 'Dice que lo que viene después de IP es TCP.',
    },
    {
      tipo: 'protege',
      desde: 'ip/suma',
      hacia: 'ip',
      explicacion: 'Si cambia un bit de esta cabecera, la suma no cuadra y el paquete se tira.',
    },
    {
      tipo: 'controla',
      desde: 'ip/vida',
      hacia: 'ip',
      explicacion: 'Cuando llega a cero, el router que lo tenga tira el paquete.',
    },
    {
      tipo: 'necesita',
      desde: 'ip/trozos',
      hacia: 'ip/longitud',
      explicacion: 'Al partir un paquete, cada trozo lleva su propia longitud y el sitio que le toca.',
    },
    {
      tipo: 'acuerda',
      desde: 'ip/origen',
      hacia: 'tcp/puerto-origen',
      explicacion: 'Juntos dicen quién llama. Un router con NAT cambia los dos.',
    },
    {
      tipo: 'acuerda',
      desde: 'ip/destino',
      hacia: 'tcp/puerto-destino',
      explicacion: 'Juntos dicen a qué programa de qué máquina va.',
    },
    {
      tipo: 'controla',
      desde: 'tcp/banderas',
      hacia: 'tcp/secuencia',
      explicacion:
        'Con SYN, ese número es el del comienzo. En los demás paquetes es el del primer byte de datos.',
    },
    {
      tipo: 'controla',
      desde: 'tcp/banderas',
      hacia: 'tcp/confirmacion',
      explicacion: 'Sin la bandera ACK, nadie mira ese campo.',
    },
    {
      tipo: 'describe',
      desde: 'tcp/longitud',
      hacia: 'tcp/opciones',
      explicacion: 'Diez grupos menos los cinco fijos dejan 20 bytes de opciones.',
    },
    {
      tipo: 'protege',
      desde: 'tcp/suma',
      hacia: 'tcp',
      explicacion: 'Cubre la cabecera y los datos.',
    },
    {
      tipo: 'necesita',
      desde: 'tcp/ventana',
      hacia: 'tcp/opciones/escala',
      explicacion: 'Desde el paquete siguiente, la ventana de verdad es el número del campo por 1024.',
    },
    {
      tipo: 'necesita',
      desde: 'tcp/urgente',
      hacia: 'tcp/banderas',
      explicacion: 'Tenía su propia bandera, URG. Sin ella el campo no significa nada.',
    },
    {
      tipo: 'necesita',
      desde: 'tcp/opciones/salteadas',
      hacia: 'tcp/secuencia',
      explicacion: 'Los huecos se dicen con números de secuencia.',
    },
    {
      tipo: 'necesita',
      desde: 'tcp/opciones/segmento',
      hacia: 'ip/trozos',
      explicacion: 'Se elige un tamaño que quepa en un paquete, para que no haya que partir ninguno.',
    },
    {
      tipo: 'acuerda',
      desde: 'tcp/opciones/tiempo',
      hacia: 'tcp/confirmacion',
      explicacion: 'La hora vuelve en el paquete que confirma los datos.',
    },
    {
      tipo: 'precede',
      desde: 'tcp/opciones/relleno',
      hacia: 'tcp/opciones/escala',
      explicacion: 'Rellena hasta que la siguiente acaba en un múltiplo de cuatro.',
    },
  ],
  recorridos: [
    {
      id: 'por-el-camino',
      titulo: 'Lo que mira cada uno por el camino',
      pasos: [
        { pieza: 'ip/destino', texto: 'El router lee a dónde va y elige un cable.' },
        { pieza: 'ip/vida', texto: 'Le resta uno al tiempo de vida.' },
        {
          pieza: 'ip/suma',
          texto: 'Y vuelve a calcular la suma de la cabecera, porque ha cambiado un byte.',
        },
        { pieza: 'ip/protocolo', texto: 'Ya en su destino, el núcleo ve el 6 y se lo da a TCP.' },
        { pieza: 'tcp/puerto-destino', texto: 'TCP busca quién escucha en el 7777.' },
        { pieza: 'tcp/banderas', texto: 'Es un SYN, así que prepara una conexión nueva y contesta.' },
      ],
    },
    {
      id: 'lo-que-se-acuerda',
      titulo: 'Lo que queda acordado para toda la conexión',
      pasos: [
        { pieza: 'tcp/secuencia', texto: 'Desde qué número se cuentan los bytes.' },
        { pieza: 'tcp/opciones/segmento', texto: 'Cuánto cabe en cada segmento.' },
        { pieza: 'tcp/opciones/escala', texto: 'Por cuánto hay que multiplicar las ventanas.' },
        { pieza: 'tcp/opciones/salteadas', texto: 'Que se pueden confirmar trozos sueltos.' },
        { pieza: 'tcp/opciones/tiempo', texto: 'Que cada paquete llevará la hora.' },
      ],
    },
  ],
  fuentes: [ip('§3.1'), tcp('§3.1 y §3.5'), opciones('§2 y §3')],
};

export default diseccion;
