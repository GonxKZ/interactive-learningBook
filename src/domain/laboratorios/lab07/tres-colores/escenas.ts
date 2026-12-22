import type { Escenario, Final, Finales, Mesa } from '../../nucleo/motor.ts';
import { alcanzables, huecosDe, largo, objetoDe, zonaDeReserva } from './monton.ts';
import { motorDeTresColores as motor } from './motor.ts';
import { enCeldas, enumerar, enObjetos } from './textos.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Generaciones,
  ObjetoInicial,
  Quien,
  RaizInicial,
  Suceso,
} from './tipos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const PROGRAMA: Accion = { tipo: 'avanzar', quien: 'programa' };
const RECOLECTOR: Accion = { tipo: 'avanzar', quien: 'recolector' };

const nodo = (id: string, izq: string | null, der: string | null): ObjetoInicial => ({
  id,
  tamano: 3,
  campos: [izq, der],
});
/** Un objeto sin punteros. */
const datos = (id: string, tamano: number): ObjetoInicial => ({ id, tamano, campos: [] });
const local = (nombre: string, objeto: string | null): RaizInicial => ({ nombre, tipo: 'pila', objeto });
const global = (nombre: string, objeto: string | null): RaizInicial => ({
  nombre,
  tipo: 'estatica',
  objeto,
});

const nombres = (cosas: readonly { readonly id: string }[]): readonly string[] =>
  cosas.map(({ id }) => id).sort();
const trabajoDelRecolector = ({ estado }: Final<Estado>): number => estado.trabajo.recolector;
/** 0 si gana la primera, 1 si gana la segunda y 2 si empatan. */
const menor = (uno: number, otro: number): number => (uno === otro ? 2 : uno < otro ? 0 : 1);

const marcadoTricolor: Escena = {
  id: 'marcado-tricolor',
  titulo: 'Tres colores para no perderse',
  invitacion:
    'El recolector sale de las raíces y sigue los punteros uno a uno. Avanza y mira qué objetos se quedan blancos.',
  configuracion: {
    celdas: 32,
    algoritmo: 'marcar-y-barrer',
    modo: 'parado',
    barrera: 'ninguna',
    objetos: [
      nodo('a', 'b', 'c'),
      nodo('e', 'f', null),
      nodo('b', 'd', null),
      nodo('g', 'a', 'd'),
      nodo('c', 'b', null),
      nodo('f', 'e', null),
      nodo('d', 'a', null),
    ],
    raices: [local('x', 'a'), global('s', 'c'), { nombre: 'r', tipo: 'registro', objeto: null }],
    programa: [{ tipo: 'recolectar' }],
  },
  preparacion: [PROGRAMA],
  horizonte: 16,
  fotogramas: [0, 1, 3, 5, 12],
  prediccion: {
    pregunta: '¿Qué va a liberar el recolector?',
    opciones: [
      'Solo `g`, el único al que no apunta nadie',
      '`e`, `f` y `g`',
      'Nada: todos apuntan a alguien o alguien les apunta',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const liberados = nombres(estado.liberados).join();
      return liberados === 'g' ? 0 : liberados === '' ? 2 : 1;
    },
    explicacion: ([{ estado }]) =>
      `Desaparecen ${enumerar(nombres(estado.liberados))}. A \`e\` y a \`f\` les apunta alguien, sí: se apuntan el uno al otro. Para el recolector eso no cuenta, porque sale de las raíces y ningún camino lleva hasta ellos.`,
  },
};

/** `c` cuelga de `a`. El programa lo pasa a `b`, que el recolector ya ha terminado de mirar. */
const mudanza = (barrera: Configuracion['barrera'], turnos: readonly Quien[]): Configuracion => ({
  celdas: 16,
  algoritmo: 'marcar-y-barrer',
  modo: 'concurrente',
  barrera,
  objetos: [nodo('b', null, null), nodo('a', 'c', null), nodo('c', null, null)],
  raices: [local('x', 'b'), local('y', 'a')],
  programa: [
    { tipo: 'enlazar', objeto: 'b', campo: 0, hacia: 'c' },
    { tipo: 'enlazar', objeto: 'a', campo: 0, hacia: null },
    { tipo: 'usar', objeto: 'c' },
  ],
  turnos,
});

/** Empieza el ciclo, se mira `b`, el programa muda `c` y se mira `a`, que ya no lleva a ningún sitio. */
const EN_MAL_MOMENTO: readonly Quien[] = ['recolector', 'recolector', 'programa', 'programa', 'recolector'];

