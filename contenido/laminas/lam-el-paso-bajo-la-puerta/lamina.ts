import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const latencia = (lugar: string) => ({ recurso: 'chang-mutlu-2016-dram-latency', lugar });
const valvano = (lugar: string) => ({ recurso: 'valvano-2014-ebook-c04-digital-logic', lugar });

const lamina: Lamina = {
  id: 'lam-el-paso-bajo-la-puerta',
  titulo: 'El paso bajo la puerta',
  pregunta: '¿Cómo se abre un grifo en el que no se mueve nada?',
  metros: 5e-9,
  omite: [
    'El tamaño de los átomos y el de las demás piezas no guardan proporción. De orilla a orilla de un transistor caben muchos más.',
    'El vaso se dibuja encima de su orilla, y el cable, como un depósito. En el chip el condensador es un pozo hondo, y el cable, un hilo que recorre la columna.',
    'La tensión alta es falta de electrones. Cuando el nivel del vaso baja, lo que pasa es que le entran electrones desde el cable. Con agua se entiende antes, y la cuenta es la misma.',
    'Que en el cable quepan diez veces más es un ejemplo, y también lo son los 0,7 voltios que le faltan al vaso cuando la puerta se queda corta.',
  ],
  fuentes: [
    salp('§2.1 y §2.3 y figura 4, p. 3'),
    rowhammer('§2.1 a §2.4, pp. 2-3'),
    latencia('§2.1 y §2.2, p. 3'),
    drepper('§2.1.2, p. 6'),
    valvano('§4.2'),
  ],
  piezas: [
    {
      id: 'puerta',
      padre: null,
      nombre: 'La puerta',
      ingles: 'gate',
      categoria: 'implementacion',
      queEs: 'Una placa conductora que está encima del cristal y no lo toca.',
      porQue:
        'Con su tensión atrae electrones o deja de atraerlos. Así abre y cierra sin que se mueva ninguna pieza.',
      sinElla: 'No habría forma de elegir cuándo se abre el vaso.',
      cita: valvano('§4.2'),
    },
    {
      id: 'linea-de-palabra',
      padre: 'puerta',
      nombre: 'La línea de palabra',
      ingles: 'wordline',
      categoria: 'implementacion',
      queEs: 'El cable de la fila 7935. Cada trozo suyo que pasa sobre el cristal es una puerta.',
      porQue: 'Una sola línea sube las 8192 puertas de la fila a la vez.',
      cita: rowhammer('§2.1, p. 2'),
    },
    {
      id: 'oxido',
      padre: null,
      nombre: 'El óxido',
      ingles: 'gate oxide',
      categoria: 'ilustracion',
      queEs: 'Una capa finísima de aislante entre la puerta y el cristal.',
      porQue: 'Deja que la puerta atraiga electrones y no deja que lleguen a ella.',
      sinElla: 'La carga del vaso se iría por la puerta.',
      cita: valvano('§4.2'),
    },
    {
      id: 'canal',
      padre: null,
      nombre: 'El camino de electrones',
      ingles: 'channel',
      categoria: 'ilustracion',
      queEs: 'Los electrones que se juntan en la superficie del cristal, pegados al óxido.',
      porQue: 'Cuando hay bastantes, unen las dos orillas.',
      sinElla: 'El vaso seguiría aislado, que es como tiene que estar casi siempre.',
      cita: valvano('§4.2'),
    },
    {
      id: 'cristal',
      padre: null,
      nombre: 'El cristal de silicio',
      ingles: 'silicon crystal',
      categoria: 'ilustracion',
      queEs: 'Átomos de silicio en filas que se repiten cada 0,543 nanómetros.',
      porQue:
        'Por sí solo apenas conduce, y con un campo eléctrico se consigue que conduzca. Un trozo de cobre conduciría siempre.',
      sinElla: 'La puerta no tendría dónde juntar los electrones, y no habría paso que abrir.',
      cita: valvano('§4.2'),
    },
    {
      id: 'orillas',
      padre: 'cristal',
      nombre: 'Las dos orillas',
      ingles: 'source and drain',
      categoria: 'ilustracion',
      queEs: 'Dos zonas del mismo cristal con electrones de sobra. Una toca el vaso y la otra, el cable.',
      porQue: 'De ellas salen los electrones que forman el camino.',
      cita: valvano('§4.2'),
    },
    {
      id: 'vaso',
      padre: null,
      nombre: 'El vaso',
      ingles: 'cell capacitor',
      categoria: 'implementacion',
      queEs: 'Uno de los ocho de la H. Lleno está a 1,5 voltios.',
      porQue: 'Es lo que se quiere leer.',
      cita: drepper('§2.1.2, p. 6'),
    },
    {
      id: 'linea-de-bit',
      padre: null,
      nombre: 'El cable de la columna',
      ingles: 'bitline',
      categoria: 'implementacion',
      queEs: 'Donde acaba lo que sale del vaso. Aquí se dibuja como un depósito diez veces mayor.',
      porQue: 'Lleva hasta el amplificador lo poco que se mueve su nivel.',
      sinElla: 'El vaso se abriría hacia ninguna parte.',
      cita: salp('§2.1 y §2.3, p. 3'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'linea-de-palabra',
      hacia: 'puerta',
      explicacion: 'Le da su tensión. La de esta puerta y la de las otras 8191 de la fila.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      tipo: 'controla',
      desde: 'puerta',
      hacia: 'canal',
      explicacion: 'Con tensión lo forma y sin ella lo deshace.',
    },
    {
      tipo: 'necesita',
      desde: 'puerta',
      hacia: 'oxido',
      explicacion: 'Sin él tocaría el cristal, y su tensión y la del vaso se mezclarían.',
    },
    {
      tipo: 'alimenta',
      desde: 'orillas',
      hacia: 'canal',
      explicacion: 'Ponen los electrones.',
    },
    {
      tipo: 'alimenta',
      desde: 'vaso',
      hacia: 'linea-de-bit',
      explicacion: 'Al abrirse el camino reparte con ella lo que tenía.',
      cita: salp('§2.1, p. 3'),
    },
    {
      tipo: 'necesita',
      desde: 'canal',
      hacia: 'cristal',
      explicacion: 'Se forma en su superficie, pegado al óxido.',
    },
  ],
  recorridos: [
    {
      id: 'abrir',
      titulo: 'Abrir el paso',
      pasos: [
        {
          pieza: 'orillas',
          texto:
            'La puerta está a 0 y no hay camino. El vaso sigue a 1,5 voltios y el cable, a 0,75. Entre las dos orillas queda un trozo de cristal que nadie cruza.',
        },
        {
          pieza: 'puerta',
          texto:
            'Sube la línea de la fila, y la puerta pasa de 1,5 voltios. Tira de los electrones de las orillas, que empiezan a asomarse bajo el óxido.',
        },
        {
          pieza: 'canal',
          texto:
            'Se juntan los de los dos lados y ya hay camino. El vaso va por 1,2 voltios y el cable, por 0,78. Lo que pierde uno lo gana el otro.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'Se paran al llegar al mismo nivel, 0,818 voltios. El vaso ha bajado casi siete décimas. El cable ha subido menos de siete centésimas, y con eso habrá que saber que había un 1.',
        },
      ],
    },
    {
      id: 'guardaba-un-cero',
      titulo: 'Si guardaba un cero',
      pasos: [
        {
          pieza: 'vaso',
          texto:
            'Este es uno de los seis vacíos de la H. Está a 0 voltios, y el cable, como siempre, a 0,75.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'Al abrir el paso es el cable el que llena un poco el vaso. Se igualan a 0,682, casi siete centésimas por debajo de la mitad.',
        },
      ],
    },
    {
      id: 'cable-mas-largo',
      titulo: 'Con un cable el doble de largo',
      pasos: [
        {
          pieza: 'linea-de-bit',
          texto:
            'Si el cable cruzara el doble de filas, en él cabría el doble: veinte veces lo que en el vaso. Sigue estando a la mitad, a 0,75.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'Se igualan a 0,786 voltios. Del 1 que había queda un rastro de menos de cuatro centésimas, casi la mitad que antes.',
        },
      ],
    },
    {
      id: 'cerrado-gotea',
      titulo: 'Cerrado, y aun así gotea',
      pasos: [
        {
          pieza: 'vaso',
          texto: 'La fila se acaba de cerrar. El vaso está lleno, y la puerta, a 0 voltios.',
        },
        {
          pieza: 'canal',
          texto:
            'De vez en cuando se cuela un electrón, aunque no haya camino. Al cabo de unas decenas de milésimas de segundo este vaso ha bajado a 1,2 voltios.',
        },
      ],
    },
    {
      id: 'puerta-corta',
      titulo: 'Si la puerta no pasara de 1,5',
      pasos: [
        {
          pieza: 'puerta',
          texto:
            'Toca rellenar. El cable ha subido hasta los 1,5 voltios, la puerta está más arriba, y el vaso se llena entero.',
        },
        {
          pieza: 'vaso',
          texto:
            'Con la puerta a 1,5 justos, el camino se corta solo cuando el vaso llega a 0,8. Se quedaría a cinco centésimas de la raya, y el 1 no duraría nada.',
        },
      ],
    },
  ],
};

export default lamina;
