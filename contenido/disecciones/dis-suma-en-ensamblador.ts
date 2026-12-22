import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GCC = '06-2026-gcc-using-gnu-compiler-collection';

const texto = '__asm__("add %1, %0" : "+r"(x) : "r"(y));\n';

const tramo = (columna: number, columnaFinal: number) => ({ linea: 1, columna, lineaFinal: 1, columnaFinal });

const diseccion: Diseccion = {
  id: 'dis-suma-en-ensamblador',
  titulo: 'Una instrucción de máquina dentro de C',
  pregunta: '¿Cómo se le pide al compilador una suma exacta, sin que la mejore por su cuenta?',
  gramatica: 'c',
  texto,
  seLee:
    'Pon aquí la instrucción de sumar, que le añada a x lo que vale y; x se lee y se escribe, y se solo se lee, y los dos tienen que estar en registros.',
  tramos: {
    orden: [tramo(1, 8)],
    plantilla: [tramo(9, 21)],
    'plantilla/add': [tramo(10, 13)],
    'plantilla/uno': [tramo(14, 16)],
    'plantilla/cero': [tramo(18, 20)],
    salida: [tramo(24, 31)],
    'salida/permiso': [tramo(24, 28)],
    'salida/variable': [tramo(28, 31)],
    entrada: [tramo(34, 40)],
    'entrada/permiso': [tramo(34, 37)],
    'entrada/variable': [tramo(37, 40)],
  },
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: '`__asm__`',
      categoria: 'implementacion',
      queEs: 'Avisa de que lo que viene entre paréntesis es ensamblador y no C.',
      porQue:
        'El compilador traduce C como mejor le parece. Aquí hace falta una instrucción concreta, y C no tiene manera de nombrarla.',
      detalle: [
        'Es una extensión de GCC y de Clang, no de la norma de C. También se escribe `asm`, sin guiones.',
      ],
      sinElla: 'El bucle entero se convertiría en una sola suma, o en nada.',
    },
    {
      id: 'plantilla',
      padre: null,
      nombre: 'La plantilla',
      categoria: 'implementacion',
      queEs: 'El texto de la instrucción, con dos huecos que el compilador rellena con nombres de registros.',
      porQue:
        'Quien escribe el programa no sabe en qué registro estará cada variable. Lo decide el compilador, y los huecos le dejan sitio para decirlo.',
    },
    {
      id: 'plantilla/add',
      padre: 'plantilla',
      nombre: '`add`',
      categoria: 'abi',
      queEs:
        'La instrucción de sumar de x86-64. Suma el primer operando al segundo y deja el resultado en el segundo.',
      porQue: 'Es la suma más barata que hay en un procesador, y por eso sirve para medir un ciclo.',
    },
    {
      id: 'plantilla/uno',
      padre: 'plantilla',
      nombre: '`%1`',
      categoria: 'implementacion',
      queEs:
        'El hueco del operando número 1, que es `y`. Se cuenta desde cero en el orden de las listas de detrás.',
      porQue: 'En esta manera de escribir ensamblador, primero va lo que se suma y después dónde se suma.',
    },
    {
      id: 'plantilla/cero',
      padre: 'plantilla',
      nombre: '`%0`',
      categoria: 'implementacion',
      queEs: 'El hueco del operando número 0, que es `x`.',
      porQue:
        'Cada suma lee `x` y vuelve a escribirla, así que la siguiente vuelta del bucle no puede empezar sin su resultado.',
    },
    {
      id: 'salida',
      padre: null,
      nombre: 'Lo que cambia',
      categoria: 'implementacion',
      queEs: 'Detrás de los primeros dos puntos van las variables que la instrucción modifica.',
      porQue: 'El compilador no lee la plantilla. Si no se lo dices, supone que `x` sigue como estaba.',
      sinElla: 'El compilador usaría el valor viejo de `x`, o quitaría el bucle por inútil.',
    },
    {
      id: 'salida/permiso',
      padre: 'salida',
      nombre: '`"+r"`',
      categoria: 'implementacion',
      queEs: 'La `r` pide que esté en un registro, y el `+` dice que se lee y se escribe.',
      porQue: 'Con `x` en memoria, la instrucción tardaría lo que tarde la memoria y ya no mediría la ALU.',
    },
    {
      id: 'salida/variable',
      padre: 'salida',
      nombre: '`(x)`',
      categoria: 'implementacion',
      queEs: 'La variable de C a la que corresponde ese operando.',
      porQue: 'Es la que lleva la cuenta, y la cadena de sumas pasa por ella.',
    },
    {
      id: 'entrada',
      padre: null,
      nombre: 'Lo que solo se lee',
      categoria: 'implementacion',
      queEs: 'Detrás de los segundos dos puntos van los operandos que la instrucción lee y no toca.',
      porQue: 'Así el compilador sabe que `y` sigue valiendo 1 y no la vuelve a cargar en cada vuelta.',
    },
    {
      id: 'entrada/permiso',
      padre: 'entrada',
      nombre: '`"r"`',
      categoria: 'implementacion',
      queEs: 'También en un registro, pero solo para leerlo.',
      porQue: 'Sin el `+`, el compilador puede contar con que el valor no cambia.',
    },
    {
      id: 'entrada/variable',
      padre: 'entrada',
      nombre: '`(y)`',
      categoria: 'implementacion',
      queEs: 'El 1 que se suma en cada vuelta.',
      porQue:
        'Está en una variable y no escrito en la instrucción para que sean dos registros, como en una suma cualquiera.',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'plantilla/add',
      hacia: 'plantilla/cero',
      explicacion: 'Cambia el valor de ese operando por la suma de los dos.',
    },
    {
      tipo: 'describe',
      desde: 'salida',
      hacia: 'plantilla/cero',
      explicacion: 'Dice qué variable rellena el hueco número 0 y que la instrucción la cambia.',
    },
    {
      tipo: 'describe',
      desde: 'entrada',
      hacia: 'plantilla/uno',
      explicacion: 'Dice qué variable rellena el hueco número 1.',
    },
    {
      tipo: 'controla',
      desde: 'salida/permiso',
      hacia: 'salida/variable',
      explicacion: 'Obliga a que la variable esté en un registro mientras dura la instrucción.',
    },
    {
      tipo: 'controla',
      desde: 'entrada/permiso',
      hacia: 'entrada/variable',
      explicacion: 'También la obliga a estar en un registro.',
    },
    {
      tipo: 'alimenta',
      desde: 'plantilla/uno',
      hacia: 'plantilla/cero',
      explicacion: 'El valor de `y` se suma al de `x`, y el resultado se queda en `x`.',
    },
    {
      tipo: 'necesita',
      desde: 'plantilla',
      hacia: 'orden',
      explicacion: 'Sin la palabra de delante sería una cadena de texto suelta.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'Qué pasa en una vuelta del bucle',
      pasos: [
        { pieza: 'entrada', texto: 'El compilador se asegura de que `y` está en un registro.' },
        { pieza: 'salida', texto: 'Hace lo mismo con `x`, y apunta que después habrá cambiado.' },
        { pieza: 'plantilla', texto: 'Escribe la instrucción con los nombres de esos dos registros.' },
        {
          pieza: 'plantilla/cero',
          texto: 'La vuelta siguiente necesita este resultado, y por eso las sumas van en fila.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: GCC, lugar: '§6.11.2, p. 735' }],
};

export default diseccion;