const enUso = (finales: Finales<Estado>): number =>
  finales.filter(({ estado }) => estado.liberados.some((liberado) => liberado.enUso)).length;

interface Ordenes {
  readonly todos: number;
  readonly malos: number;
}

/** De cuántas maneras se pueden ordenar los pasos de principio a fin, y en cuántas se libera algo en uso. */
export function ordenes(configuracion: Configuracion): Ordenes {
  const seguir = (estado: Estado): Ordenes => {
    const posibles = motor.alternativas?.(estado) ?? [];
    if (posibles.length === 0) {
      return { todos: 1, malos: estado.liberados.some((liberado) => liberado.enUso) ? 1 : 0 };
    }
    return posibles
      .map((accion) => seguir(motor.reducir(estado, accion).estado))
      .reduce((suma, { todos, malos }) => ({ todos: suma.todos + todos, malos: suma.malos + malos }));
  };
  return seguir(motor.iniciar(configuracion));
}

const marcadoSinBarrera: Escena = {
  id: 'marcado-concurrente-sin-barrera',
  titulo: 'Un puntero cambia de sitio mientras se marca',
  invitacion:
    'El programa pasa `c` de `a` a `b` y nunca deja de tenerlo a mano. Elige tú quién avanza en cada paso y mira de qué color está cada uno cuando se hace el cambio.',
  configuracion: mudanza('ninguna', EN_MAL_MOMENTO),
  horizonte: 40,
  fotogramas: [0, 2, 4, 6, 8],
  prediccion: {
    pregunta: '¿Puede el recolector liberar `c` mientras el programa todavía lo usa?',
    opciones: [
      'No: siempre hay algún puntero que lleva hasta `c`',
      'Sí, si el cambio ocurre en mal momento',
      'Sí, en cualquier orden',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const malos = enUso(finales);
      return malos === 0 ? 0 : malos < finales.length ? 1 : 2;
    },
    explicacion: (finales) => {
      const { todos, malos } = ordenes(mudanza('ninguna', []));
      return `Los pasos se pueden ordenar de ${todos} maneras, y ${enUso(finales) === 0 ? 'en ninguna' : `en ${malos}`} el recolector libera \`c\`. Siempre hay un puntero que lleva hasta él, pero el recolector mira cada objeto una sola vez: cuando mira \`b\` todavía no está, y cuando mira \`a\` ya no está.`;
    },
  },
};

const esconderUnObjeto: Escena = {
  id: 'esconder-un-objeto',
  titulo: 'Esconde un objeto',
  invitacion:
    'Ahora el programa eres tú. Entre paso y paso del recolector puedes cambiar los punteros que quieras: consigue que borre un objeto al que todavía puedes llegar.',
  configuracion: {
    celdas: 32,
    algoritmo: 'marcar-y-barrer',
    modo: 'concurrente',
    barrera: 'ninguna',
    objetos: [
      nodo('a', 'b', 'c'),
      nodo('b', null, null),
      nodo('c', 'd', null),
      nodo('d', 'e', null),
      nodo('e', null, null),
    ],
    raices: [local('x', 'a'), local('y', null)],
    programa: [{ tipo: 'recolectar' }],
  },
  preparacion: [PROGRAMA, RECOLECTOR],
  horizonte: 24,
  fotogramas: [0, 2, 4],
};

const barreraSatb: Escena = {
  id: 'barrera-satb',
  titulo: 'El programa avisa antes de borrar',
  invitacion:
    'Las dos historias hacen lo mismo y en el mismo orden. En una, el programa pinta de gris lo que había en cada puntero antes de pisarlo.',
  configuracion: mudanza('borrado', EN_MAL_MOMENTO),
  comparar: {
    rotulos: ['Con barrera de borrado', 'Sin barrera'],
    configuracion: mudanza('ninguna', EN_MAL_MOMENTO),
  },
  horizonte: 40,
  fotogramas: [0, 2, 4, 6, 8],
  prediccion: {
    pregunta: '¿Queda algún orden en el que, con la barrera puesta, se pierda un objeto en uso?',
    opciones: ['Sí, si el programa escribe justo cuando no mira nadie', 'No, en ningún orden'],
    segun: 'todas-las-historias',
    correcta: (finales) => (enUso(finales) > 0 ? 0 : 1),
    explicacion: (finales) => {
      const { todos, malos } = ordenes(mudanza('borrado', []));
      return `Con la barrera, los pasos se pueden ordenar de ${todos} maneras, y ${enUso(finales) === 0 ? 'en ninguna' : `en ${malos}`} se pierde un objeto en uso. Para esconder \`c\` hay que borrar el puntero por el que el recolector iba a llegar, y en ese momento la barrera lo pinta de gris.`;
    },
  },
};

