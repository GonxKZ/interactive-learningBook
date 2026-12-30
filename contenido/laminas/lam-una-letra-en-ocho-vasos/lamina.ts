import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const escalar = (lugar: string) => ({ recurso: 'mutlu-2013-memory-scaling', lugar });
const bits = (lugar: string) => ({ recurso: 'cmu-15213-2015-02-bits-ints', lugar });

const lamina: Lamina = {
  id: 'lam-una-letra-en-ocho-vasos',
  titulo: 'Una letra en ocho vasos',
  pregunta: '¿Cuánto dura una H si nadie la mira?',
  metros: 1e-7,
  omite: [
    'Un condensador de memoria se parece a un vaso en que se llena y se vacía. Por dentro son dos placas separadas por un aislante, y en este dibujo no salen.',
    'Los ocho están juntos para poder leerlos. En el chip se reparten, y los fabricantes no publican dónde cae cada uno.',
    'El transistor que abre y cierra cada vaso no está dibujado. Es de lo que trata la lámina siguiente.',
    'Lo deprisa que se vacía cada uno es un ejemplo. Entre dos vasos del mismo chip puede haber mucha diferencia.',
  ],
  fuentes: [
    drepper('§2.1.2, p. 6'),
    salp('§2.1 y figura 4, p. 3'),
    rowhammer('§2.4, p. 3, y §6.4, p. 9'),
    escalar('§IV.A, p. 2'),
    bits('pág. 16, 20 y 62'),
  ],
  piezas: [
    {
      id: 'vasos',
      padre: null,
      nombre: 'Los ocho condensadores',
      ingles: 'capacitors',
      categoria: 'implementacion',
      queEs: 'Ocho sitios donde se queda la carga. Cada uno guarda un bit.',
      porQue:
        'Un condensador y un transistor ocupan muy poco. Es lo más pequeño que se sabe hacer para guardar un bit.',
      sinElla: 'No habría dónde dejar la letra.',
      cita: drepper('§2.1.2, p. 6'),
    },
    {
      id: 'vaso-lleno',
      padre: 'vasos',
      nombre: 'Los dos que están llenos',
      ingles: 'charged cell',
      categoria: 'implementacion',
      queEs: 'El que vale 64 y el que vale 8. Tienen carga, y se leen como un 1.',
      porQue: 'Son los que hacen que sea una H.',
      sinElla: 'Con uno solo sería otra letra o ninguna.',
      cita: rowhammer('§2.1, p. 2'),
    },
    {
      id: 'vaso-vacio',
      padre: 'vasos',
      nombre: 'Los seis que están vacíos',
      ingles: 'discharged cell',
      categoria: 'implementacion',
      queEs: 'No tienen carga, y se leen como un 0.',
      porQue: 'Un vacío también dice algo: que lo que vale ese sitio no se suma.',
      cita: rowhammer('§2.1, p. 2'),
    },
    {
      id: 'nivel',
      padre: null,
      nombre: 'La raya de la mitad',
      ingles: 'VDD/2',
      categoria: 'implementacion',
      queEs: 'Los 0,75 voltios que separan un 1 de un 0.',
      porQue: 'La carga se va poco a poco. Hace falta un punto a partir del cual deje de contar como un 1.',
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      id: 'fuga',
      padre: null,
      nombre: 'Lo que se escapa',
      ingles: 'leakage',
      categoria: 'implementacion',
      queEs: 'Electrones que se van del vaso aunque nadie lo abra.',
      porQue: 'El transistor cerrado deja pasar alguno, y el aislante tampoco es perfecto.',
      cita: rowhammer('§2.4, p. 3'),
    },
    {
      id: 'cifras',
      padre: null,
      nombre: 'Lo que se lee en cada uno',
      ingles: 'bits',
      categoria: 'implementacion',
      queEs: 'Un 1 si el vaso pasa de la raya y un 0 si no llega.',
      porQue: 'De los vasos no sale una letra. Salen ocho respuestas de sí o no.',
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      id: 'pesos',
      padre: null,
      nombre: 'Lo que vale cada sitio',
      ingles: 'place value',
      categoria: 'implementacion',
      queEs: 'El doble que el de su derecha, de 1 a 128.',
      porQue:
        'Con esos ocho valores se puede formar cualquier número del 0 al 255, y cada uno de una sola manera.',
      cita: bits('pág. 16 y 20'),
    },
    {
      id: 'letra',
      padre: null,
      nombre: 'La suma, y su letra',
      ingles: 'ASCII',
      categoria: 'implementacion',
      queEs: 'Se suman los sitios que tienen un 1. El número que sale se busca en la tabla ASCII.',
      porQue: 'Una máquina solo guarda números. Que el 72 sea una H es un acuerdo entre personas.',
      sinElla: 'Habría un 72, y nadie sabría que hay que pintar una H.',
      cita: bits('pág. 62'),
    },
    {
      id: 'refresco',
      padre: null,
      nombre: 'El calendario del refresco',
      ingles: 'refresh',
      categoria: 'implementacion',
      termino: 'refresco',
      queEs: 'Cada 64 milésimas de segundo la fila se abre, y los vasos se vuelven a llenar.',
      porQue: 'Si no, los llenos acabarían por debajo de la raya.',
      sinElla: 'La memoria olvidaría lo que guarda.',
      cifras: [
        {
          nombre: 'De una orden a la siguiente',
          valor: '7,8 µs',
          categoria: 'implementacion',
          matiz: '8192 órdenes en 64 ms',
          cita: rowhammer('§2.4, p. 3'),
        },
      ],
      cita: rowhammer('§2.4, p. 3'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'vasos',
      hacia: 'cifras',
      explicacion: 'De cada vaso sale una cifra.',
    },
    {
      tipo: 'transforma',
      desde: 'vaso-vacio',
      hacia: 'cifras',
      explicacion: 'Sale un 0, y lo que vale su sitio no se suma.',
    },
    {
      tipo: 'controla',
      desde: 'nivel',
      hacia: 'cifras',
      explicacion: 'Decide cuál: por encima, un 1; por debajo, un 0.',
    },
    {
      tipo: 'alimenta',
      desde: 'pesos',
      hacia: 'letra',
      explicacion: 'Se suman los de los sitios que tienen un 1.',
    },
    {
      tipo: 'invalida',
      desde: 'fuga',
      hacia: 'vaso-lleno',
      explicacion: 'Lo va bajando hasta que deja de pasar de la raya.',
    },
    {
      tipo: 'alimenta',
      desde: 'refresco',
      hacia: 'vaso-lleno',
      explicacion: 'Lo vuelve a llenar antes de que eso ocurra.',
      cita: rowhammer('§2.4, p. 3'),
    },
    {
      tipo: 'transforma',
      desde: 'cifras',
      hacia: 'letra',
      explicacion: 'Ocho síes y noes se convierten en un número, y el número, en una letra.',
    },
  ],
  recorridos: [
    {
      id: 'sumar',
      titulo: 'De ocho vasos a una letra',
      pasos: [
        {
          pieza: 'cifras',
          texto:
            'Un vaso que pasa de la raya se lee como un 1, y uno que no llega, como un 0. De izquierda a derecha sale `0100 1000`.',
        },
        {
          pieza: 'pesos',
          texto:
            'Cada sitio vale el doble que el de su derecha. Solo cuentan los que tienen un 1, y aquí son el del 64 y el del 8.',
        },
        {
          pieza: 'letra',
          texto: '64 + 8 = 72. En ASCII, la tabla de casi todos los ordenadores, el 72 es la H.',
        },
      ],
    },
    {
      id: 'escribir-otra',
      titulo: 'Escribir otra letra',
      pasos: [
        {
          pieza: 'letra',
          texto: 'Se llena el del 32. Ahora la suma es 104, que es la «h» minúscula. Basta con un vaso.',
        },
        {
          pieza: 'letra',
          texto: 'Se vacía ese y se llena el del 1. Da 73, y en la tabla la «I» va justo detrás de la H.',
        },
        {
          pieza: 'letra',
          texto:
            'Con los ocho llenos da 255, lo más que cabe en un byte. ASCII solo llega hasta el 127, así que no es ninguna letra suya.',
        },
      ],
    },
    {
      id: 'nadie-rellena',
      titulo: 'Si nadie la rellena',
      pasos: [
        {
          pieza: 'fuga',
          texto:
            'El refresco se ha parado. Los dos vasos están llenos, y empiezan a perder. Se han elegido dos de los que menos aguantan.',
        },
        {
          pieza: 'nivel',
          texto:
            'A las 64 milésimas de segundo han bajado y siguen por encima de la raya. Si alguien leyera ahora, leería una H.',
        },
        {
          pieza: 'letra',
          texto:
            'A las 192, el del 8 ya no llega. Queda un 64, que es la arroba. El programa escribiría «@ola, mundo» sin que nada avisara.',
        },
        {
          pieza: 'letra',
          texto:
            'A las 256 tampoco llega el del 64, y la suma es 0. En C, un 0 dice que el texto se ha acabado. `puts` dejaría la línea en blanco.',
        },
      ],
    },
    {
      id: 'a-tiempo',
      titulo: 'El refresco, a tiempo',
      pasos: [
        {
          pieza: 'fuga',
          texto:
            'Han pasado casi 64 milésimas de segundo desde la última vez. Los dos llenos han bajado algo.',
        },
        {
          pieza: 'refresco',
          texto:
            'Le toca a esta fila. Se abre, se lee lo que hay, dos unos y seis ceros, y se vuelve a escribir. Los vasos quedan como nuevos.',
        },
        {
          pieza: 'fuga',
          texto:
            'Y otra vez a perder, hasta las 128. Mientras el ordenador esté encendido, la H se escribe de nuevo unas quince veces por segundo.',
        },
      ],
    },
    {
      id: 'al-reves',
      titulo: 'Cuando lleno es un 0',
      pasos: [
        {
          pieza: 'vasos',
          texto:
            'En algunas filas se apunta al revés: el lleno es un 0 y el vacío, un 1. La misma H son seis vasos llenos y dos vacíos.',
        },
        {
          pieza: 'letra',
          texto:
            'Ahí, lo que se pierde es un 0. Si se vacía el del 32, sale un 1 donde no lo había, y la H se convierte en una «h».',
        },
      ],
    },
  ],
};

export default lamina;
