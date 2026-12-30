import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const hertz: Cita = { recurso: '04-paper-2005-hertz-gcvsmalloc-2005', lugar: '§1 y §5' };
const berger: Cita = { recurso: '04-paper-2002-berger-phd-2002', lugar: '§5.4' };
const wilson: Cita = {
  recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques',
  lugar: '§2.4',
};
const recolectorDePython: Cita = {
  recurso: '09-2026-cpython-garbage-collector',
  lugar: '«GC for the default build»',
};
const epsilon: Cita = { recurso: '09-2018-jep-318-epsilon-noop-gc', lugar: '«Summary»' };

const quienDecide: readonly Pieza[] = [
  {
    id: 'programa',
    padre: null,
    nombre: 'Quien escribe el programa',
    categoria: 'ilustracion',
    queEs: 'El régimen de C. Un objeto sobra cuando lo dice el programa.',
    porQue: 'Sabe cosas que nadie más sabe, como que todos los nodos de un árbol sobran a la vez.',
  },
  {
    id: 'malloc',
    padre: 'programa',
    nombre: '`malloc` y `free`',
    categoria: 'observacion',
    queEs: 'Cada nodo se pide y se suelta por separado. Ocupa 32 bytes, y la mitad no son del nodo.',
    porQue: 'Vale para objetos que mueren cada uno en su momento.',
    detalle: ['Lo dorado son los dos punteros del nodo, y lo gris, lo que añade el asignador.'],
  },
  {
    id: 'arena',
    padre: 'programa',
    nombre: 'La arena',
    categoria: 'observacion',
    queEs: 'Los nodos van seguidos, de 16 bytes cada uno, y se sueltan todos con una asignación.',
    porQue: 'Es la que menos procesador gasta, con el árbol y con las partículas.',
    cita: berger,
  },
  {
    id: 'dueno',
    padre: null,
    nombre: 'El dueño',
    categoria: 'ilustracion',
    queEs: 'Un objeto sobra cuando desaparece la variable, o el objeto, que lo tenía.',
    porQue: 'Se sabe al compilar, y nadie tiene que acordarse.',
  },
  {
    id: 'con-box',
    padre: 'dueno',
    nombre: '`Box`',
    categoria: 'observacion',
    queEs: 'Las mismas llamadas a `malloc` y a `free` que en C, puestas por el compilador.',
    porQue: 'Ocupa lo mismo que `malloc` y gasta algo más de procesador. No se puede olvidar un `free`.',
  },
  {
    id: 'contador',
    padre: null,
    nombre: 'Un contador',
    categoria: 'ilustracion',
    queEs: 'Un objeto sobra cuando nadie lo apunta, y para saberlo se lleva la cuenta en él.',
    porQue: 'Permite varios dueños sin saber cuál será el último.',
  },
  {
    id: 'con-rc',
    padre: 'contador',
    nombre: '`Rc`',
    categoria: 'observacion',
    queEs: 'Como `Box`, con dos contadores en cada nodo, que pasa a ocupar 48 bytes.',
    porQue: 'En el árbol no hay nada compartido y es solo un gasto. Si lo hay, evita copias.',
    detalle: ['Los contadores son los trozos de cobre.'],
  },
  {
    id: 'cpython',
    padre: 'contador',
    nombre: 'CPython',
    categoria: 'observacion',
    queEs: 'Cuenta en todos los objetos y de vez en cuando busca ciclos.',
    porQue: 'Es el que más tarda, y casi todo es del intérprete y no de liberar.',
    detalle: [
      'Un nodo son 48 bytes: los dos punteros, el contador, el tipo y dos palabras para buscar ciclos.',
    ],
    cita: recolectorDePython,
  },
  {
    id: 'recolector',
    padre: null,
    nombre: 'Un recolector',
    categoria: 'ilustracion',
    queEs: 'Un objeto sobra cuando no se puede llegar a él. Se averigua recorriendo los que quedan.',
    porQue: 'Los que mueren no cuestan nada, y los ciclos no molestan.',
  },
  {
    id: 'con-holgura',
    padre: 'recolector',
    nombre: 'Serial con 128 MiB',
    categoria: 'observacion',
    queEs: 'Pasa 45 veces, y ninguna tiene que recorrer el árbol grande entero.',
    porQue: 'Gasta varias veces menos procesador que `malloc` y más del triple de memoria.',
    cita: hertz,
  },
  {
    id: 'sin-holgura',
    padre: 'recolector',
    nombre: 'Serial con 32 MiB',
    categoria: 'observacion',
    queEs: 'El mismo recolector con 8 MiB libres por encima de los 24 vivos.',
    porQue: 'Pasa muchas más veces, varias por todo el montón, y el gasto se multiplica.',
    cita: hertz,
  },
  {
    id: 'con-epsilon',
    padre: 'recolector',
    nombre: 'Epsilon',
    categoria: 'observacion',
    queEs: 'Da memoria y no la recupera. Necesita 1540 MiB para este programa.',
    porQue: 'Gasta más que Serial, porque estrena todas las páginas que toca.',
    cita: epsilon,
  },
];