/** El programa suelta `c`, que arrastra a `d`, antes de que el recolector llegue a él. */
const soltar = (barrera: Configuracion['barrera']): Configuracion => ({
  celdas: 16,
  algoritmo: 'marcar-y-barrer',
  modo: 'concurrente',
  barrera,
  objetos: [nodo('a', 'c', 'b'), nodo('b', null, null), nodo('c', 'd', null), nodo('d', null, null)],
  raices: [local('x', 'a')],
  programa: [
    { tipo: 'enlazar', objeto: 'a', campo: 0, hacia: null },
    { tipo: 'usar', objeto: 'b' },
  ],
  turnos: ['recolector', 'programa', 'recolector', 'recolector'],
});

const basura = ({ estado }: Final<Estado>): readonly string[] => {
  const vivos = alcanzables(estado);
  return nombres(estado.objetos.filter(({ id }) => !vivos.has(id)));
};

const insercionOBorrado: Escena = {
  id: 'insercion-o-borrado',
  titulo: 'Lo que muere mientras se marca',
  invitacion:
    'El programa suelta `c` cuando el recolector ya ha empezado y aún no ha llegado a él. Mira qué hace cada barrera con lo que acaba de convertirse en basura.',
  configuracion: soltar('borrado'),
  comparar: {
    rotulos: ['Barrera de borrado', 'Barrera de inserción'],
    configuracion: soltar('insercion'),
  },
  horizonte: 20,
  fotogramas: [0, 2, 4, 6],
  prediccion: {
    pregunta: '¿Con qué barrera queda más basura sin recoger al acabar el ciclo?',
    opciones: ['Con la de borrado', 'Con la de inserción', 'Con las dos queda la misma'],
    segun: 'las-dos-historias',
    correcta: ([borrado, insercion]) => menor(basura(insercion).length, basura(borrado).length),
    explicacion: ([borrado, insercion]) =>
      `Con la de borrado quedan ${enObjetos(basura(borrado).length)} de basura (${enumerar(basura(borrado))}) y con la de inserción, ${basura(insercion).length}. La de borrado conserva todo lo que era alcanzable al empezar, aunque muera después. No es un error: se irá en la recolección siguiente.`,
  },
};

/** Vivos y muertos alternados: al barrer queda sitio de sobra, repartido. */
const alternados = (algoritmo: Configuracion['algoritmo']): Configuracion => ({
  celdas: 64,
  algoritmo,
  modo: 'parado',
  barrera: 'ninguna',
  objetos: [
    { id: 'a', tamano: 6, campos: ['b'] },
    datos('m', 8),
    { id: 'b', tamano: 8, campos: ['c'] },
    datos('n', 6),
    { id: 'c', tamano: 6, campos: ['d'] },
    datos('o', 8),
    { id: 'd', tamano: 8, campos: ['e'] },
    datos('p', 7),
    { id: 'e', tamano: 5, campos: [null] },
  ],
  raices: [local('x', 'a'), local('y', null)],
  programa: [{ tipo: 'crear', raiz: 'y', tamano: 12, campos: 0, id: 'z' }],
});

const huecosAlFinal = (estado: Estado): readonly number[] =>
  huecosDe(estado, zonaDeReserva(estado, 1)).map(largo);
const sumar = (numeros: readonly number[]): number => numeros.reduce((suma, uno) => suma + uno, 0);

const barridoYHuecos: Escena = {
  id: 'barrido-y-huecos',
  titulo: 'Sobra memoria y no cabe',
  invitacion:
    'El programa quiere un objeto de 12 celdas y hay que recolectar para hacerle sitio. Sigue el barrido y mira cómo queda repartido lo que se libera.',
  configuracion: alternados('marcar-y-barrer'),
  comparar: {
    rotulos: ['Barrer', 'Barrer y juntar'],
    configuracion: alternados('marcar-y-compactar'),
  },
  horizonte: 40,
  fotogramas: [0, 1, 7, 12, 16],
  prediccion: {
    pregunta: '¿Cabrá el objeto de 12 celdas después de barrer?',
    opciones: [
      'Sí, porque quedan más de 12 celdas libres',
      'No, porque ningún hueco llega a 12',
      'No, porque no quedan 12 celdas libres',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      if (objetoDe(estado, 'z') !== undefined) return 0;
      return sumar(huecosAlFinal(estado)) >= 12 ? 1 : 2;
    },
    explicacion: ([{ estado }]) => {
      const huecos = huecosAlFinal(estado);
      return `Quedan ${enCeldas(sumar(huecos))} libres en ${huecos.length} huecos, y el más grande es de ${Math.max(...huecos)}. Un objeto necesita sus celdas seguidas, así que el programa se queda sin memoria con casi media memoria libre. Si el recolector junta lo vivo, cabe.`;
    },
  },
};

