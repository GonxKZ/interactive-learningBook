import type { Lamina } from '#dominio/anatomia/lamina.ts';

const ada = (lugar: string) => ({ recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar });
const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const practicas = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar });
const volta = (lugar: string) => ({ recurso: '17-2018-jia-dissecting-volta', lugar });
const ajuste = { recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.1.1' };

const lamina: Lamina = {
  id: 'lam-memorias-pequenas-del-sm',
  titulo: 'Las memorias que hay dentro de un SM',
  pregunta: '¿De dónde salen los tres operandos de una multiplicación, y qué pasa si alguno no está cerca?',
  omite: [
    'Cómo son los bancos de registros y las cachés de reutilización de Ada. Lo que se enseña de ellos se midió en Volta, dos generaciones antes. En el código de Ada siguen apareciendo las mismas marcas, y NVIDIA no publica más.',
    'Cuánto miden en Ada las cachés de constantes.',
    'Las cachés de instrucciones, que también están dentro del SM.',
    'Los registros uniformes, que guardan un solo valor para todo el warp.',
    'Solo hay dibujados ocho registros de un warp. Cada hilo puede tener hasta 255.',
  ],
  fuentes: [ada('págs. 8 a 11'), volta('págs. 6, 12 y 13'), practicas('§10.2.5 a §10.2.7'), ajuste],
  piezas: [
    {
      id: 'registros',
      padre: null,
      nombre: 'Los registros de una partición',
      ingles: 'register file',
      categoria: 'implementacion',
      queEs:
        'Donde están los operandos de casi todas las instrucciones. Guarda los registros de todos los warps de la partición, también los de los que esperan.',
      porQue: 'Como todos están dentro a la vez, el planificador cambia de warp sin mover nada.',
      sinElla: 'Cada cuenta tendría que ir a la L1 a por sus tres operandos y volver con el resultado.',
      familia: { cuantas: 4, seDistinguenPor: 'la partición del SM a la que pertenecen' },
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '64 KB',
          categoria: 'implementacion',
          matiz: 'por partición; en el SM son 256 KB',
          cita: ada('pág. 10'),
        },
        {
          nombre: 'Registros de 32 bits',
          valor: '16 384',
          categoria: 'implementacion',
          matiz: 'por partición',
          cita: ada('fig. 5, pág. 11'),
        },
        {
          nombre: 'Para un hilo',
          valor: 'hasta 255',
          categoria: 'implementacion',
          cita: ajuste,
        },
      ],
    },
    {
      id: 'banco',
      padre: 'registros',
      nombre: 'Un banco',
      ingles: 'register bank',
      categoria: 'observacion',
      queEs:
        'Una parte de los registros con su propia salida. En Volta hay dos, y cada una da como mucho dos valores a la misma instrucción sin hacerla esperar.',
      porQue: 'Con una sola salida, una instrucción con tres operandos los leería de uno en uno.',
      familia: { cuantas: 2, seDistinguenPor: 'si el número del registro es par o impar, en Volta' },
      detalle: [
        'Si los tres operandos caen en el mismo banco, la instrucción se retrasa. El compilador elige los números de los registros para que no pase, y desde C++ no se puede elegir.',
      ],
      cita: volta('pág. 6'),
    },
    {
      id: 'reutilizacion',
      padre: 'registros',
      nombre: 'Las cachés de reutilización',
      ingles: 'register reuse cache',
      categoria: 'observacion',
      queEs:
        'Guardan el último operando que se ha leído por cada sitio de la instrucción, por si la siguiente lo vuelve a pedir en el mismo sitio.',
      porQue: 'Un operando que ya está fuera del banco no hay que volver a leerlo.',
      detalle: [
        'El compilador lo pide instrucción a instrucción. En SASS se lee `R2.reuse`, y sale en la salida de este capítulo.',
      ],
      cita: volta('pág. 13'),
    },
    {
      id: 'constantes',
      padre: null,
      nombre: 'La caché de constantes',
      ingles: 'constant cache',
      categoria: 'implementacion',
      queEs:
        'Tiene cerca lo que se ha leído hace poco de la memoria de constantes, incluidos los parámetros del kernel.',
      porQue:
        'Entrega un valor a los 32 carriles de una vez, así que un coeficiente que usan todos no gasta 32 registros.',
      sinElla: 'Los parámetros del kernel habría que copiarlos en los registros de cada hilo.',
      detalle: [
        'Si los carriles piden direcciones distintas, las atiende de una en una. Con 32 distintas, medido en Ada, tarda 25 veces más que con una.',
      ],
      cifras: [
        {
          nombre: 'Memoria de constantes',
          valor: '64 KB',
          categoria: 'implementacion',
          matiz: 'es lo que mide la memoria entera, y no su caché',
          cita: practicas('§10.2.6'),
        },
      ],
      termino: 'memoria-de-constantes',
    },
    {
      id: 'l1',
      padre: null,
      nombre: 'L1 y compartida',
      ingles: 'L1 data cache / shared memory',
      categoria: 'implementacion',
      queEs:
        'Una memoria para las cuatro particiones. Una parte la reservan los bloques como memoria compartida, y lo demás es caché de la memoria global y de la local.',
      porQue: 'Un valor derramado que se vuelve a leer enseguida suele estar todavía aquí.',
      sinElla: 'Cada derrame iría hasta la L2 y volvería.',
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '128 KB',
          categoria: 'implementacion',
          matiz: 'la mitad que los registros del SM',
          cita: ada('pág. 8'),
        },
      ],
      cita: guia('§2.3.3.6'),
    },
    {
      id: 'carga',
      padre: null,
      nombre: 'Carga y guardado',
      ingles: 'load/store units',
      categoria: 'implementacion',
      queEs: 'Las unidades por las que pasa todo lo que va a la L1 o viene de ella.',
      porQue: 'Reúnen las direcciones de los 32 carriles y las mandan juntas.',
      sinElla: 'Los hilos no podrían leer ni escribir nada que no estuviera en sus registros.',
      familia: { cuantas: 16, seDistinguenPor: 'la partición y su sitio en ella, cuatro en cada una' },
      cita: ada('pág. 10'),
    },
    {
      id: 'texturas',
      padre: null,
      nombre: 'Las unidades de textura',
      ingles: 'texture units',
      categoria: 'implementacion',
      queEs:
        'Leen de una imagen por una posición que no tiene por qué ser entera, y devuelven la mezcla de los vecinos.',
      porQue: 'En un juego se hace varias veces por cada punto de la pantalla.',
      familia: { cuantas: 4, seDistinguenPor: 'su sitio en el SM' },
      cita: ada('pág. 8'),
      termino: 'memoria-de-texturas',
    },
    {
      id: 'cuentas',
      padre: null,
      nombre: 'Las unidades que hacen cuentas',
      categoria: 'implementacion',
      queEs:
        'Multiplican y suman para los 32 carriles de un warp. Una instrucción lleva tres operandos y deja un resultado.',
      porQue: 'Es para lo que están todas las demás.',
      sinElla: 'No habría nada que alimentar.',
      termino: 'nucleo-cuda',
      cita: ada('pág. 10'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'registros',
      hacia: 'cuentas',
      explicacion: 'Los operandos salen de los registros, y el resultado vuelve a uno de ellos.',
    },
    {
      tipo: 'alimenta',
      desde: 'constantes',
      hacia: 'cuentas',
      explicacion:
        'Una instrucción puede llevar un operando de la memoria de constantes sin pasarlo antes por un registro.',
    },
    {
      tipo: 'alimenta',
      desde: 'reutilizacion',
      hacia: 'cuentas',
      explicacion: 'El operando que se repite sale de aquí y no se vuelve a leer del banco.',
    },
    {
      tipo: 'alimenta',
      desde: 'banco',
      hacia: 'reutilizacion',
      explicacion: 'Lo que se lee de un banco se puede dejar guardado para la instrucción siguiente.',
    },
    {
      tipo: 'necesita',
      desde: 'registros',
      hacia: 'carga',
      explicacion: 'Lo que viene de la memoria llega a los registros por estas unidades.',
    },
    {
      tipo: 'alimenta',
      desde: 'l1',
      hacia: 'carga',
      explicacion: 'Si el dato está en la L1, no hay que salir del SM.',
    },
    {
      tipo: 'alimenta',
      desde: 'texturas',
      hacia: 'registros',
      explicacion: 'El valor mezclado se deja en un registro de cada hilo.',
    },
  ],
  recorridos: [
    {
      id: 'una-multiplicacion',
      titulo: 'Una multiplicación con un coeficiente',
      pasos: [
        { pieza: 'registros', texto: 'La instrucción pide un registro. Salen 32 números, uno por carril.' },
        {
          pieza: 'constantes',
          texto: 'El otro operando está en la memoria de constantes. Es uno para todos.',
        },
        { pieza: 'cuentas', texto: 'Las unidades reciben los 32 números y el coeficiente repetido.' },
        { pieza: 'registros', texto: 'Los 32 resultados vuelven a un registro.' },
      ],
    },
    {
      id: 'un-derrame',
      titulo: 'Un valor que no cabe',
      pasos: [
        {
          pieza: 'registros',
          texto: 'El hilo tiene más valores vivos que registros. El compilador ha elegido uno para sacarlo.',
        },
        { pieza: 'carga', texto: 'Una escritura lo manda fuera, con los de los otros 31 carriles.' },
        {
          pieza: 'l1',
          texto:
            'Se queda en la L1 si hay sitio. Con muchos hilos derramando a la vez, no lo hay para todos.',
        },
        { pieza: 'carga', texto: 'Cuando hace falta, una lectura lo trae de vuelta.' },
        { pieza: 'cuentas', texto: 'Y por fin se usa en una sola cuenta.' },
      ],
    },
  ],
};

export default lamina;
