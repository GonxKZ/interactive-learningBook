import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const bits = (lugar: string) => ({ recurso: 'cmu-15213-2015-02-bits-ints', lugar });
const SEGUN_MICRON = 'según la hoja de datos de Micron para la velocidad DDR3-1600';

const lamina: Lamina = {
  id: 'lam-ocho-viajes-de-vuelta',
  titulo: 'Ocho viajes de vuelta',
  pregunta: '¿Por qué llegan 64 bytes si solo hacía falta uno?',
  metros: 3e-3,
  omite: [
    'Se dibujan las patas de uno de los ocho chips. Los otros siete hacen lo mismo a la vez, cada uno con su byte.',
    'Entre los chips y las cachés está el controlador de memoria, que recoge los viajes y arma la línea. Sale en la primera lámina.',
    'De la fila abierta se ven 8 líneas y faltan 120.',
    'Lo que se ha dejado en blanco son bytes que no pertenecen al programa de la portada, y no se sabe lo que valdrían.',
  ],
  fuentes: [
    drepper('§2.2.4, p. 10; §3.2, p. 16; §3.5.2, pp. 34-35'),
    salp('tabla 1, p. 3'),
    rowhammer('§2.2, p. 2'),
    bits('pág. 62'),
  ],
  piezas: [
    {
      id: 'fila-abierta',
      padre: null,
      nombre: 'La fila abierta',
      ingles: 'row buffer',
      categoria: 'implementacion',
      queEs: 'Los amplificadores de la fila 7935. Tienen 128 líneas de 64 bytes, listas para leer.',
      porQue: 'Mientras siga abierta, cualquiera de las 128 sale sin tener que tocar los vasos.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      id: 'selector',
      padre: null,
      nombre: 'El selector de columna',
      ingles: 'column decoder',
      categoria: 'implementacion',
      queEs: 'Escoge 64 de los 8192 bits que hay en la fila de cada chip.',
      porQue: 'El chip solo tiene ocho patas para sacar datos. No puede sacarlos todos.',
      sinElla: 'Habría que sacar la fila entera, 1024 viajes para usar uno.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      id: 'patas',
      padre: null,
      nombre: 'Las ocho patas del quinto chip',
      ingles: 'data pins',
      categoria: 'implementacion',
      queEs: 'Ocho contactos de metal. En cada viaje, cada uno pone un bit.',
      porQue: 'Entre los ocho ponen un byte. En el primer viaje es la H.',
      sinElla: 'La letra no podría salir del chip.',
      cita: drepper('§2.2.4, p. 10'),
    },
    {
      id: 'flancos',
      padre: null,
      nombre: 'Las subidas y bajadas del reloj',
      ingles: 'double data rate',
      categoria: 'implementacion',
      queEs: 'La señal que marca cuándo hay un bit nuevo en cada pata. Vale al subir y también al bajar.',
      porQue: 'Con el mismo reloj pasa el doble.',
      cifras: [
        {
          nombre: 'De un viaje al siguiente',
          valor: '0,625 ns',
          categoria: 'implementacion',
          matiz: SEGUN_MICRON,
        },
      ],
      cita: drepper('§2.2.4, p. 10'),
    },
    {
      id: 'linea',
      padre: null,
      nombre: 'La línea',
      ingles: 'cache line',
      categoria: 'implementacion',
      queEs: 'Los 64 bytes, en ocho palabras de ocho. Cada columna la pone un chip y cada fila es un viaje.',
      porQue: 'Es lo que cabe en un sitio de la caché, y lo que se pide siempre.',
      cita: drepper('§3.5.2, p. 34'),
    },
    {
      id: 'caches',
      padre: null,
      nombre: 'Las tres cachés',
      ingles: 'L1, L2, L3',
      categoria: 'implementacion',
      queEs: 'Tres memorias dentro del procesador. En cada una queda una copia de la línea.',
      porQue: 'Lo que se acaba de usar, y lo que está a su lado, se suele volver a pedir enseguida.',
      sinElla: 'Cada letra costaría otro viaje a la memoria.',
      cita: drepper('§3.2, p. 16'),
    },
    {
      id: 'puts',
      padre: null,
      nombre: '`puts`, contando letras',
      ingles: 'puts',
      categoria: 'implementacion',
      queEs: 'La función que escribe la frase. Antes la recorre hasta dar con el 0 del final.',
      porQue: 'En C un texto no lleva apuntado lo que mide. Para saberlo hay que leerlo.',
      cita: bits('pág. 62'),
    },
    {
      id: 'pantalla',
      padre: null,
      nombre: 'La ventana del terminal',
      ingles: 'terminal',
      categoria: 'implementacion',
      queEs: 'Donde acaba la frase, con sus once letras dibujadas.',
      porQue: 'Es lo que esperaba quien pulsó Intro.',
      cita: bits('pág. 62'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'fila-abierta',
      hacia: 'selector',
      explicacion: 'Le ofrece los 8192 bits que han leído los amplificadores.',
    },
    {
      tipo: 'alimenta',
      desde: 'selector',
      hacia: 'patas',
      explicacion: 'Les pasa los 64 escogidos, ocho para cada una.',
    },
    {
      tipo: 'controla',
      desde: 'flancos',
      hacia: 'patas',
      explicacion: 'Con cada subida y con cada bajada, todas ponen el bit siguiente.',
      cita: drepper('§2.2.4, p. 10'),
    },
    {
      tipo: 'alimenta',
      desde: 'patas',
      hacia: 'linea',
      explicacion: 'Un byte por viaje. Los otros siete chips ponen los demás.',
    },
    {
      tipo: 'copia',
      desde: 'linea',
      hacia: 'caches',
      explicacion: 'Se queda en las tres, por si se vuelve a pedir.',
    },
    {
      tipo: 'alimenta',
      desde: 'caches',
      hacia: 'puts',
      explicacion: 'La L1 le va dando las letras que pide.',
    },
    {
      tipo: 'alimenta',
      desde: 'puts',
      hacia: 'pantalla',
      explicacion: 'Le pide al núcleo que escriba los doce bytes de una vez.',
    },
  ],
  recorridos: [
    {
      id: 'ocho-viajes',
      titulo: 'Los ocho viajes',
      pasos: [
        {
          pieza: 'fila-abierta',
          texto:
            'La fila 7935 está abierta. En ella hay 128 líneas y hace falta la primera. Han pasado 13,75 nanosegundos.',
        },
        {
          pieza: 'selector',
          texto:
            'Llega la orden, «lee la columna 0». El selector separa los 64 bits que empiezan ahí y los lleva a las patas. Tarda otros 13,75.',
        },
        {
          pieza: 'patas',
          texto:
            'A los 27,5 nanosegundos cada pata pone su primer bit. Entre las ocho sale `0100 1000`, que es la H.',
        },
        {
          pieza: 'flancos',
          texto:
            'El reloj baja y todas cambian al siguiente. Ahora es la «n» de «mundo». Solo han pasado 0,625 nanosegundos.',
        },
        {
          pieza: 'linea',
          texto:
            'Con el octavo viaje se acaba, a los 32,5. Cada chip ha puesto ocho bytes, y entre los ocho han hecho la línea.',
        },
        {
          pieza: 'caches',
          texto:
            'La línea se copia en las tres cachés. Quien pidió la H ya la tiene, y todo lo que hay a su alrededor queda a mano.',
        },
      ],
    },
    {
      id: 'la-que-hace-falta',
      titulo: 'Primero, la que corre prisa',
      pasos: [
        {
          pieza: 'linea',
          texto:
            'Otro programa quiere la palabra que está en la columna 6. Pidiendo la línea por el principio, es la séptima en llegar, a los 31,25 nanosegundos.',
        },
        {
          pieza: 'selector',
          texto:
            'Se pide la columna 6, y los chips empiezan por ella. Llega en el primer viaje, y el programa puede seguir a los 27,5.',
        },
        {
          pieza: 'linea',
          texto:
            'Las demás vienen detrás, en el orden 6, 7, 4, 5, 2, 3, 0 y 1. La línea acaba llegando entera, y a la misma hora que antes.',
        },
      ],
    },
    {
      id: 'otra-linea',
      titulo: 'Y ahora, la de al lado',
      pasos: [
        {
          pieza: 'fila-abierta',
          texto:
            'Alguien pide la línea siguiente, la de la columna 8. La fila sigue abierta. El tiempo se cuenta desde esta orden.',
        },
        {
          pieza: 'linea',
          texto:
            'Empieza a llegar a los 13,75 nanosegundos y está entera a los 18,75. No ha hecho falta abrir nada.',
        },
        {
          pieza: 'selector',
          texto:
            'Si se piden una detrás de otra, entre dos no queda hueco. Las 128 de la fila salen en 640 nanosegundos, y son 8192 bytes.',
        },
      ],
    },
    {
      id: 'partida-en-dos',
      titulo: 'Si la frase cae entre dos líneas',
      pasos: [
        {
          pieza: 'linea',
          texto:
            'Si el compilador la hubiera dejado 52 bytes más allá, en esta línea solo cabrían ocho letras. `puts` lee «Hola, mu» y se queda sin más.',
        },
        {
          pieza: 'selector',
          texto:
            'Las otras tres están en la línea siguiente, y hay que pedirla. Son otros 13,75 nanosegundos.',
        },
        {
          pieza: 'puts',
          texto:
            'Llegan a los 41,25, con el 0 que acaba la frase. Doce bytes han costado dos lecturas, 128 bytes en total.',
        },
      ],
    },
    {
      id: 'sin-guardarla',
      titulo: 'Si nadie guardara la línea',
      pasos: [
        {
          pieza: 'caches',
          texto: 'Sin cachés no hay dónde dejarla. `puts` recibe la H, y los otros 63 bytes se tiran.',
        },
        {
          pieza: 'puts',
          texto: 'Para la «o» hay que volver a pedir la línea entera. Llega 13,75 nanosegundos después.',
        },
        {
          pieza: 'puts',
          texto:
            'Y así doce veces, contando el 0. Acaba a los 178,75 nanosegundos, y se han movido 768 bytes para usar 12.',
        },
      ],
    },
    {
      id: 'una-pata-suelta',
      titulo: 'Una pata que no hace contacto',
      pasos: [
        {
          pieza: 'patas',
          texto:
            'La pata del 8 no toca bien el módulo, y en ella siempre se lee un 0. La H llega como `0100 0000`, que es la arroba.',
        },
        {
          pieza: 'linea',
          texto:
            'En los ocho viajes falla el mismo bit. Donde ya había un 0 no se nota. En la «n» de «mundo» sí, y se convierte en una «f».',
        },
        {
          pieza: 'pantalla',
          texto:
            'El programa escribe «@ola, mufdo». Ha hecho todo lo que tenía que hacer, y nada le ha dicho que los datos venían mal.',
        },
      ],
    },
    {
      id: 'hasta-la-pantalla',
      titulo: 'De la caché a la pantalla',
      pasos: [
        {
          pieza: 'puts',
          texto: '`puts` mira la H. No es un 0, así que cuenta una letra y pasa a la siguiente.',
        },
        {
          pieza: 'puts',
          texto: 'Las demás están en la L1, a su lado. Al llegar al 0 se para. Ha contado once.',
        },
        {
          pieza: 'pantalla',
          texto:
            'Las copia, les pone detrás un salto de línea y le pide al núcleo que escriba doce bytes. El terminal los recibe y dibuja las once letras.',
        },
      ],
    },
  ],
};

export default lamina;
