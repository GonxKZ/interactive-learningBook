import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const RFC = (lugar: string) => ({ recurso: 'thurlow-2009-rfc5531-onc-rpc', lugar });

/** Lo que escribe `rpcgen -l taquilla.x`, en el ejemplo `rpcgen`. */
const texto = `compra_1(persona *argp, CLIENT *clnt)
{
    static int clnt_res;

    memset((char *)&clnt_res, 0, sizeof(clnt_res));
    if (clnt_call (clnt, COMPRA,
        (xdrproc_t) xdr_persona, (caddr_t) argp,
        (xdrproc_t) xdr_int, (caddr_t) &clnt_res,
        TIMEOUT) != RPC_SUCCESS) {
        return (NULL);
    }
    return (&clnt_res);
}
`;

const tramo = (linea: number, columna: number, columnaFinal: number) =>
  [{ linea, columna, lineaFinal: linea, columnaFinal }] as const;

const diseccion: Diseccion = {
  id: 'dis-un-cabo-de-rpcgen',
  titulo: 'Un cabo escrito por rpcgen',
  pregunta:
    '¿En qué línea sale la llamada hacia la otra máquina, y qué se le cuenta a quien llamó si algo va mal?',
  gramatica: 'c',
  texto,
  seLee:
    'Para comprar, manda por esta conexión una petición del procedimiento COMPRA con la persona que me dan, espera un entero y dame su dirección. Si no ha ido bien, dame un puntero nulo.',
  tramos: {
    persona: tramo(1, 10, 23),
    conexion: tramo(1, 25, 37),
    sitio: tramo(3, 5, 25),
    limpia: tramo(5, 5, 52),
    llamada: [{ linea: 6, columna: 9, lineaFinal: 9, columnaFinal: 17 }],
    'llamada/procedimiento': tramo(6, 26, 32),
    'llamada/ida': tramo(7, 9, 48),
    'llamada/vuelta': tramo(8, 9, 49),
    'llamada/plazo': tramo(9, 9, 16),
    fallo: [
      { linea: 9, columna: 18, lineaFinal: 9, columnaFinal: 32 },
      { linea: 10, columna: 9, lineaFinal: 10, columnaFinal: 23 },
    ],
    resultado: tramo(12, 5, 24),
  },
  piezas: [
    {
      id: 'persona',
      padre: null,
      nombre: 'El argumento',
      categoria: 'implementacion',
      queEs: 'La dirección de una estructura con el nombre de quien compra.',
      porQue: 'El lenguaje de rpcgen da a cada función un solo argumento, así que todo va en una estructura.',
      sinElla: 'El servidor sabría que alguien quiere una entrada y no para quién.',
      detalle: ['La dirección no sale de esta máquina. Lo que viaja es una copia de lo que hay en ella.'],
    },
    {
      id: 'conexion',
      padre: null,
      nombre: 'Con quién se habla',
      categoria: 'implementacion',
      queEs:
        'Lo que se guardó al enlazar con el servidor, su dirección y qué servicio y qué versión se piden.',
      porQue: 'La misma función sirve para llamar a cualquier taquilla. Cambia solo este argumento.',
      sinElla: 'Habría que buscar al servidor en cada llamada.',
      detalle: [
        'Es lo primero que delata que la llamada es remota. Una función local de comprar no lo pediría.',
      ],
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'El sitio del resultado',
      categoria: 'implementacion',
      queEs: 'Un entero que existe durante todo el programa, porque es `static`.',
      porQue: 'La función devuelve una dirección, y lo que hay en ella tiene que seguir ahí cuando acabe.',
      detalle: [
        'Es el mismo entero en todas las llamadas. La segunda compra pisa el resultado de la primera, y dos hilos que compren a la vez se lo pisan uno a otro.',
      ],
    },
    {
      id: 'limpia',
      padre: null,
      nombre: 'Lo pone a cero',
      categoria: 'implementacion',
      queEs: 'Borra lo que dejó la compra anterior.',
      porQue:
        'Para sacar de los bytes un texto o una lista, la biblioteca pide memoria si encuentra un puntero nulo. Con basura dentro escribiría en cualquier sitio.',
      detalle: ['Con un entero no haría falta. rpcgen lo pone siempre, sin mirar el tipo.'],
    },
    {
      id: 'llamada',
      padre: null,
      nombre: '`clnt_call`',
      categoria: 'implementacion',
      queEs: 'La línea en que se sale de la máquina. Manda el paquete y espera la respuesta.',
      porQue: 'Repetir, esperar y comprobar es igual para todas las funciones, y está en la biblioteca.',
      sinElla: 'Cada cabo tendría que saber abrir sockets y repetir paquetes.',
      termino: 'llamada-a-procedimiento-remoto',
    },
    {
      id: 'llamada/procedimiento',
      padre: 'llamada',
      nombre: '`COMPRA`',
      categoria: 'norma',
      queEs: 'Un 1. Es el número que tiene esta función en la interfaz.',
      porQue: 'Por la red van números. El otro cabo tiene un `switch` con los mismos.',
      sinElla: 'El servidor no sabría a qué función llamar.',
      cita: RFC('§8.1'),
    },
    {
      id: 'llamada/ida',
      padre: 'llamada',
      nombre: 'Cómo se mete el argumento',
      categoria: 'implementacion',
      queEs: 'Una función que sabe pasar una persona a bytes, y la persona.',
      porQue: '`clnt_call` sirve para cualquier tipo, así que hay que darle quien lo sepa convertir.',
      sinElla: 'No habría manera de saber dónde acaba el nombre.',
      detalle: ['`xdr_persona` también la escribe rpcgen, en otro archivo.'],
    },
    {
      id: 'llamada/vuelta',
      padre: 'llamada',
      nombre: 'Cómo se saca el resultado',
      categoria: 'implementacion',
      queEs: 'La función que lee un entero y el sitio donde dejarlo.',
      porQue: 'La respuesta también son bytes.',
      sinElla: 'La respuesta llegaría y no habría dónde ponerla.',
    },
    {
      id: 'llamada/plazo',
      padre: 'llamada',
      nombre: 'El plazo',
      categoria: 'implementacion',
      queEs: 'Cuánto está dispuesto a esperar. rpcgen pone 25 segundos si no se le dice otra cosa.',
      porQue: 'El servidor puede no contestar nunca, y una llamada local no tiene ese problema.',
      sinElla: 'Con el servidor apagado, el programa se quedaría parado para siempre.',
    },
    {
      id: 'fallo',
      padre: null,
      nombre: 'Si no ha ido bien',
      categoria: 'implementacion',
      queEs: 'Cualquier cosa que no sea `RPC_SUCCESS` acaba en un puntero nulo.',
      porQue: 'Quien llama tiene que poder distinguir «butaca 0» de «no lo sé».',
      sinElla: 'El programa leería un cero y creería que es la butaca.',
      detalle: [
        'El nulo no dice si la entrada se ha vendido. Con `clnt_perror` se puede leer el motivo, y si el motivo es que se acabó el plazo, sigue sin saberse.',
      ],
      termino: 'fallo-parcial',
      cita: RFC('§5'),
    },
    {
      id: 'resultado',
      padre: null,
      nombre: 'Si ha ido bien',
      categoria: 'implementacion',
      queEs: 'Devuelve la dirección del entero de arriba.',
      porQue: 'Con un puntero se pueden contar las dos cosas, el valor y que no lo hay.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'persona',
      hacia: 'llamada/ida',
      explicacion: 'Es lo que se mete en el paquete.',
    },
    { tipo: 'alimenta', desde: 'conexion', hacia: 'llamada', explicacion: 'Dice a qué máquina va.' },
    {
      tipo: 'precede',
      desde: 'limpia',
      hacia: 'llamada',
      explicacion: 'Se borra lo viejo antes de esperar lo nuevo.',
    },
    { tipo: 'transforma', desde: 'limpia', hacia: 'sitio', explicacion: 'Lo deja a cero.' },
    {
      tipo: 'apunta',
      desde: 'llamada/vuelta',
      hacia: 'sitio',
      explicacion: 'Aquí se deja el entero que llega.',
    },
    {
      tipo: 'controla',
      desde: 'llamada/plazo',
      hacia: 'fallo',
      explicacion: 'Si se acaba antes de que haya respuesta, se sale por aquí.',
    },
    {
      tipo: 'controla',
      desde: 'llamada',
      hacia: 'fallo',
      explicacion: 'Lo que devuelve decide por dónde se sigue.',
    },
    { tipo: 'apunta', desde: 'resultado', hacia: 'sitio', explicacion: 'Es la dirección que se devuelve.' },
    {
      tipo: 'describe',
      desde: 'llamada/procedimiento',
      hacia: 'llamada',
      explicacion: 'Dice cuál de las funciones de la interfaz se pide.',
    },
  ],
  recorridos: [
    {
      id: 'una-compra',
      titulo: 'Una compra, de arriba abajo',
      pasos: [
        { pieza: 'persona', texto: 'Quien compra ha puesto su nombre en una estructura.' },
        { pieza: 'limpia', texto: 'Se borra el resultado de la compra anterior.' },
        { pieza: 'llamada/ida', texto: 'El nombre se copia en el paquete.' },
        { pieza: 'llamada', texto: 'Sale el paquete, y el programa se queda parado aquí.' },
        { pieza: 'llamada/vuelta', texto: 'Llega la respuesta y se saca de ella un entero.' },
        { pieza: 'resultado', texto: 'Quien llamó recibe la dirección de ese entero.' },
      ],
    },
    {
      id: 'nadie-contesta',
      titulo: 'Nadie contesta',
      pasos: [
        { pieza: 'llamada', texto: 'El paquete sale y no vuelve nada.' },
        { pieza: 'llamada/plazo', texto: 'Pasan los 25 segundos.' },
        { pieza: 'fallo', texto: 'Quien llamó recibe un puntero nulo, y no sabe si tiene entrada.' },
      ],
    },
  ],
  fuentes: [
    RFC('§5 y §8'),
    { recurso: '16_pap_1984_birrell_nelson_implementing_remote_procedure_calls', lugar: 'pp. 7-8' },
  ],
};

export default diseccion;
