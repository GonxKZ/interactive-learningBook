import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const DREPPER = '03-paper-2011-drepper-futex-2011';

const texto = `int visto = 0;
if (valor.compare_exchange_strong(visto, 1)) return;
if (visto != 2) visto = valor.exchange(2);
while (visto != 0) {
    duerme(valor, 2);
    visto = valor.exchange(2);
}
`;

const diseccion: Diseccion = {
  id: 'dis-mutex-que-duerme',
  titulo: 'Coger un mutex que duerme a quien espera',
  pregunta: '¿Por qué hay tres valores y no dos, y por qué al despertar se vuelve a poner un 2?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Si está libre, pon un 1 y entra. Si no, avisa poniendo un 2, por si quien está dentro no sabe que hay alguien. Mientras no lo encuentres libre, duerme si sigue habiendo un 2, y al despertar vuelve a intentarlo poniendo otro 2.',
  fuentes: [{ recurso: DREPPER, lugar: '§5, p. 6 a 9' }],
  tramos: {
    rapido: [{ linea: 1, columna: 1, lineaFinal: 2, columnaFinal: 53 }],
    'rapido/uno': [{ linea: 2, columna: 42, lineaFinal: 2, columnaFinal: 43 }],
    avisar: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 43 }],
    'avisar/ahorro': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 15 }],
    'avisar/dos': [{ linea: 3, columna: 40, lineaFinal: 3, columnaFinal: 41 }],
    bucle: [{ linea: 4, columna: 1, lineaFinal: 7, columnaFinal: 2 }],
    'bucle/libre': [{ linea: 4, columna: 8, lineaFinal: 4, columnaFinal: 18 }],
    'bucle/dormir': [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 21 }],
    'bucle/otra-vez': [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 30 }],
  },
  piezas: [
    {
      id: 'rapido',
      padre: null,
      nombre: 'El camino rápido',
      categoria: 'implementacion',
      queEs: 'Si el entero vale 0, lo cambia por un 1 y sale.',
      porQue: 'Casi siempre está libre, y entonces no hace falta nada más. El núcleo ni se entera.',
      sinElla: 'Se pondría un 2 desde el principio, y al soltar se avisaría siempre a nadie.',
    },
    {
      id: 'rapido/uno',
      padre: 'rapido',
      nombre: 'El 1',
      categoria: 'implementacion',
      queEs: 'Quiere decir «cogido, y que se sepa no espera nadie».',
      porQue: 'Quien suelta y ve un 1 se ahorra la llamada al sistema.',
      sinElla: 'Solo se sabría si está cogido, como en la primera versión, y habría que avisar cada vez.',
    },
    {
      id: 'avisar',
      padre: null,
      nombre: 'Decir que se espera',
      categoria: 'implementacion',
      queEs: 'Pone un 2 y mira qué había. Si había un 0, es que lo han soltado justo ahora, y ya es suyo.',
      porQue: 'Antes de dormirse hay que dejar dicho que alguien tiene que despertarle.',
      sinElla:
        'El entero seguiría valiendo 1, el núcleo no le dejaría dormir, y se habría entrado en él para nada.',
    },
    {
      id: 'avisar/ahorro',
      padre: 'avisar',
      nombre: 'Si no hay ya un 2',
      categoria: 'implementacion',
      queEs: 'Se salta la escritura cuando otro ya ha avisado.',
      porQue: 'Cada intercambio se lleva la línea de caché de quien está dentro.',
    },
    {
      id: 'avisar/dos',
      padre: 'avisar',
      nombre: 'El 2',
      categoria: 'implementacion',
      queEs: 'Quiere decir «cogido, y puede que alguien duerma».',
      porQue: 'Es lo que mira quien suelta para saber si tiene que llamar al núcleo.',
      sinElla: 'Con dos valores no se distingue un mutex sin nadie de uno con diez esperando.',
      cita: { recurso: DREPPER, lugar: '§5, p. 6' },
    },
    {
      id: 'bucle',
      padre: null,
      nombre: 'Hasta que sea suyo',
      categoria: 'implementacion',
      queEs: 'Duerme y lo vuelve a intentar.',
      porQue: 'Que te despierten no quiere decir que sea tuyo. Otro ha podido llegar antes.',
      sinElla: 'Un hilo despertado entraría sin mirar, y podría haber dos dentro.',
    },
    {
      id: 'bucle/libre',
      padre: 'bucle',
      nombre: '¿Estaba libre?',
      categoria: 'implementacion',
      queEs: 'Un 0 quiere decir que el intercambio lo ha encontrado libre y lo ha cogido.',
      porQue: '`exchange` hace dos cosas a la vez, mirar y quedárselo.',
    },
    {
      id: 'bucle/dormir',
      padre: 'bucle',
      nombre: 'Dormir si sigue en 2',
      categoria: 'implementacion',
      queEs: 'Llama a `futex`. El núcleo compara y solo le duerme si el entero sigue valiendo 2.',
      porQue:
        'Entre poner el 2 y dormirse, el otro ha podido soltar y avisar cuando todavía no dormía nadie.',
      sinElla: 'Ese aviso se perdería, y el hilo se quedaría dormido con el mutex libre.',
      termino: 'futex',
      cita: { recurso: DREPPER, lugar: '§2, p. 1' },
    },
    {
      id: 'bucle/otra-vez',
      padre: 'bucle',
      nombre: 'Otra vez con un 2',
      categoria: 'implementacion',
      queEs: 'Lo intenta coger dejando un 2, aunque puede que ya no espere nadie más.',
      porQue: 'Al despertar no sabe si quedan otros dormidos. Si se equivoca, sobra un aviso.',
      sinElla: 'Con un 1, los que siguieran dormidos se quedarían así para siempre.',
      cita: { recurso: DREPPER, lugar: '§5, p. 8' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'rapido',
      hacia: 'avisar',
      explicacion: 'Solo se llega aquí si no estaba libre. En `visto` queda lo que había, un 1 o un 2.',
    },
    {
      tipo: 'alimenta',
      desde: 'rapido',
      hacia: 'avisar/ahorro',
      explicacion: 'El intento fallido deja en `visto` el valor que ha encontrado.',
    },
    {
      tipo: 'precede',
      desde: 'avisar',
      hacia: 'bucle',
      explicacion: 'El núcleo solo duerme a quien encuentra un 2, y el 2 se pone aquí.',
    },
    {
      tipo: 'necesita',
      desde: 'bucle/dormir',
      hacia: 'avisar/dos',
      explicacion: 'El valor que espera encontrar el núcleo es el que se acaba de poner.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/otra-vez',
      hacia: 'bucle/libre',
      explicacion: 'Lo que había al intercambiar decide si se sale o se da otra vuelta.',
    },
    {
      tipo: 'equivale',
      desde: 'rapido/uno',
      hacia: 'avisar/dos',
      explicacion: 'Para saber si se puede entrar da igual cuál sea. Solo cambia lo que hace quien suelta.',
    },
  ],
  recorridos: [
    {
      id: 'llega-y-esta-cogido',
      titulo: 'Llegas y está cogido',
      pasos: [
        { pieza: 'rapido', texto: 'Hay un 1. El cambio de 0 por 1 no se hace, y `visto` vale 1.' },
        { pieza: 'avisar', texto: 'Pones un 2. Había un 1, así que sigue sin ser tuyo.' },
        { pieza: 'bucle/dormir', texto: 'El entero vale 2. El núcleo te duerme.' },
        { pieza: 'bucle/otra-vez', texto: 'Te han despertado. Pones un 2 y había un 0.' },
        {
          pieza: 'bucle/libre',
          texto: 'Es tuyo. Cuando salgas verás el 2 y avisarás, aunque quizá no duerma nadie.',
        },
      ],
    },
    {
      id: 'lo-sueltan-justo-antes',
      titulo: 'Lo sueltan justo antes de dormirte',
      pasos: [
        { pieza: 'avisar', texto: 'Pones un 2 y había un 1.' },
        {
          pieza: 'bucle/dormir',
          texto:
            'Antes de que llames, el otro ha puesto un 0 y ha avisado. El núcleo ve el 0 y vuelves sin dormirte.',
        },
        { pieza: 'bucle/otra-vez', texto: 'Pones un 2, había un 0, y entras.' },
      ],
    },
  ],
};

export default diseccion;
