import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4134 = '09-2014-wg21-n4134-nishanov-resumable-functions-v2';

/** Es la función `sigue` de ejemplos/corutinas/a-mano/cuenta.c, con el `struct` que recorre. */
const texto = `typedef struct {
    int estado;
    int i, hasta;
    int valor;
} cuenta;

int sigue(cuenta *c) {
    switch (c->estado) {
    case 0:
        for (c->i = 0; c->i < c->hasta; c->i++) {
            c->valor = c->i;
            c->estado = 1;
            return 1;
    case 1:;
        }
        c->estado = 2;
    }
    return 0;
}
`;

const diseccion: Diseccion = {
  id: 'dis-cuenta-a-mano',
  titulo: 'Una función que se para, sin ayuda del lenguaje',
  pregunta: '¿Cómo se vuelve a la mitad de un bucle?',
  gramatica: 'c',
  texto,
  seLee:
    'Mira por dónde iba y salta allí. Si es la primera vez, empieza el bucle. Si no, cae dentro de él, justo detrás de la última parada, y da otra vuelta.',
  tramos: {
    marco: [{ linea: 1, columna: 1, lineaFinal: 5, columnaFinal: 10 }],
    'marco/estado': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 16 }],
    'marco/vivas': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 18 }],
    'marco/valor': [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 15 }],
    salto: [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 24 }],
    bucle: [{ linea: 10, columna: 9, lineaFinal: 10, columnaFinal: 50 }],
    parada: [{ linea: 11, columna: 13, lineaFinal: 13, columnaFinal: 22 }],
    vuelta: [{ linea: 14, columna: 5, lineaFinal: 14, columnaFinal: 13 }],
    fin: [{ linea: 16, columna: 9, lineaFinal: 16, columnaFinal: 23 }],
  },
  piezas: [
    {
      id: 'marco',
      padre: null,
      nombre: 'Lo que sobrevive a la parada',
      ingles: 'coroutine frame',
      categoria: 'ilustracion',
      queEs: 'Un `struct` con lo que hace falta para seguir. Lo tiene quien llama.',
      porQue: 'Las variables de `sigue` desaparecen en cada `return`, como las de cualquier función.',
      cita: { recurso: N4134, lugar: 'p. 3' },
    },
    {
      id: 'marco/estado',
      padre: 'marco',
      nombre: 'Por dónde iba',
      categoria: 'ilustracion',
      queEs: 'Un número por cada sitio desde el que se puede seguir. El 0 es el principio y el 2, el final.',
      porQue: 'Sustituye a la dirección de retorno, que se ha perdido con la pila.',
    },
    {
      id: 'marco/vivas',
      padre: 'marco',
      nombre: 'Las variables que harán falta',
      categoria: 'ilustracion',
      queEs: '`i` y `hasta`, que se usan después de la parada.',
      porQue: 'En la función normal serían locales. Aquí todas las menciones pasan a ser `c->i`.',
      sinElla: 'Al volver, el bucle no sabría en qué vuelta estaba.',
    },
    {
      id: 'marco/valor',
      padre: 'marco',
      nombre: 'Lo que entrega',
      categoria: 'ilustracion',
      queEs: 'El sitio en el que deja cada número para quien lo ha pedido.',
      porQue: '`sigue` ya usa lo que devuelve para decir si hay número o se ha acabado.',
    },
    {
      id: 'salto',
      padre: null,
      nombre: 'El salto de entrada',
      categoria: 'ilustracion',
      queEs: 'Lo primero que se hace al entrar es ir a donde se estaba.',
      porQue: 'Una función de C siempre empieza por arriba, y hay que mandarla a otra parte.',
    },
    {
      id: 'bucle',
      padre: null,
      nombre: 'El bucle de siempre',
      categoria: 'ilustracion',
      queEs: 'El de la función original, con las variables en el `struct`.',
      porQue: 'La primera parte, `c->i = 0`, solo se ejecuta si se entra por el `case 0`.',
    },
    {
      id: 'parada',
      padre: null,
      nombre: 'La parada',
      ingles: 'yield',
      categoria: 'ilustracion',
      queEs: 'Deja el valor, apunta el estado y vuelve.',
      porQue: 'Son las tres cosas que en Python hace `yield`.',
    },
    {
      id: 'vuelta',
      padre: null,
      nombre: 'La entrada en mitad del bucle',
      categoria: 'ilustracion',
      queEs: 'Un `case` dentro del `for`. C lo permite.',
      porQue: 'Es el sitio que hay justo detrás de la parada. Lo siguiente que se ejecuta es `c->i++`.',
      sinElla: 'Habría que deshacer el bucle y escribirlo con saltos.',
    },
    {
      id: 'fin',
      padre: null,
      nombre: 'El estado del que no se sale',
      categoria: 'ilustracion',
      queEs: 'Ningún `case` vale 2, así que las llamadas siguientes van al `return 0`.',
      porQue: 'Se le puede seguir preguntando después de acabar.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'marco/estado', hacia: 'salto', explicacion: 'Decide adónde se va.' },
    { tipo: 'controla', desde: 'salto', hacia: 'bucle', explicacion: 'La primera vez entra por arriba.' },
    { tipo: 'controla', desde: 'salto', hacia: 'vuelta', explicacion: 'Las demás, por en medio.' },
    { tipo: 'alimenta', desde: 'marco/vivas', hacia: 'bucle', explicacion: 'Le dicen en qué vuelta va.' },
    { tipo: 'alimenta', desde: 'parada', hacia: 'marco/estado', explicacion: 'Apunta un 1 antes de irse.' },
    { tipo: 'alimenta', desde: 'parada', hacia: 'marco/valor', explicacion: 'Deja el número.' },
    {
      tipo: 'precede',
      desde: 'parada',
      hacia: 'vuelta',
      explicacion: 'Entre las dos corre quien ha llamado.',
    },
    { tipo: 'alimenta', desde: 'fin', hacia: 'marco/estado', explicacion: 'Lo deja en 2 para siempre.' },
  ],
  recorridos: [
    {
      id: 'dos-llamadas',
      titulo: 'Las dos primeras llamadas',
      pasos: [
        { pieza: 'salto', texto: 'La primera vez el estado vale 0. Se entra por arriba.' },
        { pieza: 'bucle', texto: '`i` pasa a valer 0 y es menor que `hasta`.' },
        { pieza: 'parada', texto: 'Se entrega el 0, se apunta un 1 en el estado y se vuelve.' },
        { pieza: 'vuelta', texto: 'La segunda vez el estado vale 1. Se cae dentro del bucle.' },
        { pieza: 'bucle', texto: '`i` pasa a 1, se compara, y se llega otra vez a la parada.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4134, lugar: 'p. 3' }],
};

export default diseccion;
