import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PEP492 = '09-2015-pep-0492-coroutines-async-await';
const OSTEP = 'ostep-2023-ch33';

/** Es ejemplos/asincronia/bucle/bucle.py, sin los comentarios. */
const texto = `class Futuro:
    def __init__(self):
        self.ha_llegado, self.valor, self.despues = False, None, []

    def llega(self, valor):
        self.ha_llegado, self.valor = True, valor
        listas.extend(self.despues)

    def __await__(self):
        if not self.ha_llegado:
            yield self
        return self.valor

listas = deque()
vigia = select.epoll()
esperan = {}

def se_puede_leer(conexion):
    futuro = esperan[conexion.fileno()] = Futuro()
    vigia.register(conexion, select.EPOLLIN)
    return futuro

def lanza(corutina):
    listas.append(lambda: sigue(corutina))

def sigue(corutina):
    try:
        futuro = corutina.send(None)
    except StopIteration:
        return
    futuro.despues.append(lambda: sigue(corutina))

def gira():
    while True:
        while listas:
            listas.popleft()()
        for numero, _ in vigia.poll():
            vigia.unregister(numero)
            esperan.pop(numero).llega(None)
`;

const diseccion: Diseccion = {
  id: 'dis-bucle-de-eventos',
  titulo: 'Un bucle de eventos entero',
  pregunta: '¿Quién hace seguir a una función que se ha parado a esperar?',
  gramatica: 'python',
  texto,
  seLee:
    'Una corutina corre hasta que espera un futuro, y en él se apunta cómo hacerla seguir. Cuando el sistema dice que hay algo que leer, el futuro llega y lo que tenía apuntado pasa a la cola. El bucle vacía la cola y vuelve a preguntar.',
  tramos: {
    futuro: [{ linea: 1, columna: 1, lineaFinal: 12, columnaFinal: 26 }],
    'futuro/estado': [{ linea: 3, columna: 9, lineaFinal: 3, columnaFinal: 68 }],
    'futuro/llega': [{ linea: 5, columna: 5, lineaFinal: 7, columnaFinal: 36 }],
    'futuro/await': [{ linea: 9, columna: 5, lineaFinal: 12, columnaFinal: 26 }],
    'futuro/await/yield': [{ linea: 11, columna: 13, lineaFinal: 11, columnaFinal: 23 }],
    listas: [{ linea: 14, columna: 1, lineaFinal: 14, columnaFinal: 17 }],
    vigia: [{ linea: 15, columna: 1, lineaFinal: 15, columnaFinal: 23 }],
    esperan: [{ linea: 16, columna: 1, lineaFinal: 16, columnaFinal: 13 }],
    'se-puede-leer': [{ linea: 18, columna: 1, lineaFinal: 21, columnaFinal: 18 }],
    lanza: [{ linea: 23, columna: 1, lineaFinal: 24, columnaFinal: 43 }],
    sigue: [{ linea: 26, columna: 1, lineaFinal: 31, columnaFinal: 51 }],
    'sigue/send': [{ linea: 28, columna: 18, lineaFinal: 28, columnaFinal: 37 }],
    'sigue/final': [{ linea: 29, columna: 5, lineaFinal: 30, columnaFinal: 15 }],
    'sigue/apunta': [{ linea: 31, columna: 5, lineaFinal: 31, columnaFinal: 51 }],
    gira: [{ linea: 33, columna: 1, lineaFinal: 39, columnaFinal: 44 }],
    'gira/cola': [{ linea: 35, columna: 9, lineaFinal: 36, columnaFinal: 31 }],
    'gira/duerme': [{ linea: 37, columna: 26, lineaFinal: 37, columnaFinal: 38 }],
    'gira/entrega': [{ linea: 38, columna: 13, lineaFinal: 39, columnaFinal: 44 }],
  },
  piezas: [
    {
      id: 'futuro',
      padre: null,
      nombre: 'Lo que se espera',
      ingles: 'future',
      categoria: 'ilustracion',
      queEs: 'Un objeto por cada espera. Une a quien necesita algo con quien sabrá que ha llegado.',
      porQue:
        'Las dos partes no se conocen. La corutina no sabe de conexiones, y el bucle no sabe de saludos.',
      termino: 'futuro',
      cita: { recurso: PEP492, lugar: '«Await Expression»' },
    },
    {
      id: 'futuro/estado',
      padre: 'futuro',
      nombre: 'Si ha llegado, qué y a quién avisar',
      categoria: 'ilustracion',
      queEs: 'Empieza pendiente, sin valor y sin nadie apuntado.',
      porQue: 'La lista está vacía porque el futuro se crea antes de que alguien lo espere.',
    },
    {
      id: 'futuro/llega',
      padre: 'futuro',
      nombre: 'La llegada',
      categoria: 'ilustracion',
      queEs: 'Guarda el valor y pasa a la cola lo que había apuntado.',
      porQue:
        'No llama a esas funciones, solo las pone en la cola. Si las llamara, una corutina correría dentro de otra y nadie sabría por dónde va.',
    },
    {
      id: 'futuro/await',
      padre: 'futuro',
      nombre: 'Lo que hace `await`',
      categoria: 'norma',
      queEs: 'Python llama a esta función cuando alguien escribe `await` delante de un futuro.',
      porQue: 'Si el valor ya está, sigue sin pararse. Un `await` no siempre cede el turno.',
      cita: { recurso: PEP492, lugar: '«Await Expression»' },
    },
    {
      id: 'futuro/await/yield',
      padre: 'futuro/await',
      nombre: 'La única parada del programa',
      categoria: 'ilustracion',
      queEs: 'Detiene a todas las corutinas que haya entre este punto y el bucle, y le entrega el futuro.',
      porQue: 'Al final de cualquier cadena de `await` hay un `yield`, y en este programa es siempre este.',
      sinElla: 'Nadie se pararía nunca, y el primer cliente callado atascaría a los demás.',
    },
    {
      id: 'listas',
      padre: null,
      nombre: 'La cola de lo que ya se puede hacer',
      ingles: 'ready queue',
      categoria: 'ilustracion',
      queEs: 'Funciones sin argumentos que esperan su turno, por orden de llegada.',
      porQue: 'Se guardan como funciones para que al bucle le dé igual qué hacen.',
    },
    {
      id: 'vigia',
      padre: null,
      nombre: 'Quien pregunta al sistema',
      ingles: 'epoll',
      categoria: 'implementacion',
      queEs: 'Un objeto de Linux con la lista de conexiones que interesan.',
      porQue: 'El núcleo es el que recibe los mensajes, y el único que sabe de quién son.',
      cita: { recurso: '16_lib_2016_aosa_500l_web_crawler_asyncio_coroutines', lugar: '«Async»' },
    },
    {
      id: 'esperan',
      padre: null,
      nombre: 'Qué futuro espera a cada conexión',
      categoria: 'ilustracion',
      queEs: 'Del número que da el sistema al futuro que hay que hacer llegar.',
      porQue: 'El sistema solo habla de descriptores, y no sabe nada de corutinas.',
      sinElla: 'Se sabría qué conexión tiene algo, y no a quién avisar.',
    },
    {
      id: 'se-puede-leer',
      padre: null,
      nombre: 'Pedir que avisen',
      categoria: 'ilustracion',
      queEs: 'Apunta la conexión en el vigía y devuelve enseguida un futuro.',
      porQue: 'No lee nada. Solo prepara el aviso, y quien quiera esperar que espere.',
    },
    {
      id: 'lanza',
      padre: null,
      nombre: 'Poner a andar una corutina',
      categoria: 'ilustracion',
      queEs: 'La mete en la cola para que empiece cuando le toque.',
      porQue: 'Quien la lanza no la espera. Por eso el servidor puede seguir aceptando gente.',
    },
    {
      id: 'sigue',
      padre: null,
      nombre: 'Un paso de una corutina',
      categoria: 'ilustracion',
      queEs: 'La hace correr hasta que se pare y se ocupa de que alguien la haga seguir.',
      porQue:
        'Es el planificador de `turnos.py`, de corutinas. Aquel la volvía a poner en la cola sin más, y este espera a que llegue lo que ha pedido.',
    },
    {
      id: 'sigue/send',
      padre: 'sigue',
      nombre: 'Correr hasta la parada siguiente',
      categoria: 'ilustracion',
      queEs: 'Reanuda la corutina. Lo que da es el futuro que ha llegado hasta aquí desde el `yield`.',
      porQue: 'Todo lo que hace el servidor por un cliente ocurre dentro de esta llamada.',
    },
    {
      id: 'sigue/final',
      padre: 'sigue',
      nombre: 'Cuando acaba',
      categoria: 'norma',
      queEs: 'Una corutina que termina lanza `StopIteration`, como un generador.',
      porQue: 'No queda nada que apuntar. Se olvida y su memoria se suelta.',
    },
    {
      id: 'sigue/apunta',
      padre: 'sigue',
      nombre: 'Lo que queda por hacer',
      categoria: 'ilustracion',
      queEs:
        'Deja escrito en el futuro que, cuando llegue, hay que volver a llamar a `sigue` con esta corutina.',
      porQue: 'La corutina recuerda por dónde iba, así que con tenerla a ella basta.',
      termino: 'continuacion',
      sinElla: 'La corutina se quedaría parada para siempre, sin que nadie lo notara.',
    },
    {
      id: 'gira',
      padre: null,
      nombre: 'El bucle',
      ingles: 'event loop',
      categoria: 'ilustracion',
      queEs: 'Hace lo que hay en la cola, duerme hasta que pase algo y vuelta a empezar.',
      porQue: 'Es el único hilo del servidor, y pasa aquí toda su vida.',
      termino: 'bucle-de-eventos',
      cita: { recurso: OSTEP, lugar: '§33.1, pp. 1 y 2' },
    },
    {
      id: 'gira/cola',
      padre: 'gira',
      nombre: 'Vaciar la cola',
      categoria: 'ilustracion',
      queEs: 'Saca la primera función y la llama. Los paréntesis del final son esa llamada.',
      porQue: 'Mientras quede algo por hacer no se duerme.',
    },
    {
      id: 'gira/duerme',
      padre: 'gira',
      nombre: 'La única línea que duerme',
      categoria: 'ilustracion',
      queEs: 'El hilo se queda parado hasta que alguna conexión tenga algo, y da las que lo tienen.',
      porQue: 'Con todos callados no gasta nada de procesador.',
      sinElla: 'Habría que mirar las conexiones una por una sin parar.',
    },
    {
      id: 'gira/entrega',
      padre: 'gira',
      nombre: 'Repartir los avisos',
      categoria: 'ilustracion',
      queEs: 'Quita la conexión del vigía, busca su futuro y lo hace llegar.',
      porQue: 'Se quita porque cada futuro sirve para una vez. La corutina pedirá otro si quiere leer más.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'sigue/send',
      hacia: 'sigue/final',
      explicacion: 'Si no hay más paradas, acaba.',
    },
    { tipo: 'alimenta', desde: 'futuro/llega', hacia: 'listas', explicacion: 'Mete lo que tenía apuntado.' },
    {
      tipo: 'alimenta',
      desde: 'futuro/await/yield',
      hacia: 'sigue/send',
      explicacion: 'El futuro sale por aquí y se recoge allí.',
    },
    { tipo: 'alimenta', desde: 'lanza', hacia: 'listas', explicacion: 'Pone el primer paso.' },
    { tipo: 'alimenta', desde: 'sigue/apunta', hacia: 'futuro/estado', explicacion: 'Se añade a `despues`.' },
    {
      tipo: 'alimenta',
      desde: 'se-puede-leer',
      hacia: 'esperan',
      explicacion: 'Apunta de quién es el aviso.',
    },
    {
      tipo: 'alimenta',
      desde: 'se-puede-leer',
      hacia: 'vigia',
      explicacion: 'Le dice al sistema que esta interesa.',
    },
    {
      tipo: 'espera',
      desde: 'gira/duerme',
      hacia: 'vigia',
      explicacion: 'Duerme hasta que el sistema conteste.',
    },
    { tipo: 'necesita', desde: 'gira/entrega', hacia: 'esperan', explicacion: 'Del número saca el futuro.' },
    {
      tipo: 'controla',
      desde: 'gira/entrega',
      hacia: 'futuro/llega',
      explicacion: 'Es quien lo hace llegar.',
    },
    {
      tipo: 'controla',
      desde: 'gira/cola',
      hacia: 'sigue',
      explicacion: 'Casi todo lo que hay en la cola son pasos de corutinas.',
    },
  ],
  recorridos: [
    {
      id: 'ana',
      titulo: 'Lo que pasa cuando Ana habla',
      pasos: [
        { pieza: 'futuro/await/yield', texto: 'La corutina de Ana lleva un rato parada aquí.' },
        { pieza: 'gira/duerme', texto: 'El hilo duerme. Llega un mensaje de Ana y el sistema lo despierta.' },
        { pieza: 'gira/entrega', texto: 'Con el número de su conexión se encuentra el futuro.' },
        { pieza: 'futuro/llega', texto: 'Llega, y lo que tenía apuntado pasa a la cola.' },
        { pieza: 'gira/cola', texto: 'El bucle saca ese paso y lo llama.' },
        { pieza: 'sigue/send', texto: 'La corutina de Ana sigue, lee, contesta y vuelve a esperar.' },
        { pieza: 'sigue/apunta', texto: 'Se apunta en el futuro nuevo, y otra vez al principio.' },
      ],
    },
  ],
  fuentes: [
    { recurso: PEP492, lugar: '«Await Expression»' },
    { recurso: OSTEP, lugar: '§33.1 y §33.2, pp. 1 a 3' },
  ],
};

export default diseccion;
