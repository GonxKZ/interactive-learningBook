import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ECK = '09-2022-eck-introduction-to-programming-using-java-9th-edition';
const JAVADOC = '09-2026-java-util-stream-package-javadoc';

const texto = `InputStream archivo = new FileInputStream("masas.txt");
BufferedReader texto = new BufferedReader(new InputStreamReader(archivo, StandardCharsets.UTF_8));
Stream<String> renglones = texto.lines();
double total = renglones.mapToDouble(Double::parseDouble).sum();
`;

const diseccion: Diseccion = {
  id: 'dis-sumar-un-archivo',
  titulo: 'De un archivo a una suma',
  pregunta: '¿Cuál de los dos *streams* abre el archivo, y cuál hace la cuenta?',
  gramatica: 'java',
  texto,
  fuentes: [
    { recurso: ECK, lugar: '§11.1, pp. 565 a 570' },
    { recurso: JAVADOC, lugar: '«Stream operations and pipelines»' },
  ],
  seLee:
    'archivo da los bytes de masas.txt, texto los convierte en letras y las junta en líneas, renglones es una tubería por la que pasan esas líneas, y total es la suma de los números que hay en ellas.',
  tramos: {
    archivo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 56 }],
    'archivo/abre': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 55 }],
    texto: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 99 }],
    'texto/lineas': [{ linea: 2, columna: 24, lineaFinal: 2, columnaFinal: 43 }],
    'texto/letras': [{ linea: 2, columna: 43, lineaFinal: 2, columnaFinal: 97 }],
    'texto/letras/codificacion': [{ linea: 2, columna: 74, lineaFinal: 2, columnaFinal: 96 }],
    renglones: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 42 }],
    'renglones/lines': [{ linea: 3, columna: 28, lineaFinal: 3, columnaFinal: 41 }],
    total: [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 65 }],
    'total/convierte': [{ linea: 4, columna: 26, lineaFinal: 4, columnaFinal: 58 }],
    'total/convierte/funcion': [{ linea: 4, columna: 38, lineaFinal: 4, columnaFinal: 57 }],
    'total/suma': [{ linea: 4, columna: 59, lineaFinal: 4, columnaFinal: 64 }],
  },
  piezas: [
    {
      id: 'archivo',
      padre: null,
      nombre: 'El flujo de bytes',
      ingles: 'input stream',
      categoria: 'norma',
      queEs: 'Un objeto que da los bytes del archivo, uno detrás de otro.',
      porQue: 'Es el único de los cuatro que habla con el sistema operativo.',
      cita: { recurso: ECK, lugar: '§11.1.1, pp. 566 y 567' },
    },
    {
      id: 'archivo/abre',
      padre: 'archivo',
      nombre: '`new FileInputStream(…)`',
      categoria: 'norma',
      queEs: 'Abre el archivo. Si no existe, salta aquí una `FileNotFoundException`.',
      porQue: 'Desde este momento el proceso tiene un descriptor ocupado, hasta que alguien lo cierre.',
      sinElla: 'No habría de dónde leer.',
    },
    {
      id: 'texto',
      padre: null,
      nombre: 'Las capas que lo convierten en texto',
      categoria: 'norma',
      queEs: 'Dos objetos, uno dentro de otro, con el flujo de bytes en el centro.',
      porQue: 'Cada uno añade una cosa y le pide lo demás al que lleva dentro.',
      cita: { recurso: ECK, lugar: '§11.1.2, p. 568' },
    },
    {
      id: 'texto/letras',
      padre: 'texto',
      nombre: '`InputStreamReader`',
      categoria: 'norma',
      queEs: 'El que convierte los bytes en letras.',
      porQue: 'En UTF-8 una letra puede ocupar varios bytes. Si le llega media, espera al resto.',
      sinElla: 'La capa de fuera pide letras y se le darían bytes. No compila.',
      cita: { recurso: ECK, lugar: '§11.1.3, p. 569' },
    },
    {
      id: 'texto/letras/codificacion',
      padre: 'texto/letras',
      nombre: '`StandardCharsets.UTF_8`',
      categoria: 'norma',
      queEs: 'Con qué codificación está escrito el archivo.',
      porQue: 'El archivo no lo dice en ninguna parte. Lo tiene que saber quien escribe el programa.',
      sinElla: 'Se usaría la que tenga puesta la máquina virtual.',
      cita: { recurso: ECK, lugar: '§11.1.3, p. 570' },
    },
    {
      id: 'texto/lineas',
      padre: 'texto',
      nombre: '`BufferedReader`',
      categoria: 'norma',
      queEs: 'Guarda unas miles de letras y las sabe dar por líneas.',
      porQue: 'De él salen `readLine` y `lines`.',
      sinElla: 'Habría que buscar los saltos de línea letra a letra.',
      cita: { recurso: ECK, lugar: '§11.1.4, p. 570' },
    },
    {
      id: 'renglones',
      padre: null,
      nombre: 'La tubería',
      ingles: 'stream',
      categoria: 'norma',
      queEs: 'Un `Stream` por el que pasarán las líneas.',
      porQue: 'Aquí todavía no ha leído ninguna. Solo sabe a quién pedírselas.',
      cita: { recurso: JAVADOC, lugar: '«Stream operations and pipelines»' },
    },
    {
      id: 'renglones/lines',
      padre: 'renglones',
      nombre: '`texto.lines()`',
      categoria: 'norma',
      queEs: 'El sitio donde se tocan los dos *streams*.',
      porQue: 'Devuelve una tubería que tiene por fuente las líneas de un flujo.',
      sinElla: 'El programa seguiría con un bucle y `readLine`.',
      cita: { recurso: ECK, lugar: '§11.1.4, p. 570' },
    },
    {
      id: 'total',
      padre: null,
      nombre: 'La cuenta',
      categoria: 'norma',
      queEs: 'Añade una operación a la tubería y la pone en marcha.',
      porQue: 'En esta línea se lee el archivo entero.',
    },
    {
      id: 'total/convierte',
      padre: 'total',
      nombre: '`mapToDouble(…)`',
      categoria: 'norma',
      queEs: 'Cambia cada línea por el número que hay en ella. Lo que sale es otra tubería, de `double`.',
      porQue: 'Las líneas son texto y no se pueden sumar.',
      sinElla: '`Stream<String>` no tiene `sum`.',
    },
    {
      id: 'total/convierte/funcion',
      padre: 'total/convierte',
      nombre: '`Double::parseDouble`',
      ingles: 'method reference',
      categoria: 'norma',
      queEs: 'La función que lee un número escrito con letras.',
      porQue:
        'Con los dos dobles puntos se da el método sin llamarlo. Es lo mismo que `linea -> Double.parseDouble(linea)`.',
    },
    {
      id: 'total/suma',
      padre: 'total',
      nombre: '`sum()`',
      ingles: 'terminal operation',
      categoria: 'norma',
      queEs: 'Pide los números, los suma y devuelve el total.',
      porQue: 'Es la que hace que se empiece a leer.',
      sinElla: 'No se leería ni una línea.',
      cita: { recurso: JAVADOC, lugar: '«Stream operations and pipelines»' },
    },
  ],
  relaciones: [
    {
      tipo: 'posee',
      desde: 'archivo',
      hacia: 'archivo/abre',
      explicacion: 'La variable guarda el objeto que abrió el archivo, y por ella se puede cerrar.',
    },
    {
      tipo: 'traduce',
      desde: 'texto/letras/codificacion',
      hacia: 'texto/letras',
      explicacion: 'Le dice qué letra sale de cada grupo de bytes.',
    },
    {
      tipo: 'transforma',
      desde: 'renglones/lines',
      hacia: 'renglones',
      explicacion: 'De un flujo de letras hace una tubería de líneas.',
    },
    {
      tipo: 'transforma',
      desde: 'total/convierte/funcion',
      hacia: 'total/convierte',
      explicacion: '`mapToDouble` la llama una vez por línea.',
    },
    {
      tipo: 'alimenta',
      desde: 'archivo',
      hacia: 'texto/letras',
      explicacion: 'Le da bytes cuando se los pide.',
    },
    {
      tipo: 'alimenta',
      desde: 'texto/letras',
      hacia: 'texto/lineas',
      explicacion: 'Le da letras.',
    },
    {
      tipo: 'alimenta',
      desde: 'texto/lineas',
      hacia: 'renglones',
      explicacion: 'Cada línea que saca entra en la tubería.',
    },
    {
      tipo: 'controla',
      desde: 'total/suma',
      hacia: 'renglones',
      explicacion: 'Mientras no se la llama, por la tubería no pasa nada.',
    },
    {
      tipo: 'alimenta',
      desde: 'total/convierte',
      hacia: 'total/suma',
      explicacion: 'Le va dando los números de uno en uno.',
    },
  ],
  recorridos: [
    {
      id: 'una-linea',
      titulo: 'El viaje de una línea',
      pasos: [
        { pieza: 'total/suma', texto: 'Alguien pide la suma, y ahí empieza todo.' },
        { pieza: 'archivo', texto: 'Del archivo salen los bytes 49, 46, 53 y 10.' },
        { pieza: 'texto/letras', texto: 'Son las letras `1`, `.`, `5` y un salto de línea.' },
        { pieza: 'texto/lineas', texto: 'Al llegar al salto hay una línea, `1.5`.' },
        { pieza: 'total/convierte', texto: 'El texto `1.5` se cambia por el número 1,5.' },
        { pieza: 'total/suma', texto: 'Se añade a lo que se llevaba.' },
      ],
    },
  ],
};

export default diseccion;
