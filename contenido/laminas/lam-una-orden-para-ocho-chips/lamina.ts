import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const latencia = (lugar: string) => ({ recurso: 'chang-mutlu-2016-dram-latency', lugar });

const lamina: Lamina = {
  id: 'lam-una-orden-para-ocho-chips',
  titulo: 'Una orden para ocho chips',
  pregunta: '¿Por qué hacen falta ocho chips para leer una letra?',
  metros: 3e-3,
  omite: [
    'La dirección se parte aquí de la manera más fácil de seguir. Un controlador de verdad mezcla los bits, para que dos líneas seguidas caigan en bancos distintos.',
    'Los cables de órdenes son más de veinte, y se dibujan como uno. Los de datos llevan otros de acompañamiento, que marcan el momento de leer cada bit.',
    'El controlador se dibuja al lado de los chips. En la placa está dentro del procesador, a unos centímetros.',
    'Los bits que guarda el noveno chip dependen del código que use el controlador. Estos salen del programa del capítulo de la memoria.',
  ],
  fuentes: [
    rowhammer('§2.1 a §2.3 y figura 2, p. 2; tabla 3, p. 5'),
    latencia('§2.1 y §2.3, pp. 3-4'),
    salp('§2, p. 2, y §8, p. 9'),
    drepper('§2, pp. 3-4; §2.1.3, p. 7; §2.2.4, p. 10, y apéndice C, pp. 105-107'),
    { recurso: '17-2025-stanford-cs149-ai-datacenter-multi-gpu', lugar: 'diapositiva 63' },
  ],
  piezas: [
    {
      id: 'controlador',
      padre: null,
      nombre: 'Controlador de memoria',
      ingles: 'memory controller',
      categoria: 'implementacion',
      queEs: 'La parte del procesador que habla con los chips de la memoria.',
      porQue:
        'Las cachés piden bytes por su número, y los chips solo entienden de filas y de columnas. Alguien tiene que traducir y contar el tiempo entre una orden y la siguiente.',
      sinElla: 'La petición se quedaría en el procesador.',
      cita: rowhammer('§2.3 y figura 2, p. 2'),
    },
    {
      id: 'direccion',
      padre: null,
      nombre: 'La dirección, cortada en cuatro',
      ingles: 'address mapping',
      categoria: 'implementacion',
      queEs: 'Los 31 bits que dicen dónde está la H, repartidos en fila, banco, columna y byte.',
      porQue: 'Una cuadrícula no se busca por un número seguido. Se busca por fila y columna.',
      cifras: [
        {
          nombre: 'Bits para distinguir 2 GB',
          valor: '31',
          categoria: 'implementacion',
          matiz: 'dos elevado a 31 son 2\u202f147\u202f483\u202f648',
          cita: rowhammer('§2.2, p. 2'),
        },
      ],
      cita: drepper('§2.1.3, p. 7'),
    },
    {
      id: 'cables-de-ordenes',
      padre: null,
      nombre: 'Cables de órdenes',
      ingles: 'command and address bus',
      categoria: 'implementacion',
      queEs: 'Los que llevan a los ocho chips qué tienen que hacer y dónde.',
      porQue: 'Todos hacen lo mismo a la vez, así que basta con decirlo una vez.',
      sinElla: 'Los chips no sabrían qué fila abrir.',
      cita: salp('§2, p. 2'),
    },
    {
      id: 'reloj',
      padre: null,
      nombre: 'El reloj de la memoria',
      ingles: 'memory clock',
      categoria: 'implementacion',
      queEs: 'Una señal que sube y baja cada 1,25 nanosegundos. Todo lo demás se cuenta en golpes suyos.',
      porQue:
        'El controlador y los chips no se contestan «ya está». Los dos cuentan los mismos golpes, y así saben cuándo le toca a cada uno.',
      sinElla: 'Nadie sabría en qué momento mirar los cables.',
      cifras: [
        {
          nombre: 'Un golpe',
          valor: '1,25 ns',
          categoria: 'implementacion',
          matiz: 'en DDR3-1600, que da dos datos por golpe',
          cita: rowhammer('tabla 3, p. 5'),
        },
      ],
      cita: drepper('§2.2.4, p. 10'),
    },
    {
      id: 'chips',
      padre: null,
      nombre: 'Los ocho chips',
      ingles: 'rank',
      categoria: 'implementacion',
      queEs: 'Ocho pastillas iguales que obedecen a la vez, como si fueran una sola.',
      porQue: 'Cada una tiene ocho patas de datos. Entre las ocho llenan los 64 cables.',
      sinElla: 'Con una menos no se completa ninguna línea.',
      cita: latencia('§2.1, p. 3'),
    },
    {
      id: 'quinto-chip',
      padre: 'chips',
      nombre: 'El quinto, que tiene la H',
      categoria: 'implementacion',
      queEs: 'El que guarda el byte 4 de cada ocho.',
      porQue: 'Cada chip se queda siempre con el mismo byte de cada viaje.',
      sinElla: 'A la frase le faltarían la H y la «n».',
      cita: latencia('§2.1, p. 3'),
    },
    {
      id: 'cables-de-datos',
      padre: null,
      nombre: 'Cables de datos',
      ingles: 'data bus',
      categoria: 'implementacion',
      queEs: 'Sesenta y cuatro cables, ocho por chip. En cada viaje va un bit por cada uno.',
      porQue: 'Una pata más encarece el chip. Con ocho chips de ocho patas salen 8 bytes por viaje.',
      sinElla: 'Lo leído no podría salir de los chips.',
      cita: latencia('§2.1, p. 3'),
    },
    {
      id: 'linea',
      padre: null,
      nombre: 'La línea, viaje a viaje',
      ingles: 'cache line, 8-beat burst',
      categoria: 'implementacion',
      termino: 'linea-de-cache',
      queEs: 'Los 64 bytes que llegan al procesador. Cada fila es un viaje y cada columna, un chip.',
      porQue: 'Las cachés guardan y piden líneas enteras.',
      cifras: [
        {
          nombre: 'Viajes por línea',
          valor: '8',
          categoria: 'implementacion',
          matiz: '64 bytes en grupos de 8; entre todos, 5 ns',
          cita: latencia('§2.3, p. 4'),
        },
      ],
      cita: latencia('§2.3, p. 4'),
    },
    {
      id: 'noveno-chip',
      padre: null,
      nombre: 'Sitio para un noveno chip',
      ingles: 'ECC',
      categoria: 'implementacion',
      termino: 'ecc',
      queEs: 'El que llevan los servidores para darse cuenta de que un bit ha cambiado, y arreglarlo.',
      porQue: 'Con ocho chips, un bit cambiado llega como si estuviera bien.',
      sinElla: 'Es lo normal en un ordenador de casa.',
      cita: drepper('apéndice C, pp. 105-107'),
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'controlador',
      hacia: 'direccion',
      explicacion: 'Recibe un solo número y lo corta en cuatro.',
    },
    {
      tipo: 'alimenta',
      desde: 'direccion',
      hacia: 'cables-de-ordenes',
      explicacion: 'La fila y el banco van en la primera orden, y la columna, en la segunda.',
    },
    {
      tipo: 'controla',
      desde: 'controlador',
      hacia: 'cables-de-ordenes',
      explicacion: 'Pone en ellos una orden y cuenta golpes de reloj hasta la siguiente.',
    },
    {
      tipo: 'controla',
      desde: 'cables-de-ordenes',
      hacia: 'chips',
      explicacion: 'Los ocho reciben la misma orden en el mismo golpe.',
    },
    {
      tipo: 'controla',
      desde: 'reloj',
      hacia: 'cables-de-datos',
      explicacion: 'Marca cuándo cambia el bit de cada cable: una vez al subir y otra al bajar.',
    },
    {
      tipo: 'alimenta',
      desde: 'chips',
      hacia: 'cables-de-datos',
      explicacion: 'Cada chip pone un byte por viaje en los ocho cables que le tocan.',
    },
    {
      tipo: 'alimenta',
      desde: 'cables-de-datos',
      hacia: 'linea',
      explicacion: 'En ocho viajes la dejan entera en el procesador.',
    },
    {
      tipo: 'necesita',
      desde: 'linea',
      hacia: 'quinto-chip',
      explicacion: 'De él sale una columna entera, la de la H.',
    },
    {
      tipo: 'controla',
      desde: 'noveno-chip',
      hacia: 'linea',
      explicacion: 'Con sus ocho bits, el controlador comprueba los otros 64 de cada viaje.',
      cita: drepper('apéndice C, p. 106'),
    },
  ],
  recorridos: [
    {
      id: 'pedir',
      titulo: 'Pedir la línea de la H',
      pasos: [
        {
          pieza: 'controlador',
          texto:
            'La línea de la H no está en ninguna caché. Al controlador le llega su dirección, `0x1EFF6004`.',
        },
        {
          pieza: 'direccion',
          texto:
            'La corta en cuatro. La H está en la fila 7935 del banco 3, en la columna 0, y es el byte 4.',
        },
        {
          pieza: 'cables-de-ordenes',
          texto: '«Abre la fila 7935 del banco 3.» Los ocho chips lo reciben a la vez, y empieza la cuenta.',
        },
        {
          pieza: 'cables-de-ordenes',
          texto: 'Once golpes de reloj después, 13,75 nanosegundos, «lee la columna 0».',
        },
        {
          pieza: 'linea',
          texto:
            'Otros once golpes, y llega el primer viaje. Cada chip ha puesto un byte. El del quinto es la H.',
        },
        {
          pieza: 'linea',
          texto: 'Medio golpe más tarde, el segundo. La frase ya está entera, con el 0 que la acaba.',
        },
        {
          pieza: 'linea',
          texto: 'A los 32,5 nanosegundos han llegado los ocho, y el procesador tiene los 64 bytes.',
        },
      ],
    },
    {
      id: 'un-solo-byte',
      titulo: 'Pedir solo la H',
      pasos: [
        {
          pieza: 'direccion',
          texto:
            'De toda la línea, al programa le hace falta el byte 4. Ese número se lo queda el controlador.',
        },
        {
          pieza: 'chips',
          texto: 'En la orden no va, así que contestan los ocho. Con el primer viaje ya ha llegado la H.',
        },
        {
          pieza: 'linea',
          texto:
            'Y siguen hasta acabar la línea. Son 63 bytes que nadie había pedido, y se guardan en la caché por si acaso.',
        },
      ],
    },
    {
      id: 'falta-uno',
      titulo: 'El quinto chip no contesta',
      pasos: [
        {
          pieza: 'quinto-chip',
          texto: 'El quinto chip se ha estropeado. La orden sale igual, porque nadie espera un «recibido».',
        },
        {
          pieza: 'linea',
          texto:
            'Los otros siete ponen sus bytes. En los cables del quinto no hay nadie, y lo que se lea en ellos no vale.',
        },
        {
          pieza: 'linea',
          texto:
            'A la frase le faltan la H y la «n». A la línea, ocho bytes, y lo mismo a todas las demás de la memoria.',
        },
      ],
    },
    {
      id: 'con-nueve',
      titulo: 'Un bit cambiado, con un noveno chip',
      pasos: [
        {
          pieza: 'noveno-chip',
          texto:
            'En cada viaje, el noveno chip da ocho bits que se calcularon con los otros 64 al escribirlos en la memoria.',
        },
        {
          pieza: 'quinto-chip',
          texto: 'Uno de los vasos de la H se ha vaciado. En vez de `48` llega `40`, que es una arroba.',
        },
        {
          pieza: 'noveno-chip',
          texto:
            'El controlador repite la cuenta con lo que ha llegado. Lo que le sale es el número del bit que está mal, el 42.',
        },
        {
          pieza: 'linea',
          texto: 'Le da la vuelta y vuelve a ser una H. El programa no se entera de nada.',
        },
      ],
    },
    {
      id: 'dos-mal',
      titulo: 'Dos bits cambiados a la vez',
      pasos: [
        {
          pieza: 'quinto-chip',
          texto:
            'Esta vez se han vaciado los dos vasos llenos de la H. En vez de `48` llega `00`, que en C quiere decir que el texto se ha acabado.',
        },
        {
          pieza: 'noveno-chip',
          texto:
            'El controlador repite la cuenta y le sale un 7. Pero el bit 7 lo ha traído el primer chip, y está bien. Con dos cambiados, la cuenta no señala a ninguno de los dos.',
        },
        {
          pieza: 'noveno-chip',
          texto:
            'Uno de los ocho bits del noveno está puesto para que, contándolos todos, los unos de un viaje sean pares. Eran 20 y han llegado 18. Con un solo fallo serían impares, así que han sido dos.',
        },
        {
          pieza: 'controlador',
          texto:
            'Como no sabe cuáles son, no puede arreglarlos. Lo que hace es avisar, y el ordenador se para en vez de seguir con una letra que no es.',
        },
      ],
    },
  ],
};

export default lamina;
