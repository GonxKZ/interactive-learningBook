import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const latencia = (lugar: string) => ({ recurso: 'chang-mutlu-2016-dram-latency', lugar });
const clase = (lugar: string) => ({ recurso: 'mutlu-eth-2022-lec22-dram', lugar });
const SEGUN_MICRON = 'según la hoja de datos de Micron para la velocidad DDR3-1600';

const lamina: Lamina = {
  id: 'lam-leer-es-volver-a-escribir',
  titulo: 'Leer es volver a escribir',
  pregunta: 'Leer la letra la ha estropeado. ¿Quién la recompone?',
  metros: 1e-7,
  omite: [
    'Los dos inversores se dibujan como dos tarjetas que dicen lo que reciben y lo que dan. Cada uno son dos transistores.',
    'Que en el cable quepan diez veces más que en el vaso es un ejemplo. Los voltios de las tarjetas salen de esa cuenta.',
    'El momento en el que el vaso y el cable se igualan es aproximado. Los de 13,75, 35 y 48,75 nanosegundos son los del fabricante.',
    'De los 8192 amplificadores de la fila se dibuja uno, y los ocho vasos de delante son los de la H.',
  ],
  fuentes: [
    salp('§2.1, tabla 1 y figura 4, p. 3'),
    latencia('§2.1 y §2.2, p. 3; §2.3, p. 4; §4.3, p. 6; §5.1, p. 9; §6.2, p. 11'),
    rowhammer('§2.2 a §2.4, pp. 2-3'),
    drepper('§2.1.2, p. 6'),
    clase('diapositivas 124 y 152 a 157'),
  ],
  piezas: [
    {
      id: 'vaso',
      padre: null,
      nombre: 'El vaso',
      ingles: 'cell capacitor',
      categoria: 'implementacion',
      queEs: 'Uno de los de la H. Al abrirlo se ha quedado a la mitad.',
      porQue: 'Es lo que hay que volver a llenar o a vaciar.',
      cita: drepper('§2.1.2, p. 6'),
    },
    {
      id: 'interruptor',
      padre: null,
      nombre: 'El transistor, abierto',
      ingles: 'access transistor',
      categoria: 'implementacion',
      queEs: 'El paso entre el vaso y el cable.',
      porQue: 'Mientras siga abierto, lo que le pase al cable le pasa también al vaso.',
      sinElla: 'El amplificador escribiría en un cable que no lleva a ningún vaso.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      id: 'linea-de-bit',
      padre: null,
      nombre: 'El cable de la columna',
      ingles: 'bitline',
      categoria: 'implementacion',
      queEs:
        'Trae hasta el amplificador lo poco que ha salido del vaso, y luego se lleva de vuelta lo que él decide.',
      porQue: 'Sirve para leer y para escribir. No hay otro camino hasta el vaso.',
      cita: salp('§2.1, p. 3'),
    },
    {
      id: 'linea-de-referencia',
      padre: null,
      nombre: 'El cable contra el que se compara',
      ingles: 'reference bitline',
      categoria: 'implementacion',
      queEs: 'Otro cable igual, en el que no se ha abierto ningún vaso. Sigue a la mitad.',
      porQue: 'Para saber si algo ha subido un poco hace falta otro que no se haya movido.',
      sinElla: 'El amplificador no tendría con qué comparar siete centésimas de voltio.',
      cita: clase('diapositivas 154 y 157'),
    },
    {
      id: 'amplificador',
      padre: null,
      nombre: 'El amplificador',
      ingles: 'sense amplifier',
      categoria: 'implementacion',
      queEs: 'Dos inversores enfrentados. Lo que dice uno es lo que oye el otro.',
      porQue: 'De los dos cables, sube del todo el que esté un poco más alto y baja del todo al otro.',
      sinElla: 'Del vaso saldría una diferencia que no se puede leer, y nadie lo volvería a llenar.',
      cifras: [
        {
          nombre: 'Hasta que se puede leer',
          valor: '13,75 ns',
          categoria: 'implementacion',
          matiz: SEGUN_MICRON,
          cita: salp('tabla 1, p. 3'),
        },
        {
          nombre: 'Hasta que el vaso está repuesto',
          valor: '35 ns',
          categoria: 'implementacion',
          matiz: SEGUN_MICRON,
          cita: salp('tabla 1, p. 3'),
        },
      ],
      cita: clase('diapositivas 152 a 157'),
    },
    {
      id: 'precarga',
      padre: null,
      nombre: 'La pieza que junta los dos cables',
      ingles: 'precharge',
      categoria: 'implementacion',
      queEs: 'Un puente entre los dos. Se cierra después de cada fila y los deja a la mitad.',
      porQue: 'Si un cable guardara algo de la fila anterior, la siguiente se leería mal.',
      sinElla: 'El amplificador empezaría ya inclinado hacia un lado.',
      cita: salp('§2.1, p. 3'),
    },
    {
      id: 'los-ocho',
      padre: null,
      nombre: 'Los ocho de la H, a la vez',
      ingles: 'row',
      categoria: 'implementacion',
      queEs: 'Cada uno con su cable y su amplificador. A todos les pasa lo mismo en el mismo momento.',
      porQue: 'Se ve en ellos si la letra está, si se ha perdido o si ha vuelto.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      id: 'cronometro',
      padre: null,
      nombre: 'El tiempo desde que se abrió la fila',
      ingles: 'tRCD, tRAS, tRP',
      categoria: 'implementacion',
      queEs: 'Cuatro momentos: se abre, se puede leer, se puede cerrar y se puede abrir otra.',
      porQue: 'El chip no avisa cuando acaba. Hay que esperar lo que dice el fabricante.',
      cita: salp('tabla 1, p. 3'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'vaso',
      hacia: 'linea-de-bit',
      explicacion: 'Al abrirse la mueve siete centésimas de voltio.',
    },
    {
      tipo: 'alimenta',
      desde: 'linea-de-bit',
      hacia: 'amplificador',
      explicacion: 'Es una de las dos cosas que compara.',
    },
    {
      tipo: 'alimenta',
      desde: 'linea-de-referencia',
      hacia: 'amplificador',
      explicacion: 'Es la otra. No se ha movido de la mitad.',
    },
    {
      tipo: 'controla',
      desde: 'amplificador',
      hacia: 'linea-de-bit',
      explicacion: 'La empuja hasta 1,5 voltios o hasta 0, según lo que haya decidido.',
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      tipo: 'copia',
      desde: 'linea-de-bit',
      hacia: 'vaso',
      explicacion: 'Lo llena o lo vacía, porque el paso sigue abierto.',
      cita: salp('§2.1, p. 3'),
    },
    {
      tipo: 'equivale',
      desde: 'precarga',
      hacia: 'linea-de-referencia',
      explicacion: 'Al juntarlas, las dos líneas se quedan iguales, a la mitad.',
    },
    {
      tipo: 'controla',
      desde: 'interruptor',
      hacia: 'vaso',
      explicacion: 'Al cerrarse lo deja con el nivel que tenga en ese momento.',
    },
    {
      tipo: 'posee',
      desde: 'los-ocho',
      hacia: 'vaso',
      explicacion: 'Es uno de ellos, el que se ve grande.',
    },
    {
      tipo: 'controla',
      desde: 'cronometro',
      hacia: 'interruptor',
      explicacion: 'Hasta los 35 nanosegundos no se puede cerrar, porque el vaso aún no estaría repuesto.',
      cita: salp('tabla 1, p. 3'),
    },
  ],
  recorridos: [
    {
      id: 'era-un-uno',
      titulo: 'El vaso guardaba un 1',
      pasos: [
        {
          pieza: 'linea-de-referencia',
          texto:
            'Antes de abrir, los dos cables están iguales, a 0,75 voltios. El amplificador está apagado, en medio de los dos.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'Se abre el vaso y su cable sube a 0,818. El otro sigue a 0,75. En los ocho de la H todo ha quedado cerca de la mitad, y ahora mismo no hay ninguna letra.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Se enciende. El que está más alto sube y el otro baja, cada vez más deprisa. A los 13,75 nanosegundos el cable va por 1,35 voltios, y ya se puede leer. Era un 1.',
        },
        {
          pieza: 'vaso',
          texto:
            'El vaso seguía abierto, y ha subido con el cable. A los 35 está otra vez a 1,5. La H ha vuelto, y ahora sí se puede cerrar.',
        },
      ],
    },
    {
      id: 'era-un-cero',
      titulo: 'El vaso guardaba un 0',
      pasos: [
        {
          pieza: 'linea-de-bit',
          texto:
            'Un vaso vacío tira de su cable hacia abajo. Se queda a 0,682, y el de referencia, a 0,75. El más alto es ahora el otro.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Hace lo mismo que antes: sube al alto y baja al bajo. El cable va por 0,15 voltios, y se lee un 0.',
        },
        {
          pieza: 'vaso',
          texto:
            'El vaso, que había cogido algo de carga, se vuelve a vaciar por el mismo camino. Un 0 también hay que escribirlo de nuevo.',
        },
      ],
    },
    {
      id: 'perdio-demasiado',
      titulo: 'Había perdido demasiado',
      pasos: [
        {
          pieza: 'vaso',
          texto:
            'Este es el vaso que vale 8. Guardaba un 1, pero el refresco ha llegado tarde y solo le quedan 0,6 voltios.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'Al abrirlo, su cable se queda a 0,736. Es poco, pero está por debajo del otro, y al amplificador no le hace falta más.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Baja el cable hasta 0 y vacía el vaso del todo. Ha escrito un 0 donde había un 1. De los ocho sale un 64, la arroba.',
        },
      ],
    },
    {
      id: 'cerrar-pronto',
      titulo: 'Si se cerrara antes de tiempo',
      pasos: [
        {
          pieza: 'interruptor',
          texto:
            'A los 13,75 nanosegundos ya se ha leído, y alguien que tiene prisa cierra la fila. El vaso del 8 se queda como lo ha pillado, a 1,35 voltios.',
        },
        {
          pieza: 'vaso',
          texto:
            'Supongamos que es de los que peor aguantan y que en 64 milésimas de segundo se le escapan 0,65 voltios. Uno lleno del todo llegaría al refresco con 0,85. Este llega con 0,7.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Al abrirlo, el cable se queda a (0,7 + 7,5) / 11 = 0,745, por debajo de la mitad, y el amplificador escribe un 0. La H se ha perdido por una prisa de hace 64 milésimas.',
        },
      ],
    },
    {
      id: 'preparar-la-siguiente',
      titulo: 'Preparar la siguiente',
      pasos: [
        {
          pieza: 'interruptor',
          texto:
            'La fila se cierra. El vaso se queda con sus 1,5 voltios, ya sin nadie que lo toque. Los cables siguen donde los dejó el amplificador, uno arriba y otro abajo.',
        },
        {
          pieza: 'precarga',
          texto:
            'El puente los junta. Uno estaba a 1,5 y el otro a 0, así que se quedan los dos a 0,75, justo la mitad. A los 48,75 nanosegundos se puede abrir otra fila.',
        },
      ],
    },
    {
      id: 'escribir',
      titulo: 'Y si se quiere escribir',
      pasos: [
        {
          pieza: 'amplificador',
          texto:
            'Se empieza igual, abriendo la fila. El amplificador ha leído un 1 y lo está sosteniendo. Ahora llega la orden de escribir un 0.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'Basta con bajar el cable con más fuerza que él. El amplificador cae hacia el otro lado y se queda ahí, y el vaso se vacía. La H ha pasado a ser una arroba.',
        },
      ],
    },
  ],
};

export default lamina;
