import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GUIA = (lugar: string) => ({ recurso: 'google-2026-benchmark-guide', lugar });

const texto = `asm volatile(""
             :
             : "r,m"(valor)
             : "memory");
`;

const diseccion: Diseccion = {
  id: 'dis-usar-un-valor',
  titulo: 'Decir que un valor hace falta',
  pregunta: '¿Qué le impide al compilador cada parte de estas cuatro líneas?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Aquí van cero instrucciones que no puedes quitar. Necesitan valor, en un registro o en la memoria, y puede que lean o cambien cualquier cosa de la memoria.',
  tramos: {
    volatil: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 13 }],
    plantilla: [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 16 }],
    salidas: [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 15 }],
    entradas: [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 28 }],
    'entradas/donde': [{ linea: 3, columna: 16, lineaFinal: 3, columnaFinal: 21 }],
    'entradas/valor': [{ linea: 3, columna: 21, lineaFinal: 3, columnaFinal: 28 }],
    memoria: [{ linea: 4, columna: 14, lineaFinal: 4, columnaFinal: 24 }],
  },
  piezas: [
    {
      id: 'volatil',
      padre: null,
      nombre: '`volatile`',
      categoria: 'implementacion',
      queEs: 'La orden de no quitar este trozo de ensamblador ni juntarlo con otro igual.',
      porQue:
        'El compilador no lee lo que hay entre las comillas. Sin esta palabra supone que solo sirve para producir sus salidas, y si no tiene salidas, que no sirve para nada.',
      sinElla:
        'Aquí no cambiaría nada, porque GCC trata como `volatile` a los que no tienen salidas. Se escribe para que no dependa de eso.',
    },
    {
      id: 'plantilla',
      padre: null,
      nombre: 'Las instrucciones',
      categoria: 'implementacion',
      queEs: 'Un texto vacío. Es lo que se copia tal cual en el ensamblador.',
      porQue: 'La medida no puede pagar por la barrera, así que no se pone ninguna instrucción.',
      sinElla: 'Una instrucción de verdad, por barata que fuera, se sumaría en cada vuelta a lo que se mide.',
    },
    {
      id: 'salidas',
      padre: null,
      nombre: 'Las salidas',
      categoria: 'implementacion',
      queEs: 'La lista de lo que el trozo escribe, que aquí está vacía.',
      porQue: 'Solo se quiere obligar a calcular algo. Nadie va a recoger un resultado.',
      sinElla:
        'Los dos puntos hacen falta aunque no haya salidas, porque la lista siguiente va por su sitio.',
    },
    {
      id: 'entradas',
      padre: null,
      nombre: 'Las entradas',
      categoria: 'implementacion',
      queEs: 'Lo que el trozo necesita tener preparado antes de empezar.',
      porQue: 'Es lo que obliga a hacer la cuenta. Para entregar `valor` hay que haberlo calculado.',
      sinElla: 'El bucle volvería a no servir para nada, y el compilador lo borraría.',
      cita: GUIA('«Preventing Optimization»'),
    },
    {
      id: 'entradas/donde',
      padre: 'entradas',
      nombre: '`"r,m"`',
      categoria: 'implementacion',
      queEs: 'Dónde puede estar el valor, en un registro (`r`) o en la memoria (`m`).',
      porQue:
        'Con las dos posibilidades sirve para un entero, que está en un registro, y para un objeto que no cabe en ninguno.',
      sinElla:
        'Solo con `m` habría que copiar a la memoria hasta los enteros, y la medida incluiría esa copia.',
    },
    {
      id: 'entradas/valor',
      padre: 'entradas',
      nombre: '`(valor)`',
      categoria: 'ilustracion',
      queEs: 'La variable de C++ que se entrega.',
      porQue: 'Es el resultado del cálculo que se quiere cronometrar.',
      sinElla: 'El compilador no sabría qué variable hace falta.',
    },
    {
      id: 'memoria',
      padre: null,
      nombre: '`"memory"`',
      categoria: 'implementacion',
      queEs: 'El aviso de que el trozo puede leer o escribir en cualquier sitio de la memoria.',
      porQue:
        'Si lo que se mide escribe en un array que nadie lee después, las escrituras también sobran. Con este aviso tienen que estar hechas al llegar aquí.',
      sinElla:
        'Se conservaría el cálculo de `valor` y se podrían perder las escrituras. La biblioteca de Google da esta parte por separado, con el nombre de `ClobberMemory`.',
      cita: GUIA('«Preventing Optimization»'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'volatil',
      hacia: 'plantilla',
      explicacion: 'Lo que no deja quitar es este hueco, aunque no lleve ninguna instrucción.',
    },
    {
      tipo: 'precede',
      desde: 'salidas',
      hacia: 'entradas',
      explicacion: 'Las listas se reconocen por su orden, y por eso la primera se deja vacía y no se quita.',
    },
    {
      tipo: 'necesita',
      desde: 'memoria',
      hacia: 'volatil',
      explicacion: 'El aviso tampoco vale nada si el trozo que lo lleva desaparece.',
    },
    {
      tipo: 'necesita',
      desde: 'entradas',
      hacia: 'volatil',
      explicacion: 'Pedir un valor solo obliga a calcularlo si el trozo que lo pide no se puede quitar.',
    },
    {
      tipo: 'apunta',
      desde: 'entradas/donde',
      hacia: 'entradas/valor',
      explicacion: 'Dice en qué clase de sitio tiene que estar esa variable.',
    },
  ],
  recorridos: [
    {
      id: 'como-obliga',
      titulo: 'Cómo obliga a hacer la cuenta',
      pasos: [
        { pieza: 'plantilla', texto: 'No se añade ninguna instrucción al programa.' },
        { pieza: 'volatil', texto: 'Pero el compilador tiene que dejar ese hueco donde está.' },
        { pieza: 'entradas', texto: 'Al llegar a él, `valor` tiene que estar calculado.' },
        { pieza: 'memoria', texto: 'Y lo que hubiera que escribir en la memoria, escrito.' },
      ],
    },
  ],
  fuentes: [GUIA('«Preventing Optimization»')],
};

export default diseccion;
