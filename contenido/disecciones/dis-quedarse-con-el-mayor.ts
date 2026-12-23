import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const OPERACIONES = '[atomics.types.operations]';
/** En la nota de una pieza el lugar lleva marcas, y un corchete suelto se escapa. */
const EN_LA_NOTA = '\\[atomics.types.operations\\]';

const texto = `int visto = record.load();
while (puntos > visto &&
       !record.compare_exchange_weak(visto, puntos)) {}
`;

const diseccion: Diseccion = {
  id: 'dis-quedarse-con-el-mayor',
  titulo: 'Quedarse con el mayor sin que nadie se cuele',
  pregunta: '¿Qué hace este bucle con el cuerpo vacío, y por qué acaba?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Mira cuánto vale el récord. Mientras los puntos sean más, intenta ponerlos en lugar de lo que has visto. Si alguien lo ha cambiado entretanto, fíjate en lo que hay ahora y vuelve a decidir.',
  fuentes: [{ recurso: CPP23, lugar: `${OPERACIONES}, párr. 23 a 27` }],
  tramos: {
    mirar: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 27 }],
    visto: [
      { linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 10 },
      { linea: 2, columna: 17, lineaFinal: 2, columnaFinal: 22 },
      { linea: 3, columna: 38, lineaFinal: 3, columnaFinal: 43 },
    ],
    condicion: [{ linea: 2, columna: 8, lineaFinal: 3, columnaFinal: 52 }],
    'condicion/merece': [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 22 }],
    'condicion/intento': [{ linea: 3, columna: 9, lineaFinal: 3, columnaFinal: 52 }],
    'condicion/intento/debil': [{ linea: 3, columna: 32, lineaFinal: 3, columnaFinal: 37 }],
    'condicion/intento/nuevo': [{ linea: 3, columna: 45, lineaFinal: 3, columnaFinal: 51 }],
    'condicion/no': [{ linea: 3, columna: 8, lineaFinal: 3, columnaFinal: 9 }],
    cuerpo: [{ linea: 3, columna: 54, lineaFinal: 3, columnaFinal: 56 }],
  },
  piezas: [
    {
      id: 'mirar',
      padre: null,
      nombre: 'La primera mirada',
      categoria: 'norma',
      queEs: 'Lee el récord una vez y lo guarda en una variable que solo ve este hilo.',
      porQue: 'Para decidir hay que saber qué hay. Lo que se lee puede ser viejo en la línea siguiente.',
      detalle: ['Si está anticuado no pasa nada, porque el intento lo va a descubrir.'],
    },
    {
      id: 'visto',
      padre: null,
      nombre: '`visto`',
      categoria: 'norma',
      queEs: 'Lo último que este hilo sabe del récord.',
      porQue:
        'Sale en los tres sitios porque es lo que se lee, lo que se compara y lo que el intento corrige.',
      detalle: [
        'El intento lo recibe por referencia. Si falla, escribe en él el valor que ha encontrado, así que no hace falta volver a llamar a `load`.',
      ],
      cita: { recurso: CPP23, lugar: `${EN_LA_NOTA}, párr. 23` },
    },
    {
      id: 'condicion',
      padre: null,
      nombre: 'Seguir dando vueltas',
      categoria: 'norma',
      queEs: 'Se da otra vuelta si los puntos son más y además el intento no ha salido.',
      porQue: 'Hay dos maneras de acabar. O ya hay un récord mejor, o se ha puesto el nuestro.',
      sinElla:
        'Se probaría una sola vez, y quien pillara a otro en medio se quedaría sin apuntar sus puntos.',
    },
    {
      id: 'condicion/merece',
      padre: 'condicion',
      nombre: '¿Merece la pena?',
      categoria: 'norma',
      queEs: 'Compara con lo último que se ha visto.',
      porQue: 'Si otro ha puesto un récord mayor, no hay nada que escribir y se sale sin tocar la memoria.',
      sinElla: 'El bucle acabaría escribiendo siempre, y un 2 taparía a un 4.',
    },
    {
      id: 'condicion/intento',
      padre: 'condicion',
      nombre: 'El intento',
      categoria: 'norma',
      queEs:
        'Guarda los puntos solo si el récord sigue valiendo `visto`. Comparar y guardar son un solo paso para los demás hilos.',
      porQue: 'Entre la mirada y este momento se ha podido colar cualquiera.',
      sinElla: 'Con un `store` se escribiría encima de lo que hubiera puesto otro.',
      detalle: ['Devuelve `true` si ha guardado.'],
      termino: 'comparar-e-intercambiar',
      cita: { recurso: CPP23, lugar: `${EN_LA_NOTA}, párr. 23` },
    },
    {
      id: 'condicion/intento/debil',
      padre: 'condicion/intento',
      nombre: '`_weak`',
      categoria: 'norma',
      queEs: 'Permite que falle aunque el récord valga lo que se esperaba.',
      porQue:
        'En procesadores que lo hacen con una pareja de instrucciones, la segunda puede fallar por motivos que no tienen que ver con el valor. Aquí da igual, porque ya hay un bucle.',
      sinElla: 'Con `_strong`, en esos procesadores habría un bucle dentro de otro.',
      cita: { recurso: CPP23, lugar: `${EN_LA_NOTA}, párr. 27 y nota 5` },
    },
    {
      id: 'condicion/intento/nuevo',
      padre: 'condicion/intento',
      nombre: 'Lo que se quiere dejar',
      categoria: 'norma',
      queEs: 'El valor nuevo. Aquí son los puntos, y podría ser cualquier cuenta hecha con `visto`.',
      porQue: 'Cambiando esto se consigue la operación indivisible que haga falta.',
    },
    {
      id: 'condicion/no',
      padre: 'condicion',
      nombre: 'El `!`',
      categoria: 'norma',
      queEs: 'Le da la vuelta a la respuesta. Se repite cuando el intento contesta que no.',
      porQue: 'El `while` sigue con un «sí», y aquí el «sí» del intento quiere decir que ya está.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo vacío',
      categoria: 'norma',
      queEs: 'No hay nada que hacer entre un intento y el siguiente.',
      porQue: 'Todo el trabajo está en la condición, que se evalúa en cada vuelta.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'mirar',
      hacia: 'visto',
      explicacion: 'Le da su primer valor. Los siguientes se los pone el intento.',
    },
    {
      tipo: 'transforma',
      desde: 'condicion/intento',
      hacia: 'visto',
      explicacion: 'Cuando falla, deja en `visto` lo que hay de verdad.',
    },
    {
      tipo: 'precede',
      desde: 'condicion/merece',
      hacia: 'condicion/intento',
      explicacion: 'El `&&` no prueba lo segundo si lo primero es falso.',
    },
    {
      tipo: 'alimenta',
      desde: 'condicion/intento/nuevo',
      hacia: 'condicion/intento',
      explicacion: 'Es lo que queda en el récord si nadie se ha colado.',
    },
    {
      tipo: 'necesita',
      desde: 'condicion/intento/debil',
      hacia: 'condicion',
      explicacion: 'Un fallo sin motivo solo cuesta otra vuelta, y la da el `while` que ya está puesto.',
    },
    {
      tipo: 'transforma',
      desde: 'condicion/no',
      hacia: 'condicion/intento',
      explicacion: 'Convierte «ha salido» en «no hace falta otra vuelta».',
    },
    {
      tipo: 'controla',
      desde: 'condicion',
      hacia: 'cuerpo',
      explicacion: 'Decide cuántas veces se pasa por él, y es lo único que hace el bucle.',
    },
  ],
  recorridos: [
    {
      id: 'se-cuela-otro',
      titulo: 'Quieres poner un 3 y se cuela un 2',
      pasos: [
        { pieza: 'mirar', texto: 'El récord vale 1. `visto` se queda con un 1.' },
        { pieza: 'condicion/merece', texto: '3 es más que 1. Merece la pena.' },
        {
          pieza: 'condicion/intento',
          texto: 'Mientras tanto, otro hilo ha puesto un 2. No coincide, y no se guarda.',
        },
        { pieza: 'visto', texto: 'Ahora vale 2.' },
        { pieza: 'condicion/merece', texto: '3 sigue siendo más que 2. Otra vuelta.' },
        { pieza: 'condicion/intento', texto: 'El récord vale 2, como se esperaba. Queda un 3 y se acaba.' },
      ],
    },
  ],
};

export default diseccion;