const copiaDeCheney: Escena = {
  id: 'copia-de-cheney',
  titulo: 'Copiar lo vivo y olvidar el resto',
  invitacion:
    'El recolector copia a la otra mitad lo que alcanza y deja en cada sitio viejo la dirección nueva. Sigue las dos marcas: entre ellas están las copias que faltan por escanear.',
  configuracion: {
    celdas: 48,
    algoritmo: 'copiar',
    modo: 'parado',
    barrera: 'ninguna',
    objetos: [
      nodo('d', null, null),
      nodo('g', 'd', null),
      nodo('b', 'd', 'e'),
      nodo('a', 'b', 'c'),
      nodo('h', 'g', null),
      nodo('e', 'a', null),
      nodo('c', 'e', null),
    ],
    raices: [local('x', 'a')],
    programa: [{ tipo: 'recolectar' }],
  },
  preparacion: [PROGRAMA],
  horizonte: 16,
  fotogramas: [0, 2, 3, 5, 8],
  prediccion: {
    pregunta: '¿En qué orden quedan las copias?',
    opciones: [
      'En el mismo orden en que estaban',
      'Primero `a`, después sus dos hijos y después los nietos',
      'Primero `a`, después `b` con todo lo que cuelga de él y al final `c`',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const orden = estado.objetos.map(({ id }) => id).join('');
      return orden === 'abcde' ? 1 : orden === 'abdec' ? 2 : 0;
    },
    explicacion: ([{ estado }]) =>
      `Quedan así: ${enumerar(estado.objetos.map(({ id }) => id))}. Las copias esperan su turno una detrás de otra, en el mismo sitio en que van a vivir, y eso es una cola. Por eso se copia por niveles, sin apuntar nada aparte.`,
  },
};

/** Doce objetos y solo dos vivos. */
const casiTodoBasura = (algoritmo: Configuracion['algoritmo']): Configuracion => ({
  celdas: 72,
  algoritmo,
  modo: 'parado',
  barrera: 'ninguna',
  objetos: [
    ...['c', 'd', 'e', 'f', 'g'].map((id) => nodo(id, null, null)),
    nodo('a', 'b', null),
    ...['h', 'i', 'j'].map((id) => nodo(id, 'a', null)),
    nodo('b', null, null),
    ...['k', 'l'].map((id) => nodo(id, null, null)),
  ],
  raices: [local('x', 'a')],
  programa: [{ tipo: 'recolectar' }],
});

const copiarOBarrer: Escena = {
  id: 'copiar-o-barrer',
  titulo: 'Cuando casi todo es basura',
  invitacion:
    'El mismo montón con dos recolectores. De doce objetos solo dos siguen vivos: compara cuántas celdas toca cada uno.',
  configuracion: casiTodoBasura('copiar'),
  comparar: { rotulos: ['Copiar', 'Marcar y barrer'], configuracion: casiTodoBasura('marcar-y-barrer') },
  preparacion: [PROGRAMA],
  horizonte: 24,
  fotogramas: [0, 2, 4, 5],
  prediccion: {
    pregunta: '¿Qué recolector trabaja menos?',
    opciones: ['El que copia', 'El que marca y barre', 'Los dos lo mismo'],
    segun: 'las-dos-historias',
    correcta: ([copiar, barrer]) => menor(trabajoDelRecolector(copiar), trabajoDelRecolector(barrer)),
    explicacion: ([copiar, barrer]) =>
      `Copiar toca ${enCeldas(trabajoDelRecolector(copiar))} y barrer, ${trabajoDelRecolector(barrer)}. Quien barre tiene que pasar por los ${barrer.estado.objetos.length + barrer.estado.liberados.length} objetos; quien copia solo toca los ${copiar.estado.objetos.length} vivos y abandona lo demás sin mirarlo. A cambio, la mitad del montón está siempre vacía.`,
  },
};