const deDondeSale: readonly Pieza[] = [
  {
    id: 'hueco',
    padre: null,
    nombre: 'De dónde sale el hueco',
    categoria: 'ilustracion',
    queEs: 'Cómo se elige el sitio de un objeto nuevo.',
    porQue: 'Se decide aparte de cómo se recupera, y explica buena parte de la tabla.',
  },
  {
    id: 'lista-de-huecos',
    padre: 'hueco',
    nombre: 'Una lista de huecos',
    categoria: 'implementacion',
    queEs: 'El asignador guarda los trozos sueltos por tamaños y da uno que valga.',
    porQue: 'Se puede soltar cualquier objeto en cualquier momento.',
    sinElla: 'No se podría aprovechar el sitio de un objeto suelto entre dos que siguen vivos.',
  },
  {
    id: 'siguiente-sitio',
    padre: 'hueco',
    nombre: 'El siguiente sitio',
    categoria: 'implementacion',
    queEs: 'Se avanza un puntero. Pedir es una suma y una comparación.',
    porQue: 'No hay nada que buscar, y los objetos quedan seguidos en el orden en que se crean.',
    sinElla: 'La arena y la generación joven tendrían que buscar un hueco para cada nodo.',
    cita: wilson,
  },
  {
    id: 'sistema',
    padre: 'hueco',
    nombre: 'El sistema operativo',
    categoria: 'implementacion',
    queEs: 'Da páginas de 4 KiB a cero, una por cada fallo de página.',
    porQue: 'De ahí sale toda la memoria, y estrenar una página cuesta más que volver a usarla.',
    sinElla: 'No habría de dónde sacar más memoria.',
  },
];

const usa = (desde: string, hacia: string, explicacion: string) =>
  ({ tipo: 'necesita', desde, hacia, explicacion }) as const;

const lamina: Lamina = {
  id: 'lam-cuatro-regimenes-medidos',
  titulo: 'Quién decide y de dónde sale el hueco',
  pregunta: '¿Qué versiones del árbol comparten algo, y qué paga cada una?',
  omite: [
    'Casi todos los nodos. Hay tres en lugar del millón que llega a estar vivo, y lo demás va a esa escala. En 128 MiB caben dieciséis de estos, y en 32, cuatro.',
    'Los segundos, que son de una máquina y están en las tablas.',
    'G1 y ZGC, que hacen parte del trabajo con el programa en marcha.',
  ],
  fuentes: [hertz, berger, wilson, recolectorDePython, epsilon],
  piezas: [...quienDecide, ...deDondeSale],
  relaciones: [
    usa('malloc', 'lista-de-huecos', 'Sesenta y siete millones de veces.'),
    usa('con-box', 'lista-de-huecos', 'La misma, la de glibc.'),
    usa('con-rc', 'lista-de-huecos', 'La misma, con trozos de 48 bytes.'),
    usa('cpython', 'lista-de-huecos', 'La suya, para objetos pequeños.'),
    usa('arena', 'siguiente-sitio', 'Para soltar, vuelve al principio.'),
    usa('con-holgura', 'siguiente-sitio', 'Es la generación joven. Al llenarse, muda a los vivos.'),
    usa('sin-holgura', 'siguiente-sitio', 'Igual, y se llena mucho antes.'),
    usa('con-epsilon', 'siguiente-sitio', 'No vuelve nunca atrás.'),
    usa('con-epsilon', 'sistema', 'Cerca de 400 000 páginas nuevas.'),
    usa('lista-de-huecos', 'sistema', 'glibc devuelve el final del montón y lo vuelve a pedir.'),
    {
      tipo: 'compite',
      desde: 'con-holgura',
      hacia: 'malloc',
      explicacion: 'Con el árbol gasta varias veces menos. Con las partículas, más que él.',
    },
    {
      tipo: 'compite',
      desde: 'con-epsilon',
      hacia: 'con-holgura',
      explicacion: 'Pierde aquí. Gana cuando casi todo lo que se crea se queda vivo.',
    },
  ],
  recorridos: [
    {
      id: 'del-mas-parecido-al-menos',
      titulo: 'Cambiar una cosa cada vez',
      pasos: [
        { pieza: 'malloc', texto: 'El punto de partida, con cada nodo por su cuenta.' },
        { pieza: 'con-box', texto: 'Cambia quién escribe los `free`. Lo demás es igual.' },
        { pieza: 'con-rc', texto: 'Cambia cómo se sabe que sobra, y el nodo crece 16 bytes.' },
        {
          pieza: 'arena',
          texto: 'Cambia de dónde sale el hueco, y ya no se puede soltar uno solo.',
        },
        {
          pieza: 'con-holgura',
          texto: 'El hueco sale como en la arena, y lo que sobra lo averigua otro.',
        },
        { pieza: 'sin-holgura', texto: 'Con menos sitio, el mismo trabajo se repite muchas más veces.' },
        { pieza: 'con-epsilon', texto: 'Sin recuperar nada, se paga en páginas nuevas.' },
      ],
    },
  ],
};

export default lamina;
