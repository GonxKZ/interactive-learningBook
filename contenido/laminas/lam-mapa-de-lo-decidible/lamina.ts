import type { Lamina } from '#dominio/anatomia/lamina.ts';

const erickson = (lugar: string) => ({ recurso: 'erickson-2018-undecidable', lugar });

const lamina: Lamina = {
  id: 'lam-mapa-de-lo-decidible',
  titulo: 'Tres terrenos para las preguntas de sí o no',
  pregunta: '¿Qué puede prometer un programa cuando le haces una pregunta sobre otro programa?',
  omite: [
    'El tamaño de cada terreno no mide nada. En los tres hay infinitas preguntas.',
    'Por debajo del último hay más escalones, cada uno más difícil que el anterior, y no están dibujados.',
    'Decidible no quiere decir rápido. El mapa no dice cuánto se tarda.',
  ],
  fuentes: [erickson('§7.1 a §7.3, pp. 1 a 3'), erickson('§7.11, pp. 11 a 13')],
  piezas: [
    {
      id: 'decidible',
      padre: null,
      nombre: 'Decidible',
      categoria: 'ilustracion',
      queEs: 'Hay un programa que siempre acaba y siempre acierta.',
      porQue: 'Es lo que uno espera de un programa que contesta, y lo que no siempre se puede tener.',
      termino: 'decidible',
      cita: erickson('§7.1, pp. 1 y 2'),
    },
    {
      id: 'decidible/goto',
      padre: 'decidible',
      nombre: '¿Contiene algún `goto`?',
      categoria: 'ilustracion',
      queEs: 'Una pregunta sobre el texto del programa.',
      porQue: 'El texto tiene un final. Se lee entero y se contesta.',
    },
    {
      id: 'decidible/mil-pasos',
      padre: 'decidible',
      nombre: '¿Se para antes de mil pasos?',
      categoria: 'ilustracion',
      queEs: 'Una pregunta sobre lo que hace el programa, con un límite.',
      porQue: 'Se dan los mil pasos y se mira. El límite es lo que asegura que se acaba.',
    },
    {
      id: 'decidible/un-kib',
      padre: 'decidible',
      nombre: '¿Se para, si solo usa 1 KiB?',
      categoria: 'ilustracion',
      queEs: 'La pregunta de la parada para un programa con la memoria contada.',
      porQue:
        'Los estados son muchos, pero no infinitos. Si da más pasos que estados hay, ha repetido uno y no se parará.',
      cifras: [
        {
          nombre: 'Estados posibles de la memoria',
          valor: '2^8192, un número de 2467 cifras',
          categoria: 'ilustracion',
          matiz: 'contando solo los 8192 bits',
        },
      ],
    },
    {
      id: 'semidecidible',
      padre: null,
      nombre: 'Semidecidible',
      categoria: 'ilustracion',
      queEs:
        'Hay un programa que confirma todos los síes. Cuando la respuesta es no, puede quedarse esperando.',
      porQue:
        'Muchas preguntas se contestan con un «ha ocurrido», y para eso basta con mirar el tiempo suficiente.',
      termino: 'decidible',
      cita: erickson('§7.1, pp. 1 y 2'),
    },
    {
      id: 'parada',
      padre: 'semidecidible',
      nombre: '¿Se para?',
      categoria: 'ilustracion',
      queEs: 'El problema de la parada. Un programa, su entrada y la pregunta de si acabará.',
      porQue:
        'Si se para, ejecutándolo se acaba viendo. Que esté aquí y no en el terreno de arriba lo demuestra el programa que lleva la contraria.',
      sinElla: 'No habría en qué convertir las demás. Las otras preguntas de este terreno se apoyan en ella.',
      termino: 'problema-de-la-parada',
      cita: erickson('§7.9, teorema 12, p. 8'),
    },
    {
      id: 'semidecidible/escribe',
      padre: 'semidecidible',
      nombre: '¿Escribirá algo en la pantalla?',
      categoria: 'ilustracion',
      queEs: 'Una pregunta que parece más fácil que la de la parada.',
      porQue: 'Con dos cambios en el programa, quien la contestara contestaría también la de la parada.',
    },
    {
      id: 'semidecidible/sin-valor',
      padre: 'semidecidible',
      nombre: '¿Usará una variable sin valor?',
      categoria: 'ilustracion',
      queEs: 'La pregunta que el compilador intenta contestar con sus avisos.',
      porQue:
        'Si ocurre, ejecutando el programa se puede ver. Si no ocurre, siempre queda la duda de si ocurrirá.',
      termino: 'analisis-estatico',
    },
    {
      id: 'ni-eso',
      padre: null,
      nombre: 'Ni siquiera semidecidible',
      categoria: 'ilustracion',
      queEs: 'Ningún programa confirma todos los síes.',
      porQue:
        'Son preguntas cuya respuesta es que algo no ocurrirá nunca. Para verlo habría que esperar hasta el final, y no hay final.',
      cita: erickson('§7.3, lema 5, p. 3'),
    },
    {
      id: 'ni-eso/no-se-para',
      padre: 'ni-eso',
      nombre: '¿Seguirá en marcha para siempre?',
      categoria: 'ilustracion',
      queEs: 'La pregunta de la parada, al revés.',
      porQue: 'Si se pudieran confirmar los síes de las dos, juntas darían un decisor de la parada.',
      sinElla: 'La pregunta de la parada sería decidible, porque se podrían confirmar también los noes.',
    },
    {
      id: 'ni-eso/nunca-sin-valor',
      padre: 'ni-eso',
      nombre: '¿Está libre de variables sin valor?',
      categoria: 'ilustracion',
      queEs: 'Lo que nos gustaría que quisiera decir el silencio de un compilador.',
      porQue:
        'Un analizador que cuenta todos los caminos lo confirma en muchos programas. En todos no puede.',
      termino: 'falso-positivo',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'parada',
      hacia: 'semidecidible/escribe',
      explicacion:
        'Se quitan los `printf` del programa y se añade uno al final. Escribe algo si el programa del principio se para.',
      cita: erickson('§7.9, pp. 8 y 9'),
    },
    {
      tipo: 'transforma',
      desde: 'parada',
      hacia: 'semidecidible/sin-valor',
      explicacion: 'Se pone detrás del programa una variable sin valor. Se usa si el programa se para.',
    },
    {
      tipo: 'transforma',
      desde: 'ni-eso/no-se-para',
      hacia: 'ni-eso/nunca-sin-valor',
      explicacion: 'Con el mismo cambio, nunca se usa si el programa no se para.',
    },
    {
      tipo: 'necesita',
      desde: 'parada',
      hacia: 'ni-eso/no-se-para',
      explicacion: 'Para decidir la parada haría falta confirmar los síes de las dos.',
    },
    {
      tipo: 'equivale',
      desde: 'decidible/un-kib',
      hacia: 'decidible/mil-pasos',
      explicacion: 'Las dos se contestan dando un número de pasos que se sabe antes de empezar.',
    },
    {
      tipo: 'equivale',
      desde: 'decidible/goto',
      hacia: 'decidible/mil-pasos',
      explicacion: 'En las dos se sabe de antemano cuánto hay que mirar, un texto entero o mil pasos.',
    },
    {
      tipo: 'transforma',
      desde: 'parada',
      hacia: 'decidible/un-kib',
      explicacion: 'Al ponerle un límite a la memoria, la misma pregunta cambia de terreno.',
    },
  ],
  recorridos: [
    {
      id: 'de-arriba-abajo',
      titulo: 'La misma pregunta en los tres terrenos',
      pasos: [
        {
          pieza: 'decidible/mil-pasos',
          texto: 'Con un límite de pasos, la pregunta se contesta siempre. Se dan los pasos y se mira.',
        },
        {
          pieza: 'parada',
          texto:
            'Sin límite, el sí acaba llegando y el no puede no llegar. Es el primer escalón que se baja.',
        },
        {
          pieza: 'ni-eso/no-se-para',
          texto: 'Dale la vuelta a la pregunta y el que no llega es el sí. Es el segundo.',
        },
      ],
    },
    {
      id: 'del-compilador',
      titulo: 'Dónde cae el aviso del principio',
      pasos: [
        {
          pieza: 'semidecidible/sin-valor',
          texto: 'Con `litros`, basta con ejecutarla para ver el fallo.',
        },
        {
          pieza: 'ni-eso/nunca-sin-valor',
          texto:
            'De `abrigo` queremos oír que está bien. Es la pregunta contraria, y está un escalón más abajo.',
        },
      ],
    },
  ],
};

export default lamina;