/** Una lista enlazada cuyos nodos están desordenados en la memoria. */
const listaDesordenada = (algoritmo: Configuracion['algoritmo']): Configuracion => ({
  celdas: 64,
  algoritmo,
  modo: 'parado',
  barrera: 'ninguna',
  objetos: [
    nodo('d', 'e', null),
    datos('m', 3),
    nodo('b', 'c', null),
    nodo('e', null, null),
    datos('n', 3),
    nodo('a', 'b', null),
    datos('o', 3),
    nodo('c', 'd', null),
  ],
  raices: [local('x', 'a')],
  programa: [{ tipo: 'recolectar' }],
});

/** Celdas que hay entre cada nodo y el siguiente al recorrer la lista de `a` a `e`. */
export function saltos({ objetos }: Estado): number {
  const direcciones = ['a', 'b', 'c', 'd', 'e'].flatMap((id) => objetoDe({ objetos }, id)?.dir ?? []);
  return direcciones
    .slice(1)
    .reduce((suma, dir, lugar) => suma + Math.abs(dir - (direcciones[lugar] ?? dir)), 0);
}

const elOrdenDeLasCopias: Escena = {
  id: 'el-orden-de-las-copias',
  titulo: 'Juntar sin ordenar, u ordenar al juntar',
  invitacion:
    'Los nodos de la lista `a`, `b`, `c`, `d`, `e` están desperdigados. Los dos recolectores los juntan; mira en qué orden los deja cada uno.',
  configuracion: listaDesordenada('copiar'),
  comparar: {
    rotulos: ['Copiar', 'Compactar'],
    configuracion: listaDesordenada('marcar-y-compactar'),
  },
  preparacion: [PROGRAMA],
  horizonte: 40,
  fotogramas: [0, 2, 5, 8],
  prediccion: {
    pregunta: '¿En cuál de los dos queda cada nodo al lado del siguiente?',
    opciones: ['Al copiar', 'Al compactar', 'En los dos'],
    segun: 'las-dos-historias',
    correcta: ([copiar, compactar]) => menor(saltos(copiar.estado), saltos(compactar.estado)),
    explicacion: ([copiar, compactar]) =>
      `Recorrer la lista después de copiar avanza ${enCeldas(saltos(copiar.estado))} en total; después de compactar hay que ir y venir ${saltos(compactar.estado)}. Copiar coloca los nodos en el orden en que los encuentra. Compactar los empuja hacia un lado y respeta el orden que tenían, bueno o malo.`,
  },
};

const GENERACIONES: Generaciones = {
  eden: 12,
  superviviente: 4,
  umbral: 2,
  tarjeta: 4,
  barreraDeTarjetas: true,
};

/** Doce celdas que viven siempre y un programa que no para de crear objetos que mueren enseguida. */
const temporales = (algoritmo: 'copiar' | 'generacional'): Configuracion => ({
  celdas: 48,
  algoritmo,
  modo: 'parado',
  barrera: 'ninguna',
  ...(algoritmo === 'generacional' ? { generaciones: GENERACIONES } : {}),
  objetos: [
    { ...nodo('a', 'b', 'c'), vieja: true },
    { ...nodo('b', 'd', null), vieja: true },
    { ...nodo('c', null, null), vieja: true },
    { ...nodo('d', null, null), vieja: true },
  ],
  raices: [global('s', 'a'), local('t', null)],
  programa: Array.from({ length: 16 }, () => ({ tipo: 'crear', raiz: 't', tamano: 3, campos: 1 }) as const),
});

const losJovenesMuerenPronto: Escena = {
  id: 'los-jovenes-mueren-pronto',
  titulo: 'Casi todo muere joven',
  invitacion:
    'El programa crea dieciséis objetos y suelta cada uno en cuanto crea el siguiente. Compara lo que copia cada recolector cada vez que se llena el sitio de los nuevos.',
  configuracion: temporales('generacional'),
  comparar: { rotulos: ['Por generaciones', 'Copiándolo todo'], configuracion: temporales('copiar') },
  horizonte: 80,
  fotogramas: [0, 4, 9, 14, 30],
  prediccion: {
    pregunta: '¿Qué recolector toca menos celdas en total?',
    opciones: ['El que trabaja por generaciones', 'El que lo copia todo', 'Los dos las mismas'],
    segun: 'las-dos-historias',
    correcta: ([joven, entero]) => menor(trabajoDelRecolector(joven), trabajoDelRecolector(entero)),
    explicacion: ([joven, entero]) =>
      `El de las generaciones recolecta ${joven.estado.recolector.ciclos} veces y toca ${enCeldas(trabajoDelRecolector(joven))}; el otro recolecta ${entero.estado.recolector.ciclos} y toca ${trabajoDelRecolector(entero)}. Los cuatro objetos que viven siempre están en la generación vieja y la recolección joven no los toca. Quien lo copia todo se los lleva de una mitad a otra cada vez.`,
  },
};

