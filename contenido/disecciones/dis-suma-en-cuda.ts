import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GUIA = '17-2026-nvidia-cuda-programming-guide-13-5';
const guia = (lugar: string) => ({ recurso: GUIA, lugar });

/** El kernel y el lanzamiento de `ejemplos/primer-kernel/suma/suma.cu`. */
const texto = `__global__ void suma(const float* a, const float* b, float* c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];
}

suma<<<(n + 255) / 256, 256>>>(ga, gb, gc, n);
`;

const lineas = texto.split('\n');

/** El trozo de una línea que dice exactamente eso. */
const trozo = (linea: number, que: string) => {
  const columna = (lineas[linea - 1] ?? '').indexOf(que) + 1;
  return { linea, columna, lineaFinal: linea, columnaFinal: columna + que.length };
};

const diseccion: Diseccion = {
  id: 'dis-suma-en-cuda',
  titulo: 'El kernel `suma` y la línea que lo lanza',
  pregunta: '¿Qué dice cada parte, y quién la lee?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Es una función para la GPU que recibe tres punteros y un entero. Cada hilo calcula su número con el del bloque, el tamaño del bloque y el suyo dentro de él, y si no se pasa de n hace una suma. Abajo, la CPU la lanza con los bloques que hagan falta, de 256 hilos cada uno.',
  tramos: {
    firma: [trozo(1, '__global__ void suma(const float* a, const float* b, float* c, int n)')],
    'firma/global': [trozo(1, '__global__')],
    'firma/void': [trozo(1, 'void')],
    'firma/punteros': [trozo(1, 'const float* a, const float* b, float* c')],
    'firma/n': [trozo(1, 'int n')],
    indice: [trozo(2, 'int i = blockIdx.x * blockDim.x + threadIdx.x;')],
    'indice/bloque': [trozo(2, 'blockIdx.x')],
    'indice/tamano': [trozo(2, 'blockDim.x')],
    'indice/hilo': [trozo(2, 'threadIdx.x')],
    guarda: [trozo(3, 'if (i < n)')],
    cuenta: [trozo(3, 'c[i] = a[i] + b[i];')],
    lanzar: [trozo(6, 'suma<<<(n + 255) / 256, 256>>>(ga, gb, gc, n);')],
    'lanzar/bloques': [trozo(6, '(n + 255) / 256')],
    'lanzar/hilos': [trozo(6, ', 256>>>')],
    'lanzar/argumentos': [trozo(6, '(ga, gb, gc, n)')],
  },
  piezas: [
    {
      id: 'firma',
      padre: null,
      nombre: 'La declaración',
      categoria: 'implementacion',
      queEs: 'Dice que `suma` es un kernel y qué recibe.',
      porQue:
        'La leen los dos lados. La GPU ejecuta el cuerpo y la CPU necesita saber qué argumentos mandar.',
      sinElla: 'No habría nada que lanzar.',
      cita: guia('§2.1.2.1'),
    },
    {
      id: 'firma/global',
      padre: 'firma',
      nombre: 'Que es para la GPU',
      categoria: 'implementacion',
      queEs: 'Marca una función que se compila para la GPU y se puede lanzar desde la CPU.',
      porQue: 'El archivo tiene código para las dos, y hay que decir cuál es cuál.',
      sinElla: 'Sería una función de la CPU, y `blockIdx` no significaría nada en ella.',
      termino: 'espacio-de-ejecucion',
      cita: guia('§2.1.2.1 y §5.4.1.1'),
    },
    {
      id: 'firma/void',
      padre: 'firma',
      nombre: 'Que no devuelve nada',
      categoria: 'implementacion',
      queEs: 'Un kernel tiene que ser `void`.',
      porQue:
        'Lo ejecutan un millón de hilos, y quien lo lanza no se queda a esperar. Los resultados van a la memoria.',
      cita: guia('§5.4.1.1'),
    },
    {
      id: 'firma/punteros',
      padre: 'firma',
      nombre: 'Las tres listas',
      categoria: 'implementacion',
      queEs: 'Direcciones de la memoria de la tarjeta. Las dos primeras son solo para leer.',
      porQue: 'Se copian las direcciones, que son 24 bytes. Los datos ya están allí.',
      sinElla: 'El hilo no sabría de dónde leer.',
    },
    {
      id: 'firma/n',
      padre: 'firma',
      nombre: 'Cuántos hay',
      categoria: 'implementacion',
      queEs: 'Se pasa por valor, y todos los hilos ven el mismo.',
      porQue: 'Un puntero no dice dónde acaba la lista.',
      sinElla: 'Los hilos que sobran no se enterarían de que sobran.',
    },
    {
      id: 'indice',
      padre: null,
      nombre: 'Qué me toca',
      categoria: 'implementacion',
      queEs: 'El número de este hilo entre todos los del lanzamiento, contando desde cero.',
      porQue: 'Es lo único que distingue a un hilo de otro. El resto del código es el mismo.',
      sinElla: 'Todos harían la misma suma.',
      cita: guia('§2.1.2.3'),
    },
    {
      id: 'indice/bloque',
      padre: 'indice',
      nombre: 'El número del bloque',
      categoria: 'implementacion',
      queEs: 'De 0 a 3906 en este lanzamiento. Es el mismo para los 256 hilos del bloque.',
      porQue: 'Los bloques anteriores se han quedado con los primeros números.',
      termino: 'rejilla',
      cita: guia('§2.1.2.3'),
    },
    {
      id: 'indice/tamano',
      padre: 'indice',
      nombre: 'Los hilos de cada bloque',
      categoria: 'implementacion',
      queEs: 'El 256 que se ha escrito al lanzar.',
      porQue: 'Así el kernel sirve con cualquier tamaño, y nadie tiene que repetir el número aquí.',
      termino: 'configuracion-de-ejecucion',
      cita: guia('§2.1.2.3'),
    },
    {
      id: 'indice/hilo',
      padre: 'indice',
      nombre: 'El número del hilo',
      categoria: 'implementacion',
      queEs: 'De 0 a 255. Se repite en todos los bloques.',
      porQue: 'Dentro del bloque, cada uno coge el siguiente.',
      termino: 'hilo-cuda',
      cita: guia('§2.1.2.3'),
    },
    {
      id: 'guarda',
      padre: null,
      nombre: 'La guarda',
      categoria: 'implementacion',
      queEs: 'Deja sin trabajo a los hilos que se pasan del final.',
      porQue: 'Los hilos se lanzan por bloques enteros, y casi nunca cuadran con los datos.',
      sinElla: 'Escribirían fuera de la lista, y CUDA no diría nada.',
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: 'La cuenta',
      categoria: 'implementacion',
      queEs: 'Lee dos números, los suma y guarda el resultado.',
      porQue: 'Es la misma línea que había en el bucle de la CPU.',
      sinElla: 'El kernel no haría nada, y tardaría casi lo mismo.',
    },
    {
      id: 'lanzar',
      padre: null,
      nombre: 'El lanzamiento',
      categoria: 'implementacion',
      queEs: 'Lo ejecuta la CPU, una vez. Deja el encargo y sigue.',
      porQue: 'Es lo que sustituye al `for`.',
      sinElla: 'El kernel estaría en el ejecutable y nadie lo usaría.',
      termino: 'configuracion-de-ejecucion',
      cita: guia('§2.1.2.2.1'),
    },
    {
      id: 'lanzar/bloques',
      padre: 'lanzar',
      nombre: 'Cuántos bloques',
      categoria: 'implementacion',
      queEs: '`n` entre 256, redondeando hacia arriba.',
      porQue: 'Si sobra un solo número, hace falta otro bloque para él.',
      sinElla: 'Con `n / 256` se quedarían sin sumar los últimos.',
      termino: 'rejilla',
    },
    {
      id: 'lanzar/hilos',
      padre: 'lanzar',
      nombre: 'Cuántos hilos en cada uno',
      categoria: 'implementacion',
      queEs: '256. Como mucho pueden ser 1024.',
      porQue: 'Es un múltiplo de 32, y caben varios bloques en cada parte de la GPU.',
      termino: 'bloque-de-hilos',
      cita: guia('§2.1.2.2.1'),
    },
    {
      id: 'lanzar/argumentos',
      padre: 'lanzar',
      nombre: 'Los argumentos',
      categoria: 'implementacion',
      queEs: 'Como en cualquier llamada. Los tres punteros son de la memoria de la tarjeta.',
      porQue: 'Se copian una vez y los leen todos los hilos.',
      sinElla: 'No compilaría.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'firma/global',
      hacia: 'indice',
      explicacion: 'Solo en una función para la GPU existen `blockIdx` y las demás.',
    },
    {
      tipo: 'acuerda',
      desde: 'firma/void',
      hacia: 'lanzar',
      explicacion: 'Como no promete nada de vuelta, la CPU puede seguir sin esperar.',
    },
    {
      tipo: 'alimenta',
      desde: 'indice/hilo',
      hacia: 'cuenta',
      explicacion: 'Con él, cada hilo del bloque acaba en un sitio distinto de las listas.',
    },
    {
      tipo: 'alimenta',
      desde: 'lanzar/argumentos',
      hacia: 'firma',
      explicacion: 'Cada uno acaba en su parámetro, en el mismo orden.',
    },
    {
      tipo: 'controla',
      desde: 'lanzar/hilos',
      hacia: 'indice/tamano',
      explicacion: 'Lo que se escribe aquí es lo que vale allí.',
    },
    {
      tipo: 'controla',
      desde: 'lanzar/bloques',
      hacia: 'indice/bloque',
      explicacion: 'Decide hasta dónde llega.',
    },
    {
      tipo: 'alimenta',
      desde: 'indice',
      hacia: 'guarda',
      explicacion: 'La pregunta se hace con el número que ha salido.',
    },
    {
      tipo: 'protege',
      desde: 'guarda',
      hacia: 'cuenta',
      explicacion: 'Solo llega aquí quien tiene algo que sumar.',
    },
    {
      tipo: 'alimenta',
      desde: 'firma/n',
      hacia: 'guarda',
      explicacion: 'Es el límite con el que se compara.',
    },
    {
      tipo: 'alimenta',
      desde: 'firma/punteros',
      hacia: 'cuenta',
      explicacion: 'Dicen dónde están los números.',
    },
  ],
  recorridos: [
    {
      id: 'hilo-232',
      titulo: 'Lo que hace el hilo 232 del bloque 3',
      pasos: [
        { pieza: 'lanzar', texto: 'La CPU encarga 3907 bloques de 256 hilos, y él es uno de ellos.' },
        { pieza: 'indice/bloque', texto: 'Mira su bloque, el 3.' },
        { pieza: 'indice/tamano', texto: 'Lo multiplica por 256. Son 768 hilos por delante.' },
        { pieza: 'indice/hilo', texto: 'Suma los 232 que tiene delante en su bloque. Es el 1000.' },
        { pieza: 'guarda', texto: 'Mil es menos que un millón, así que sigue.' },
        { pieza: 'cuenta', texto: 'Suma los dos números que están en el sitio 1000 y acaba.' },
      ],
    },
  ],
  fuentes: [guia('§2.1.2 y §5.4.1.1')],
};

export default diseccion;
