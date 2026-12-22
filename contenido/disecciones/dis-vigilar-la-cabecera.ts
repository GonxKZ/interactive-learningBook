import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `watch *(unsigned long *)(lema - 8)
continue

Old value = 33
New value = 115
#1  0x000055555555521f in main (argc=2, argv=0x7fffffffd668) at lejos.c:10
`;

const diseccion: Diseccion = {
  id: 'dis-vigilar-la-cabecera',
  titulo: 'Vigilar ocho bytes hasta que alguien los cambie',
  pregunta: '¿Qué línea del programa ha estropeado la cabecera de `lema`?',
  gramatica: 'txt',
  texto,
  seLee:
    'Vigila el número de ocho bytes que hay justo delante de `lema` y sigue ejecutando. Valía 33 y ahora vale 115. Lo ha cambiado una función a la que `main` llamó desde la línea 10 de `lejos.c`.',
  tramos: {
    orden: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 35 }],
    watch: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    expresion: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 35 }],
    leer: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 8 }],
    conversion: [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 25 }],
    direccion: [{ linea: 1, columna: 25, lineaFinal: 1, columnaFinal: 35 }],
    lema: [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 30 }],
    ocho: [{ linea: 1, columna: 33, lineaFinal: 1, columnaFinal: 34 }],
    continuar: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 9 }],
    cambio: [{ linea: 4, columna: 1, lineaFinal: 5, columnaFinal: 16 }],
    antes: [{ linea: 4, columna: 13, lineaFinal: 4, columnaFinal: 15 }],
    ahora: [{ linea: 5, columna: 13, lineaFinal: 5, columnaFinal: 16 }],
    quien: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 75 }],
    'numero-de-marco': [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 3 }],
    donde: [{ linea: 6, columna: 65, lineaFinal: 6, columnaFinal: 75 }],
  },
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: 'La orden de vigilar',
      categoria: 'implementacion',
      queEs: 'Le dice a GDB qué trozo de memoria tiene que mirar.',
      porQue: 'Sabemos qué bytes están mal y no sabemos qué línea los ha escrito.',
    },
    {
      id: 'watch',
      padre: 'orden',
      nombre: '`watch`',
      categoria: 'implementacion',
      queEs: 'Para el programa cada vez que cambie el valor de la expresión que lleva detrás.',
      porQue:
        'Un punto de parada corriente se pone en una línea, y aquí la línea es justo lo que se busca. `watch` se pone en un dato.',
      sinElla: 'Habría que ejecutar línea a línea y mirar los bytes después de cada una.',
      detalle: [
        'GDB contesta con «Hardware watchpoint» cuando es el propio procesador quien vigila. Entonces el programa corre a su velocidad normal hasta que ocurre.',
        'Hay que darla con el programa ya en marcha, cuando `lema` tiene su dirección. Por eso antes se ha parado en la línea 10.',
      ],
    },
    {
      id: 'expresion',
      padre: 'orden',
      nombre: 'La expresión vigilada',
      categoria: 'norma',
      queEs: 'El número que hay en los ocho bytes anteriores a `lema`. Es una expresión de C corriente.',
      porQue:
        'La cabecera de un bloque no tiene nombre en el programa, así que hay que llegar a ella por su dirección.',
    },
    {
      id: 'leer',
      padre: 'expresion',
      nombre: 'El primer asterisco',
      categoria: 'norma',
      queEs: 'Va a la dirección que tiene detrás y toma lo que hay allí.',
      porQue:
        'Se quiere vigilar el contenido. Sin él, la expresión sería la propia dirección, que no cambia nunca.',
      sinElla: 'GDB vigilaría una cuenta con el valor de `lema` y no pararía al estropearse la cabecera.',
    },
    {
      id: 'conversion',
      padre: 'expresion',
      nombre: 'La conversión a `unsigned long *`',
      categoria: 'norma',
      queEs: 'Dice que en esa dirección hay un entero sin signo de ocho bytes.',
      porQue: '`lema` es un `char *`, y leer por él daría un solo byte de los ocho que mide la cabecera.',
      sinElla: 'Solo se vigilaría el primer byte de la cabecera.',
    },
    {
      id: 'direccion',
      padre: 'expresion',
      nombre: 'La dirección de la cabecera',
      categoria: 'implementacion',
      queEs: 'Ocho bytes antes de donde empieza el bloque.',
      porQue: 'glibc guarda ahí el tamaño y las marcas de cada bloque.',
    },
    {
      id: 'lema',
      padre: 'direccion',
      nombre: '`lema`',
      categoria: 'norma',
      queEs: 'El puntero que devolvió el segundo `malloc`.',
      porQue: 'Es lo único que el programa sabe del bloque, y desde él se cuenta hacia atrás.',
    },
    {
      id: 'ocho',
      padre: 'direccion',
      nombre: 'El 8',
      categoria: 'implementacion',
      queEs: 'Los bytes que mide la cabecera en x86-64.',
      porQue:
        'Como `lema` es un `char *`, restar 8 retrocede ocho bytes. Con un `int *` habría que restar 2.',
    },
    {
      id: 'continuar',
      padre: null,
      nombre: '`continue`',
      categoria: 'implementacion',
      queEs: 'Deja correr el programa hasta la próxima parada.',
      porQue: 'Estaba detenido en la línea 10, antes de copiar el apodo.',
      sinElla: 'El programa seguiría parado y no habría nada que vigilar.',
    },
    {
      id: 'cambio',
      padre: null,
      nombre: 'El cambio',
      categoria: 'observacion',
      queEs: 'Lo que valían los ocho bytes y lo que valen ahora.',
      porQue: 'Con los dos valores se reconoce qué se ha escrito encima.',
    },
    {
      id: 'antes',
      padre: 'cambio',
      nombre: '33, lo que valía',
      categoria: 'observacion',
      queEs: 'En hexadecimal es `0x21`: un bloque de 32 bytes y la marca de que el anterior está ocupado.',
      porQue: 'Es la cabecera sana que dejó `malloc(24)`.',
    },
    {
      id: 'ahora',
      padre: 'cambio',
      nombre: '115, lo que vale',
      categoria: 'observacion',
      queEs: 'En hexadecimal es `0x73`, el código de la letra `s`.',
      porQue:
        'Es la última letra de «Reinas de los Siete Mares». El byte siguiente es el cero final, que ya era un cero.',
    },
    {
      id: 'quien',
      padre: null,
      nombre: 'Desde dónde se llamó',
      categoria: 'observacion',
      queEs: 'Una línea de la lista de llamadas en curso, que se pide con `backtrace`.',
      porQue: 'La parada ocurre dentro de `strcpy`, que es código de la biblioteca. Interesa quién la llamó.',
      detalle: [
        'Lo que sigue a `argv=` y a `#1` son direcciones de esta ejecución. Dentro de GDB se repiten, porque apaga la aleatorización.',
      ],
    },
    {
      id: 'numero-de-marco',
      padre: 'quien',
      nombre: '`#1`',
      categoria: 'implementacion',
      queEs: 'La segunda llamada de la lista. La `#0` es `strcpy`, donde está parado el programa.',
      porQue: 'La lista empieza por la llamada más reciente y retrocede hasta `main`.',
    },
    {
      id: 'donde',
      padre: 'quien',
      nombre: '`lejos.c:10`',
      categoria: 'observacion',
      queEs: 'El archivo y la línea, `strcpy(apodo, argv[1]);`.',
      porQue: 'Es la respuesta. El error está aquí, cuatro líneas antes de la que cambió el saldo.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'watch',
      hacia: 'expresion',
      explicacion: 'Compara su valor con el de antes y para cuando no coinciden.',
    },
    {
      tipo: 'necesita',
      desde: 'leer',
      hacia: 'conversion',
      explicacion: 'Para leer de una dirección hay que saber cuántos bytes tomar y qué significan.',
    },
    {
      tipo: 'transforma',
      desde: 'direccion',
      hacia: 'conversion',
      explicacion: 'Un puntero a caracteres pasa a serlo a un entero de ocho bytes, con la misma dirección.',
    },
    {
      tipo: 'apunta',
      desde: 'direccion',
      hacia: 'antes',
      explicacion: 'En esos ocho bytes está escrito el 33.',
    },
    {
      tipo: 'precede',
      desde: 'continuar',
      hacia: 'cambio',
      explicacion: 'El programa corre sin pararse hasta que alguien escribe en la cabecera.',
    },
    {
      tipo: 'transforma',
      desde: 'antes',
      hacia: 'ahora',
      explicacion: 'La `s` del apodo cae encima del primer byte y lo cambia.',
    },
    {
      tipo: 'controla',
      desde: 'donde',
      hacia: 'ahora',
      explicacion: 'Esa llamada a `strcpy` es la que ha escrito el valor nuevo.',
    },
    {
      tipo: 'describe',
      desde: 'numero-de-marco',
      hacia: 'donde',
      explicacion: 'Dice a cuántas llamadas de distancia está la línea del punto donde se paró.',
    },
    {
      tipo: 'posee',
      desde: 'lema',
      hacia: 'antes',
      explicacion: 'Es la cabecera de su bloque, aunque el programa no la vea.',
    },
    {
      tipo: 'alimenta',
      desde: 'ocho',
      hacia: 'direccion',
      explicacion: 'Es la distancia que hay que retroceder.',
    },
  ],
  recorridos: [
    {
      id: 'como-se-lee',
      titulo: 'De la orden a la línea culpable',
      pasos: [
        { pieza: 'direccion', texto: 'Se calcula dónde está la cabecera, ocho bytes antes del bloque.' },
        { pieza: 'conversion', texto: 'Se dice que allí hay un número de ocho bytes.' },
        { pieza: 'leer', texto: 'Se toma ese número. Ahora mismo vale 33.' },
        { pieza: 'watch', texto: 'GDB se queda con él y lo compara mientras el programa corre.' },
        { pieza: 'ahora', texto: 'Alguien escribe encima y el programa se para en ese instante.' },
        {
          pieza: 'donde',
          texto: 'La lista de llamadas dice quién ha sido, la copia del apodo en la línea 10.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: '06-2026-gdb-debugging-with-gdb', lugar: '§5.1.2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.7, párr. 9' },
  ],
};

export default diseccion;