/** Un objeto viejo, `v`, es el único que sujeta a uno joven, `y`. */
const viejoAJoven = (barreraDeTarjetas: boolean): Configuracion => ({
  celdas: 36,
  algoritmo: 'generacional',
  modo: 'parado',
  barrera: 'ninguna',
  generaciones: { ...GENERACIONES, eden: 12, barreraDeTarjetas },
  objetos: [
    { ...nodo('v', null, null), vieja: true },
    { ...nodo('w', null, null), vieja: true },
  ],
  raices: [global('s', 'v'), global('u', 'w'), local('t', null)],
  programa: [
    { tipo: 'crear', raiz: 't', tamano: 2, campos: 1, id: 'y' },
    { tipo: 'enlazar', objeto: 'v', campo: 0, hacia: 'y' },
    { tipo: 'crear', raiz: 't', tamano: 2, campos: 1, id: 'z' },
    { tipo: 'recolectar' },
    { tipo: 'usar', objeto: 'y' },
    { tipo: 'recolectar' },
    { tipo: 'usar', objeto: 'y' },
  ],
});

const sobrevive = ({ estado }: Final<Estado>): boolean => objetoDe(estado, 'y') !== undefined;

const generacionesYCartas: Escena = {
  id: 'generaciones-y-cartas',
  titulo: 'Un objeto viejo sujeta a uno joven',
  invitacion:
    'A `y` solo lo sujeta `v`, que es viejo, y una recolección joven no recorre lo viejo. Mira cómo se entera el recolector de que `y` está en uso.',
  configuracion: viejoAJoven(true),
  comparar: { rotulos: ['Con tarjetas', 'Sin tarjetas'], configuracion: viejoAJoven(false) },
  horizonte: 40,
  fotogramas: [0, 2, 4, 8, 10],
  prediccion: {
    pregunta: '¿En qué historia sigue vivo `y` al final?',
    opciones: [
      'En las dos, porque `v` está vivo y lo sujeta',
      'Solo si la escritura ensució una tarjeta',
      'En ninguna',
    ],
    segun: 'las-dos-historias',
    correcta: ([con, sin]) => (sobrevive(con) ? (sobrevive(sin) ? 0 : 1) : 2),
    explicacion: ([con, sin]) =>
      `Con tarjetas, \`y\` ${sobrevive(con) ? 'sobrevive' : 'desaparece'}; sin ellas, ${sobrevive(sin) ? 'también sobrevive' : 'desaparece'}. El recolector no recorre los objetos viejos: mira solo las tarjetas sucias. Si nadie marcó la de \`v\`, el único puntero que llevaba a \`y\` no existe para él.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Cambia el recolector, la barrera, el montón y el programa, o escribe instrucciones sobre la marcha. Prueba a perder un objeto en uso.',
  configuracion: {
    celdas: 64,
    algoritmo: 'marcar-y-barrer',
    modo: 'concurrente',
    barrera: 'borrado',
    objetos: [
      nodo('a', 'b', 'c'),
      nodo('b', null, 'd'),
      nodo('c', 'e', null),
      nodo('f', 'g', null),
      nodo('d', null, null),
      nodo('e', null, null),
      nodo('g', 'f', null),
    ],
    raices: [local('x', 'a'), local('y', null), global('s', null)],
    programa: [
      { tipo: 'enlazar', objeto: 'b', campo: 0, hacia: 'e' },
      { tipo: 'enlazar', objeto: 'c', campo: 0, hacia: null },
      { tipo: 'usar', objeto: 'e' },
    ],
  },
  horizonte: 60,
  fotogramas: [0, 3],
};

export const escenas: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  marcadoTricolor,
  marcadoSinBarrera,
  esconderUnObjeto,
  barreraSatb,
  insercionOBorrado,
  barridoYHuecos,
  copiaDeCheney,
  copiarOBarrer,
  elOrdenDeLasCopias,
  losJovenesMuerenPronto,
  generacionesYCartas,
  libre,
];
