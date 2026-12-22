import type { Lamina } from '#dominio/anatomia/lamina.ts';

const amd = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });
const mutlu = (lugar: string) => ({ recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar });

const lamina: Lamina = {
  id: 'lam-predictor-de-saltos',
  titulo: 'La parte del núcleo que adivina',
  pregunta: '¿De dónde sale la dirección de las próximas instrucciones antes de haber leído las de ahora?',
  omite: [
    'El predictor de la dirección es un gshare de cuatro bits de historia, que se puede seguir a mano. AMD solo dice que el de Zen 4 usa la historia global, y no publica cómo es por dentro.',
    'Las tablas están dibujadas con unas pocas entradas. Sus tamaños de verdad van en las cifras.',
    'La BTB tiene dos niveles y aquí hay uno. En el segundo se pierden ciclos, y el dibujo no los cuenta.',
    'Se busca un bloque cada vez y se corrige enseguida. En un núcleo de verdad hay muchas apuestas sin resolver a la vez.',
  ],
  fuentes: [mutlu('pp. 24 a 27, 40, 43, 117 y 119'), amd('§2.8.1, págs. 21 a 23')],
  piezas: [
    {
      id: 'direccion',
      padre: null,
      nombre: 'Dirección de búsqueda',
      ingles: 'fetch address',
      categoria: 'implementacion',
      queEs: 'El sitio de la memoria del que se van a traer las próximas instrucciones.',
      porQue: 'Hace falta una nueva en cada ciclo, sin esperar a saber qué instrucciones hay en la anterior.',
      sinElla: 'No habría de dónde buscar, y el resto del núcleo se quedaría sin trabajo.',
      termino: 'contador-de-programa',
      cita: amd('§2.8.1.1, pág. 21'),
    },
    {
      id: 'btb',
      padre: null,
      nombre: 'BTB',
      ingles: 'branch target buffer',
      categoria: 'implementacion',
      queEs: 'Una tabla de saltos conocidos. Con la dirección de un salto da la dirección a la que fue.',
      porQue: 'Dice que ahí hay un salto cuando todavía no se ha decodificado nada.',
      sinElla:
        'Habría que esperar a decodificar cada salto para saber adónde va, y se perderían varios ciclos en todos los que se toman.',
      cifras: [
        {
          nombre: 'Primer nivel',
          valor: '1536 entradas',
          categoria: 'implementacion',
          matiz: 'en Zen 4, sin perder ningún ciclo en los saltos directos',
          cita: amd('§2.8.1.2, pág. 22'),
        },
        {
          nombre: 'Segundo nivel',
          valor: '7680 entradas',
          categoria: 'implementacion',
          matiz: 'en Zen 4, y corregir con él cuesta tres ciclos',
          cita: amd('§2.8.1.2, pág. 22'),
        },
      ],
      termino: 'btb',
      cita: amd('§2.8.1.2, pág. 22'),
    },
    {
      id: 'entrada',
      padre: 'btb',
      nombre: 'Entrada de la BTB',
      categoria: 'ilustracion',
      queEs: 'Lo que se recuerda de un salto, con la dirección en la que está, de qué clase es y adónde fue.',
      porQue:
        'La clase decide quién contesta. Un condicional pregunta a los contadores, y un `ret`, a la pila.',
      familia: { cuantas: 1536, seDistinguenPor: 'la dirección del salto que guardan' },
    },
    {
      id: 'historia',
      padre: null,
      nombre: 'Historia',
      ingles: 'global history register',
      categoria: 'implementacion',
      queEs: 'Los resultados de los últimos saltos, un bit por cada uno. El más reciente está a la derecha.',
      porQue: 'Lo que acaban de hacer otros saltos suele decir lo que hará este.',
      sinElla: 'Cada salto se predeciría por su cuenta, y un bucle corto fallaría siempre a la salida.',
      termino: 'historia-de-saltos',
      cita: amd('§2.8.1.5, pág. 23'),
    },
    {
      id: 'mezcla',
      padre: null,
      nombre: 'XOR',
      categoria: 'ilustracion',
      queEs: 'Una puerta por bit. Junta la dirección del salto y la historia en el número de un contador.',
      porQue: 'Usa todos los bits de las dos cosas sin que la tabla tenga que ser mayor.',
      sinElla: 'Habría que repartir los bits del número entre la dirección y la historia.',
      cita: mutlu('p. 40'),
    },
    {
      id: 'contadores',
      padre: null,
      nombre: 'Tabla de contadores',
      ingles: 'pattern history table',
      categoria: 'ilustracion',
      queEs: 'Los contadores de dos bits, todos juntos. Nadie apunta de qué salto es cada uno.',
      porQue: 'Contesta si el salto se toma.',
      sinElla: 'Solo se podría apostar siempre lo mismo.',
      cita: mutlu('p. 43'),
    },
    {
      id: 'contador',
      padre: 'contadores',
      nombre: 'Contador de dos bits',
      ingles: 'two-bit saturating counter',
      categoria: 'ilustracion',
      queEs: 'Un número de 0 a 3. Con 2 o 3 se apuesta que el salto se toma.',
      porQue: 'Hace falta equivocarse dos veces seguidas para que un 3 cambie de opinión.',
      termino: 'contador-saturado',
      familia: { cuantas: 16, seDistinguenPor: 'su número, que sale de mezclar dirección e historia' },
      cita: mutlu('p. 24'),
    },
    {
      id: 'pila',
      padre: null,
      nombre: 'Pila de direcciones de vuelta',
      ingles: 'return address stack',
      categoria: 'implementacion',
      queEs: 'Las direcciones a las que habrá que volver, con la de la última llamada arriba.',
      porQue: 'Un `ret` vuelve cada vez a un sitio distinto, y siempre es el que está arriba.',
      sinElla:
        'Se apostaría por el último sitio al que volvió, que falla en cuanto la función se llama desde dos.',
      cifras: [
        {
          nombre: 'Direcciones',
          valor: '32',
          categoria: 'implementacion',
          matiz: 'por hilo, en Zen 4',
          cita: amd('§2.8.1.3, pág. 22'),
        },
      ],
      termino: 'pila-de-direcciones-de-vuelta',
      cita: amd('§2.8.1.3, pág. 22'),
    },
    {
      id: 'indirectos',
      padre: null,
      nombre: 'Destinos de los indirectos',
      ingles: 'indirect target array',
      categoria: 'implementacion',
      queEs: 'Una tabla de destinos para los saltos que van a donde diga un registro.',
      porQue: 'Un mismo salto puede tener muchos destinos, y la historia ayuda a elegir entre ellos.',
      cifras: [
        {
          nombre: 'Entradas',
          valor: '3072',
          categoria: 'implementacion',
          matiz: 'en Zen 4',
          cita: amd('§2.8.1.4, pág. 23'),
        },
      ],
      cita: amd('§2.8.1.4, pág. 23'),
    },
    {
      id: 'eleccion',
      padre: null,
      nombre: 'La que se elige',
      ingles: 'next-address logic',
      categoria: 'implementacion',
      queEs:
        'Un cambio de vías con cuatro entradas, que son el bloque de debajo, el destino de la BTB, el de la pila y el de los indirectos.',
      porQue: 'Solo se puede buscar en un sitio.',
      sinElla: 'Habría varias propuestas y ninguna dirección.',
      cita: amd('§2.8.1.1, pág. 21'),
    },
    {
      id: 'cola',
      padre: null,
      nombre: 'Instrucciones buscadas',
      categoria: 'implementacion',
      queEs: 'Las que ya han entrado por el camino apostado y todavía no se sabe si valen.',
      porQue: 'Son el trabajo que se adelanta mientras el salto no se resuelve.',
      sinElla: 'El núcleo estaría parado desde que ve un salto hasta que lo ejecuta.',
      capitulo: 'fuera-de-orden',
      cita: amd('§2.8, pág. 21'),
    },
    {
      id: 'comprobacion',
      padre: null,
      nombre: 'Unidad que ejecuta el salto',
      ingles: 'branch execution unit',
      categoria: 'implementacion',
      queEs: 'Hace la comparación de verdad y mira si coincide con la apuesta.',
      porQue: 'Una apuesta solo sirve si alguien la comprueba.',
      sinElla: 'Un fallo no se descubriría nunca, y el programa seguiría por el camino que no era.',
      cifras: [
        {
          nombre: 'Coste de un fallo',
          valor: '11 a 18 ciclos',
          categoria: 'implementacion',
          matiz: 'en Zen 4, casi siempre 13',
          cita: amd('§2.8, pág. 21'),
        },
      ],
      termino: 'fallo-de-prediccion',
      cita: amd('§2.10.2, pág. 33'),
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'direccion',
      hacia: 'entrada',
      explicacion: 'Con ella se busca en la BTB si ahí hay un salto conocido.',
    },
    {
      tipo: 'alimenta',
      desde: 'direccion',
      hacia: 'mezcla',
      explicacion: 'Pone sus bits bajos en una de las dos entradas de cada puerta.',
    },
    {
      tipo: 'alimenta',
      desde: 'historia',
      hacia: 'mezcla',
      explicacion: 'Pone los últimos resultados en la otra entrada.',
    },
    {
      tipo: 'apunta',
      desde: 'mezcla',
      hacia: 'contador',
      explicacion: 'Lo que sale es el número del contador que toca mirar.',
    },
    {
      tipo: 'alimenta',
      desde: 'entrada',
      hacia: 'eleccion',
      explicacion: 'Propone el destino que tuvo este salto la última vez.',
    },
    {
      tipo: 'controla',
      desde: 'contador',
      hacia: 'eleccion',
      explicacion: 'Si el salto es condicional, decide entre su destino y el bloque de debajo.',
    },
    {
      tipo: 'alimenta',
      desde: 'pila',
      hacia: 'eleccion',
      explicacion: 'Cuando el salto es un `ret`, propone la dirección de arriba.',
    },
    {
      tipo: 'alimenta',
      desde: 'indirectos',
      hacia: 'eleccion',
      explicacion: 'Propone uno de los destinos que ha tenido un salto indirecto.',
    },
    {
      tipo: 'necesita',
      desde: 'indirectos',
      hacia: 'historia',
      explicacion: 'Con ella elige entre los varios destinos de un mismo salto.',
    },
    {
      tipo: 'alimenta',
      desde: 'eleccion',
      hacia: 'direccion',
      explicacion: 'La elegida es la dirección en la que se busca en el ciclo siguiente.',
    },
    {
      tipo: 'controla',
      desde: 'direccion',
      hacia: 'cola',
      explicacion: 'Las instrucciones que entran en la cola son las que hay en ella.',
    },
    {
      tipo: 'precede',
      desde: 'cola',
      hacia: 'comprobacion',
      explicacion: 'El salto llega aquí bastantes ciclos después de haberse buscado.',
    },
    {
      tipo: 'controla',
      desde: 'comprobacion',
      hacia: 'contador',
      explicacion: 'Lo sube si el salto se ha tomado y lo baja si no.',
    },
    {
      tipo: 'alimenta',
      desde: 'comprobacion',
      hacia: 'historia',
      explicacion: 'Si se había apostado mal, pone en la historia el resultado bueno.',
    },
    {
      tipo: 'invalida',
      desde: 'comprobacion',
      hacia: 'cola',
      explicacion: 'Cuando la apuesta era mala, tira todo lo que entró detrás del salto.',
    },
  ],
  recorridos: [
    {
      id: 'un-salto-conocido',
      titulo: 'El salto que cierra un bucle de cuatro vueltas',
      pasos: [
        {
          pieza: 'direccion',
          texto: 'Se va a buscar en la dirección 100. En ella hay un salto, pero todavía no lo sabe nadie.',
        },
        {
          pieza: 'entrada',
          texto:
            'La BTB sí lo recuerda. Es un salto condicional, y la última vez fue al principio del bucle.',
        },
        {
          pieza: 'historia',
          texto:
            'Los cuatro últimos resultados son 1011, sí, no, sí y sí. Dicen que esta es la tercera vuelta.',
        },
        { pieza: 'mezcla', texto: '1100100, que es 100, XOR 1011 da 1101111, que es 111.' },
        {
          pieza: 'contador',
          texto: 'El contador 111 vale 3. En la tercera vuelta este salto se ha tomado siempre.',
        },
        { pieza: 'eleccion', texto: 'Así que se elige el destino de la BTB y no el bloque de debajo.' },
        {
          pieza: 'cola',
          texto: 'En el ciclo siguiente ya entran las instrucciones del principio del bucle.',
        },
        {
          pieza: 'comprobacion',
          texto: 'Muchos ciclos después se ejecuta el salto. Se ha tomado, y no hay que tocar nada.',
        },
      ],
    },
    {
      id: 'una-llamada-y-su-vuelta',
      titulo: 'Una llamada y su vuelta',
      pasos: [
        {
          pieza: 'entrada',
          texto:
            'La BTB dice que ahí hay un `call` y a qué función va. Los contadores no hacen falta, porque un `call` siempre se toma.',
        },
        { pieza: 'pila', texto: 'La dirección de la instrucción de debajo se apila. Será la de la vuelta.' },
        { pieza: 'cola', texto: 'Entran las instrucciones de la función, que son pocas.' },
        {
          pieza: 'entrada',
          texto:
            'Se llega a su `ret`. La BTB sabe que es un `ret`, y el destino que recuerda es el de la vuelta anterior, que era otra.',
        },
        {
          pieza: 'pila',
          texto:
            'Por eso se pregunta a la pila. La dirección de arriba es la que dejó la última llamada, y se saca.',
        },
        { pieza: 'eleccion', texto: 'Se elige la de la pila, y la búsqueda sigue justo debajo del `call`.' },
      ],
    },
    {
      id: 'un-fallo',
      titulo: 'Lo que pasa cuando la apuesta era mala',
      pasos: [
        {
          pieza: 'contador',
          texto: 'El contador vale 3 y se apuesta que el salto se toma. Esta vez no se va a tomar.',
        },
        {
          pieza: 'cola',
          texto: 'Entran instrucciones del destino, un ciclo tras otro. Ninguna de ellas toca.',
        },
        { pieza: 'comprobacion', texto: 'El salto se ejecuta por fin, y la comparación dice que no.' },
        {
          pieza: 'cola',
          texto:
            'Se tiran las instrucciones que habían entrado detrás. En un Zen 4 son entre 11 y 18 ciclos de trabajo.',
        },
        {
          pieza: 'contador',
          texto: 'El contador baja a 2. Todavía apuesta que sí, y hará falta otro fallo para que cambie.',
        },
        {
          pieza: 'historia',
          texto: 'La historia vuelve a como estaba al llegar al salto, y entra el resultado de verdad.',
        },
        { pieza: 'direccion', texto: 'Se empieza a buscar en la instrucción de debajo del salto.' },
      ],
    },
  ],
};

export default lamina;
