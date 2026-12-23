import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const UTILES = '17-2026-nvidia-cuda-binary-utilities-13-5';
const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });

const texto = `ptxas info    : 0 bytes gmem
ptxas info    : Compiling entry function 'void mezclar<6>(float const*, float*)' for 'sm_89'
ptxas info    : Function properties for void mezclar<6>(float const*, float*)
    240 bytes stack frame, 504 bytes spill stores, 504 bytes spill loads
ptxas info    : Used 40 registers, used 0 barriers, 240 bytes cumulative stack size, 368 bytes cmem[0]
`;

const lineas = texto.split('\n');

/** El trozo de una línea que dice exactamente eso. */
const trozo = (linea: number, que: string) => {
  const columna = (lineas[linea - 1] ?? '').indexOf(que) + 1;
  return { linea, columna, lineaFinal: linea, columnaFinal: columna + que.length };
};

const diseccion: Diseccion = {
  id: 'dis-salida-de-ptxas',
  titulo: 'Lo que gasta un kernel, dicho por el compilador',
  pregunta: '¿Cuántos registros usa mi kernel, y se ha quedado alguno fuera?',
  gramatica: 'txt',
  texto,
  seLee:
    'He compilado `mezclar` con sitio para seis bloques, para la arquitectura sm_89. Cada hilo aparta 240 bytes de memoria local. Hay instrucciones que mandan allí 504 bytes y otras que traen 504. Cada hilo usa 40 registros, y el kernel no tiene barreras.',
  tramos: {
    gmem: [trozo(1, '0 bytes gmem')],
    kernel: [trozo(2, "'void mezclar<6>(float const*, float*)'")],
    arquitectura: [trozo(2, "'sm_89'")],
    marco: [trozo(4, '240 bytes stack frame')],
    escritos: [trozo(4, '504 bytes spill stores')],
    leidos: [trozo(4, '504 bytes spill loads')],
    registros: [trozo(5, 'Used 40 registers')],
    barreras: [trozo(5, 'used 0 barriers')],
    pila: [trozo(5, '240 bytes cumulative stack size')],
    constantes: [trozo(5, '368 bytes cmem[0]')],
  },
  piezas: [
    {
      id: 'gmem',
      padre: null,
      nombre: '`gmem`',
      categoria: 'observacion',
      queEs:
        'Lo que ocupan las variables globales de la GPU, las que se declaran con `__device__`. Aquí no hay ninguna.',
      porQue: 'Esa memoria se aparta al cargar el programa, antes de lanzar nada.',
    },
    {
      id: 'kernel',
      padre: null,
      nombre: 'El kernel',
      categoria: 'observacion',
      queEs: 'De qué kernel son los números que vienen detrás.',
      porQue: 'En un archivo puede haber muchos, y una plantilla da uno por cada valor con el que se usa.',
      detalle: [
        'El compilador lo escribe con el nombre retorcido, `_Z7mezclarILi6EEvPKfPf`. Aquí está pasado por `c++filt`, que lo devuelve a como se escribió.',
      ],
    },
    {
      id: 'arquitectura',
      padre: null,
      nombre: 'La arquitectura',
      categoria: 'observacion',
      queEs: 'Para qué GPU se ha compilado. Es lo que se pidió con `-arch`.',
      porQue: 'Los números solo valen para ella. Otra tiene otras instrucciones y necesita otros registros.',
    },
    {
      id: 'marco',
      padre: null,
      nombre: 'El marco de pila',
      ingles: 'stack frame',
      categoria: 'observacion',
      queEs: 'Los bytes de memoria local que aparta cada hilo para este kernel.',
      porQue:
        'Aquí van los valores derramados y los arrays que no pueden estar en registros. Un 0 dice que el kernel no usa memoria local.',
      sinElla: 'Los valores derramados no tendrían sitio.',
      detalle: ['Es por hilo. Hay que multiplicarlo por todos los que haya en marcha.'],
      cita: guia('§2.3.3.4'),
      termino: 'memoria-local-cuda',
    },
    {
      id: 'escritos',
      padre: null,
      nombre: 'Los derrames que se escriben',
      ingles: 'spill stores',
      categoria: 'observacion',
      queEs:
        'Los bytes que mandan a la memoria local todas las instrucciones que derraman, contando cada una una vez.',
      porQue: 'Cada derrame empieza con una escritura, que guarda el valor antes de reutilizar su registro.',
      detalle: [
        'Es una cuenta de instrucciones del código, y no de lo que pasa al ejecutarlo. Las que están dentro del bucle se ejecutan mil veces y aquí salen una.',
      ],
      termino: 'derrame',
    },
    {
      id: 'leidos',
      padre: null,
      nombre: 'Los derrames que se leen',
      ingles: 'spill loads',
      categoria: 'observacion',
      queEs: 'Lo mismo, con las instrucciones que los traen de vuelta.',
      porQue: 'Para hacer cuentas con un valor hay que tenerlo otra vez en un registro.',
      detalle: [
        'Pueden ser más que los escritos, porque un valor se guarda una vez y se puede traer varias.',
      ],
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Los registros',
      categoria: 'observacion',
      queEs: 'Los registros de 32 bits que se lleva cada hilo.',
      porQue: 'De este número depende cuántos bloques caben en un SM.',
      detalle: [
        'Un valor de 64 bits, como una dirección, ocupa dos. El programa puede preguntarlo también en ejecución, con `cudaFuncGetAttributes`.',
      ],
      cita: guia('§2.3.7'),
    },
    {
      id: 'barreras',
      padre: null,
      nombre: 'Las barreras',
      categoria: 'observacion',
      queEs: 'Si el kernel usa la barrera del bloque, la de `__syncthreads`. Este no la usa.',
      porQue: 'La lleva el hardware, y hay que saber si hace falta reservarla.',
    },
    {
      id: 'pila',
      padre: null,
      nombre: 'La pila acumulada',
      ingles: 'cumulative stack size',
      categoria: 'observacion',
      queEs: 'El marco de este kernel más los de las funciones a las que llama, por el camino más largo.',
      porQue: 'Aquí no llama a ninguna y coincide con el marco.',
      detalle: [
        'Con recursión o con llamadas por puntero, el compilador no puede hacer la cuenta y lo avisa. Entonces hay que decir a mano cuánta pila se quiere.',
      ],
    },
    {
      id: 'constantes',
      padre: null,
      nombre: '`cmem[0]`',
      categoria: 'observacion',
      queEs:
        'Lo que usa del banco 0 de la memoria de constantes. Los 352 primeros bytes los rellena el sistema, y los 16 últimos son los dos punteros que recibe el kernel.',
      porQue: 'En sm_89, los parámetros llegan por ahí.',
      cita: { recurso: UTILES, lugar: '§4.1' },
      termino: 'memoria-de-constantes',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'registros',
      hacia: 'kernel',
      explicacion: 'Es lo que gasta cada hilo de ese kernel.',
    },
    {
      tipo: 'controla',
      desde: 'arquitectura',
      hacia: 'registros',
      explicacion: 'El mismo código para otra GPU puede necesitar otros.',
    },
    {
      tipo: 'necesita',
      desde: 'escritos',
      hacia: 'marco',
      explicacion: 'Los valores que se derraman se guardan en ese sitio.',
    },
    {
      tipo: 'precede',
      desde: 'escritos',
      hacia: 'leidos',
      explicacion: 'Un valor derramado se escribe primero y se lee después, todas las veces que haga falta.',
    },
    {
      tipo: 'compite',
      desde: 'registros',
      hacia: 'marco',
      explicacion: 'Con menos registros, más valores acaban en la pila.',
    },
    {
      tipo: 'alimenta',
      desde: 'marco',
      hacia: 'pila',
      explicacion: 'La pila acumulada empieza por el marco del propio kernel.',
    },
    {
      tipo: 'describe',
      desde: 'gmem',
      hacia: 'arquitectura',
      explicacion: 'Es del archivo entero compilado para esa GPU, y no de un kernel.',
    },
    {
      tipo: 'describe',
      desde: 'barreras',
      hacia: 'kernel',
      explicacion: 'Dice si sus hilos se esperan alguna vez.',
    },
    {
      tipo: 'describe',
      desde: 'constantes',
      hacia: 'kernel',
      explicacion: 'Crece con el tamaño de sus parámetros.',
    },
  ],
  recorridos: [
    {
      id: 'en-que-fijarse',
      titulo: 'En qué fijarse primero',
      pasos: [
        { pieza: 'registros', texto: 'Lo primero, los registros. Con 40 caben los 48 warps del SM.' },
        {
          pieza: 'escritos',
          texto: 'Después, los derrames. Si no son 0, el compilador ha tenido que sacar valores.',
        },
        { pieza: 'leidos', texto: 'Los que se leen dentro de un bucle son los que se pagan.' },
        { pieza: 'marco', texto: 'Si hay pila y no hay derrames, busca un array indexado con un dato.' },
      ],
    },
  ],
  fuentes: [guia('§2.3.7 y §2.3.3.4'), { recurso: UTILES, lugar: '§4.1' }],
};

export default diseccion;
