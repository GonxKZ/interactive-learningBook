/** Las escenas de la mesa. Los números de las explicaciones salen siempre de los finales. */
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Geometria } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { mezclar } from '../comun/celdas.ts';
import { L1D_ZEN4 } from '../comun/geometria.ts';
import { lineasTocadas } from '../comun/memoria.ts';
import { rango } from '../comun/numeros.ts';
import { cuantas } from '../comun/texto.ts';
import { planoDe } from './anatomia.ts';
import { estructura } from './estructura.ts';
import { CAMPO, LINEA, NEGRO, NODO, ROJO, clavesDe, mirar } from './modelo.ts';
import type { EstadoDelArbol, Operacion } from './modelo.ts';
import { dondeSeEncuentra } from './planes.ts';
import type { Configuracion, Escena, Estado } from './tipos.ts';

const ROJINEGRO: Configuracion = {
  estrategia: 'rojinegro',
  hijos: 4,
  recambios: 0,
  semilla: 1,
  principio: 16,
  inicial: [],
  programa: [],
  geometria: L1D_ZEN4,
};
const B: Configuracion = { ...ROJINEGRO, estrategia: 'b' };
const ORDENADO: Configuracion = { ...ROJINEGRO, estrategia: 'ordenado' };

const buscar = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'buscar', clave }));
const poner = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'poner', clave }));
const quitar = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'quitar', clave }));
const RECORRER: Operacion = { tipo: 'recorrer', clave: 0 };

/** Del 1 al `n`, en orden y barajadas. */
const enOrden = (n: number): readonly number[] => rango(1, n + 1);
const barajadas = (n: number): readonly number[] =>
  [...enOrden(n)].sort((una, otra) => mezclar(una) - mezclar(otra));

type Cuenta = 'lineas' | 'comparaciones' | 'saltos' | 'fallos';
/** Lo que suman las operaciones terminadas. */
const sumar = ({ estado }: Final<Estado>, cuenta: Cuenta): number =>
  estado.terminadas.reduce((suma, { cuentas }) => suma + cuentas[cuenta], 0);

/** Cuál de tres intervalos contiene un número: por debajo de `primero`, entre los dos o por encima. */
const enCual = (numero: number, primero: number, segundo: number): number =>
  numero < primero ? 0 : numero < segundo ? 1 : 2;
const compara = (una: number, otra: number): number => (una < otra ? 0 : una > otra ? 1 : 2);

const alEmpezar = (configuracion: Configuracion): EstadoDelArbol => estructura.montar(configuracion).datos;

/** Las claves que siguen guardadas y han cambiado de dirección. */
const mudadas = ({ estado }: Final<Estado>, configuracion: Configuracion): readonly number[] => {
  const antes = alEmpezar(configuracion);
  return clavesDe(estado.datos).filter(
    (clave) => dondeSeEncuentra(antes, clave) !== dondeSeEncuentra(estado.datos, clave),
  );
};

/** Los nodos del árbol rojinegro que son de un color. */
const deColor = ({ estado }: Final<Estado>, color: number): number =>
  [...planoDe(estado.datos).nodos.values()].filter((nodo) => nodo.de === 'rojinegro' && nodo.color === color)
    .length;

/** Los nodos que ha tocado la última operación y tienen lo que ha leído en dos líneas distintas. */
const aCaballo = ({ estado: { datos, medida } }: Final<Estado>): number =>
  [...planoDe(datos).nodos.keys()].filter(
    (nodo) =>
      lineasTocadas(
        medida.traza.filter(({ direccion }) => direccion >= nodo && direccion < nodo + NODO),
        LINEA,
      ).length > 1,
  ).length;

const MIL = barajadas(1000);

const veintePreguntas: Escena = {
  id: 'veinte-preguntas',
  titulo: 'Una clave entre mil',
  invitacion:
    'Las mismas mil claves en un árbol rojinegro y en un array ordenado. Busca la 735 en los dos y mira cuántas se quedan sin mirar.',
  configuracion: { ...ROJINEGRO, inicial: MIL, programa: buscar(735) },
  comparar: {
    rotulos: ['Árbol rojinegro', 'Array ordenado'],
    configuracion: { ...ORDENADO, inicial: MIL, programa: buscar(735) },
  },
  horizonte: 16,
  fotogramas: [0, 2, 5, 9],
  prediccion: {
    pregunta: '¿Con cuántas de las mil claves hay que comparar en el árbol para dar con una?',
    opciones: ['Con menos de veinte', 'Con unas cien', 'Con la mitad, más o menos'],
    segun: 'las-dos-historias',
    correcta: ([arbol]) => enCual(sumar(arbol, 'comparaciones'), 20, 200),
    explicacion: ([arbol, array]) =>
      `El árbol hace ${sumar(arbol, 'comparaciones')} comparaciones y el array, ${sumar(array, 'comparaciones')}. ` +
      'En el array cada una descarta la mitad de lo que queda, y con un millón de claves bastarían veinte para dejar una sola. ' +
      `Lo que cambia es lo que cuesta llegar a cada clave: el árbol toca ${sumar(arbol, 'lineas')} líneas y el array, ${sumar(array, 'lineas')}. Las últimas casillas que mira el array están juntas. En el árbol cada nodo está en su línea, y ${cuantas(aCaballo(arbol), 'está', 'están')} a caballo entre dos.`,
  },
};

const EN_FILA = [12, 19, 25, 31, 44, 58, 63];

const girar: Escena = {
  id: 'girar',
  titulo: 'Claves que llegan en orden',
  invitacion:
    'Pon siete claves de menor a mayor. Cada una va a parar a la derecha de la anterior, y el árbol se resiste a convertirse en una lista.',
  configuracion: { ...ROJINEGRO, programa: poner(...EN_FILA) },
  horizonte: 45,
  fotogramas: [0, 12, 20, 34],
  prediccion: {
    pregunta: '¿Cuántos pisos tiene el árbol cuando están las siete?',
    opciones: ['Tres', 'Cuatro', 'Siete: una detrás de otra'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => enCual(planoDe(estado.datos).pisos, 4, 5),
    explicacion: ([{ estado }]) =>
      `Tiene ${planoDe(estado.datos).pisos}. Sin girar serían ${EN_FILA.length}, y buscar la 63 obligaría a pasar por todas. ` +
      'Con siete claves cabrían en tres pisos, pero el rojinegro no busca el árbol más bajo posible: le basta con que ningún camino mida más del doble que otro, y así arregla menos cosas cada vez.',
  },
};

const NUEVE = [14, 22, 27, 35, 41, 48, 56, 60, 73];

const partirUnNodo: Escena = {
  id: 'partir-un-nodo',
  titulo: 'Un nodo lleno',
  invitacion:
    'La 79 tiene que ir a una hoja en la que no cabe, y el nodo de encima también está lleno. Sigue a la clave de en medio de cada uno.',
  configuracion: { ...B, inicial: NUEVE, programa: poner(79) },
  horizonte: 20,
  fotogramas: [0, 2, 4, 6],
  prediccion: {
    pregunta: '¿Dónde aparece el piso que le falta al árbol?',
    opciones: ['Debajo de la hoja llena', 'Encima de la raíz', 'No hace falta otro piso'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const antes = planoDe(alEmpezar({ ...B, inicial: NUEVE }));
      const ahora = planoDe(estado.datos);
      if (ahora.pisos === antes.pisos) return 2;
      const [raizDeAntes] = antes.nodos.keys();
      return raizDeAntes !== undefined && ahora.nodos.get(raizDeAntes)?.piso === 1 ? 1 : 0;
    },
    explicacion: ([{ estado }]) =>
      `La raíz de antes está ahora en el segundo de ${planoDe(estado.datos).pisos} pisos. ` +
      'Un nodo lleno no puede colgar otro debajo, porque entonces unas hojas quedarían más lejos que otras. Se parte y manda una clave hacia arriba, y si nadie tiene sitio para ella, le hacen una raíz.',
  },
};

const repintarEsPartir: Escena = {
  id: 'repintar-es-partir',
  titulo: 'El mismo árbol, dibujado de dos maneras',
  invitacion:
    'Las mismas nueve claves en un árbol rojinegro y en un B-tree de cuatro hijos. Pon la 79 en los dos y compara lo que hace cada uno cuando no le cabe.',
  configuracion: { ...ROJINEGRO, inicial: NUEVE, programa: poner(79) },
  comparar: {
    rotulos: ['Rojinegro', 'B-tree de cuatro hijos'],
    configuracion: { ...B, inicial: NUEVE, programa: poner(79) },
  },
  horizonte: 20,
  fotogramas: [0, 5, 6, 8],
  prediccion: {
    pregunta: '¿Qué le pasa en el rojinegro a la 60, la clave que el B-tree manda al nodo de encima?',
    opciones: ['Se pinta de rojo', 'Sube un piso con un giro', 'Nada, sigue como estaba'],
    segun: 'las-dos-historias',
    correcta: ([rojinegro]) => {
      const color = (datos: EstadoDelArbol): number | null => {
        const clave = dondeSeEncuentra(datos, 60);
        return clave === null ? null : mirar(datos.memoria, clave + CAMPO.color);
      };
      const piso = (datos: EstadoDelArbol): number | undefined =>
        planoDe(datos).nodos.get(dondeSeEncuentra(datos, 60) ?? 0)?.piso;
      const antes = alEmpezar({ ...ROJINEGRO, inicial: NUEVE });
      if (piso(antes) !== piso(rojinegro.estado.datos)) return 1;
      return color(antes) === NEGRO && color(rojinegro.estado.datos) === ROJO ? 0 : 2;
    },
    explicacion: ([rojinegro, b]) =>
      'Rojo quiere decir «voy en el mismo nodo que mi madre». Una negra con sus hijas rojas es un nodo del B-tree, y cuando la 60 se pinta de rojo se está mudando al de arriba. ' +
      'El orden no es el mismo: el rojinegro sube arreglando y pinta la 60 antes que la 35, y el B-tree se asegura primero de que arriba haya sitio y parte antes el nodo de la 35. ' +
      `Pero acaban en el mismo árbol. Cuéntalos: el rojinegro tiene ${cuantas(deColor(rojinegro, NEGRO), 'nodo negro', 'nodos negros')} y el B-tree, ${cuantas(planoDe(b.estado.datos).nodos.size, 'nodo', 'nodos')}. Pasa siempre que solo se pongan claves. Al quitar, el rojinegro pone en el hueco la siguiente y el B-tree, la anterior, y pueden acabar distintos.`,
  },
};

const VEINTE = barajadas(20);

const quitarLaRaiz: Escena = {
  id: 'quitar-la-raiz',
  titulo: 'Quitar la clave de arriba',
  invitacion:
    'Quita en los dos árboles la clave que está en la raíz y sigue a la que ocupa su sitio. Fíjate en si se mueve la clave o el nodo.',
  configuracion: { ...ROJINEGRO, inicial: VEINTE, programa: [] },
  comparar: {
    rotulos: ['Rojinegro', 'B-tree'],
    configuracion: { ...B, hijos: 8, inicial: VEINTE, programa: [] },
  },
  horizonte: 20,
  fotogramas: [0, 4, 6, 8],
};

/** Quita la clave que hay en la raíz de cada árbol, que no es la misma en los dos. */
function sinRaiz(escena: Escena): Escena {
  const { comparar } = escena;
  const otra = comparar?.configuracion;
  if (comparar === undefined || otra === undefined) return escena;
  const conPrograma = (configuracion: Configuracion): Configuracion => {
    const [arriba] = planoDe(alEmpezar(configuracion)).nodos.values();
    const clave = arriba?.de === 'b' ? arriba.claves[0] : arriba?.clave;
    return { ...configuracion, programa: clave === undefined ? [] : quitar(clave) };
  };
  const mia = conPrograma(escena.configuracion);
  const suya = conPrograma(otra);
  return {
    ...escena,
    configuracion: mia,
    comparar: { ...comparar, configuracion: suya },
    prediccion: {
      pregunta: '¿En qué árbol hay claves que cambian de dirección al quitar la de la raíz?',
      opciones: ['En los dos', 'Solo en el rojinegro', 'Solo en el B-tree', 'En ninguno'],
      segun: 'las-dos-historias',
      correcta: ([rojinegro, b]) => {
        const enElRojinegro = mudadas(rojinegro, mia).length > 0;
        const enElB = mudadas(b, suya).length > 0;
        if (enElRojinegro) return enElB ? 0 : 1;
        return enElB ? 2 : 3;
      },
      explicacion: ([rojinegro, b]) =>
        `En el rojinegro ${cambian(mudadas(rojinegro, mia).length)} y en el B-tree, ${mudadas(b, suya).length}. ` +
        'El rojinegro mueve punteros: el nodo que ocupa el hueco es el mismo, colgado de otro sitio. En el B-tree las claves viven dentro de los nodos y son ellas las que se copian. ' +
        'Por eso `std::set` puede prometer que al borrar un elemento los punteros a los demás siguen valiendo, y un B-tree no.',
    },
  };
}
const cambian = (numero: number): string => (numero === 0 ? 'no cambia ninguna' : `cambian ${numero}`);

const OCHO = [6, 11, 17, 24, 30, 38, 45, 52];
const EN_DOS_HOJAS: Configuracion = { ...B, hijos: 8, inicial: OCHO, programa: quitar(17) };

/** Las claves del nodo en el que está una. */
const lasQueEstanCon = (datos: EstadoDelArbol, clave: number): readonly number[] =>
  [...planoDe(datos).nodos.values()]
    .map((nodo) => (nodo.de === 'b' ? nodo.claves : [nodo.clave]))
    .find((claves) => claves.includes(clave)) ?? [];

const RAIZ_DE_DOS_HOJAS = lasQueEstanCon(alEmpezar(EN_DOS_HOJAS), 24);

/** Las claves que no estaban en la hoja de la 6 y acaban en ella en las dos historias. */
const lasQueEntran = (finales: readonly Final<Estado>[]): readonly number[] => {
  const antes = lasQueEstanCon(alEmpezar(EN_DOS_HOJAS), 6);
  return OCHO.filter(
    (clave) =>
      !antes.includes(clave) &&
      finales.every(({ estado }) => lasQueEstanCon(estado.datos, 6).includes(clave)),
  );
};

/** «la 24» o, si el lector ha hecho otras operaciones y no es una sola, cómo se llama en general. */
function siEsUna(claves: readonly number[], enGeneral: string): string {
  const [clave, ...otras] = claves;
  return clave === undefined || otras.length > 0 ? enGeneral : `la ${numeroEscrito(clave)}`;
}

const pedirPrestado: Escena = {
  id: 'pedir-prestado',
  titulo: 'Un nodo que se queda corto',
  invitacion:
    'En estos árboles ninguna hoja puede tener menos de tres claves. Quita la 17 en los dos y mira de dónde sale la que falta.',
  configuracion: EN_DOS_HOJAS,
  preparacion: [],
  comparar: {
    rotulos: ['A la hoja de al lado le sobra una', 'No le sobra ninguna'],
    configuracion: { ...EN_DOS_HOJAS, programa: quitar(52, 17) },
    preparacion: [{ tipo: 'terminar' }, { tipo: 'enfriar' }],
  },
  horizonte: 15,
  fotogramas: [0, 2, 3, 4],
  prediccion: {
    pregunta: '¿Qué clave entra en la hoja de la 17 en los dos árboles?',
    opciones: [
      'La 30, la primera de la hoja de al lado',
      'La 24, que las separa en la raíz',
      'Ninguna: cada árbol lo arregla con una distinta',
    ],
    segun: 'las-dos-historias',
    correcta: (finales) => {
      const entran = lasQueEntran(finales);
      if (entran.some((clave) => RAIZ_DE_DOS_HOJAS.includes(clave))) return 1;
      return entran.length > 0 ? 0 : 2;
    },
    explicacion: ([conUnaDeSobra, sinSobra]) =>
      `Baja ${siEsUna(lasQueEntran([conUnaDeSobra, sinSobra]), 'la que las separa en la raíz')}, la única que cabe entre las dos hojas sin desordenar nada. ` +
      `Cuando a la de al lado le sobra una, ${siEsUna(lasQueEstanCon(conUnaDeSobra.estado.datos, 30), 'la primera de esa hoja')} sube a la raíz y ocupa su sitio. ` +
      `Cuando no le sobra, las dos hojas se juntan con ella dentro y la raíz se queda sin nada que separar: el árbol acaba con ${cuantas(planoDe(sinSobra.estado.datos).pisos, 'piso', 'pisos')}.`,
  },
};

const QUINIENTAS = barajadas(500);
/** Cuatro búsquedas que en los cuatro árboles cuestan lo que la media de las quinientas. */
const CUATRO = buscar(117, 437, 149, 200);

const loMismoConMenosSaltos: Escena = {
  id: 'lo-mismo-con-menos-saltos',
  titulo: 'Varias claves en cada nodo',
  invitacion:
    'Busca las mismas cuatro claves entre quinientas. Los nodos del B-tree tienen hasta siete claves, y los del rojinegro, una.',
  configuracion: { ...ROJINEGRO, inicial: QUINIENTAS, programa: CUATRO },
  comparar: {
    rotulos: ['Rojinegro', 'B-tree de ocho hijos'],
    configuracion: { ...B, hijos: 8, inicial: QUINIENTAS, programa: CUATRO },
  },
  horizonte: 45,
  fotogramas: [0, 1, 3, 6],
  prediccion: {
    pregunta: '¿Qué ahorra el B-tree?',
    opciones: ['Comparaciones', 'Saltos de puntero', 'Las dos cosas', 'Ninguna de las dos'],
    segun: 'las-dos-historias',
    correcta: ([rojinegro, b]) => {
      const menosComparaciones = sumar(b, 'comparaciones') < sumar(rojinegro, 'comparaciones');
      const menosSaltos = sumar(b, 'saltos') < sumar(rojinegro, 'saltos');
      if (menosComparaciones) return menosSaltos ? 2 : 0;
      return menosSaltos ? 1 : 3;
    },
    explicacion: ([rojinegro, b]) =>
      `En las cuatro búsquedas el B-tree hace ${sumar(b, 'comparaciones')} comparaciones frente a ${sumar(rojinegro, 'comparaciones')}, y ${sumar(b, 'saltos')} saltos frente a ${sumar(rojinegro, 'saltos')}. ` +
      `Toca ${sumar(b, 'lineas')} líneas y el rojinegro, ${sumar(rojinegro, 'lineas')}. ` +
      'Dentro de un nodo mira las claves de una en una, y por eso compara más. Pero están juntas y no hay que esperar a nadie. Cada salto, en cambio, obliga a esperar a que llegue el nodo para saber cuál es el siguiente.',
  },
};

const arbolBFrenteABinario: Escena = {
  id: 'arbol-b-frente-a-binario',
  titulo: 'El tamaño del nodo',
  invitacion:
    'Las mismas búsquedas en dos B-tree. En uno el nodo mide una línea de caché y en el otro, ocho.',
  configuracion: { ...B, hijos: 4, inicial: QUINIENTAS, programa: CUATRO },
  comparar: {
    rotulos: ['Nodos de 64 bytes', 'Nodos de 512 bytes'],
    configuracion: { ...B, hijos: 32, inicial: QUINIENTAS, programa: CUATRO },
  },
  horizonte: 30,
  fotogramas: [0, 1, 2, 5],
  prediccion: {
    pregunta: '¿Con qué nodo tocan menos líneas las cuatro búsquedas?',
    opciones: ['Con el de 64 bytes', 'Con el de 512', 'Con los dos igual'],
    segun: 'las-dos-historias',
    correcta: ([pequeno, grande]) => compara(sumar(pequeno, 'lineas'), sumar(grande, 'lineas')),
    explicacion: ([pequeno, grande]) =>
      `Con nodos de 64 bytes tocan ${sumar(pequeno, 'lineas')} líneas y dan ${sumar(pequeno, 'saltos')} saltos; con los de 512, ${sumar(grande, 'lineas')} y ${sumar(grande, 'saltos')}. ` +
      'Un nodo grande baja el árbol, pero recorrerlo por dentro también cuesta líneas. En líneas no gana siempre el mismo: con mil claves revueltas, al de 512 le hace falta otro piso y toca más, y si las mismas mil entran en orden, toca menos. Lo que ahorra el nodo grande, entren como entren, son saltos.',
  },
};

/** Ocho líneas: caben unos diez nodos de los treinta y dos, y se nota pronto si están repartidos. */
const CACHE_PEQUENA: Geometria = { bytes: 512, vias: 4, bytesPorLinea: 64 };
const RECIEN_HECHO: Configuracion = {
  ...ROJINEGRO,
  inicial: enOrden(32),
  programa: [RECORRER],
  geometria: CACHE_PEQUENA,
};

const recienHechoYEnvejecido: Escena = {
  id: 'recien-hecho-y-envejecido',
  titulo: 'Un árbol recién hecho y uno con historia',
  invitacion:
    'Dos árboles con las mismas claves, que entraron de menor a mayor. En el segundo, después, se han ido quitando y volviendo a poner de una en una. Recórrelos en orden, con una caché de solo ocho líneas, y compara los fallos.',
  configuracion: RECIEN_HECHO,
  comparar: {
    rotulos: ['Recién hecho', 'Envejecido'],
    configuracion: { ...RECIEN_HECHO, recambios: 100 },
  },
  horizonte: 40,
  fotogramas: [0, 4, 12, 33],
  prediccion: {
    pregunta: '¿Cuál de los dos falla más en la caché al recorrerlo de menor a mayor?',
    opciones: ['El recién hecho', 'El envejecido', 'Los dos lo mismo'],
    segun: 'las-dos-historias',
    correcta: ([nuevo, viejo]) => {
      const cual = compara(sumar(nuevo, 'fallos'), sumar(viejo, 'fallos'));
      return cual === 0 ? 1 : cual === 1 ? 0 : 2;
    },
    explicacion: ([nuevo, viejo]) =>
      `El recién hecho falla ${numeroEscrito(sumar(nuevo, 'fallos'))} veces y el envejecido, ${numeroEscrito(sumar(viejo, 'fallos'))}. ` +
      `Los saltos son los mismos, ${sumar(nuevo, 'saltos')}, y las líneas también, ${sumar(nuevo, 'lineas')}: solo cambia el orden en que hacen falta. ` +
      'Como las claves entraron en orden, el asignador dio a cada una el sitio que seguía al de la anterior, y las que se leen seguidas son vecinas. Al quitarlas y ponerlas, cada una fue al hueco que acababa de dejar otra, y cuando toca volver a una línea la caché ya la ha soltado. ' +
      'La caché es tan pequeña para que se note con treinta y dos claves. En una L1 de 32 KiB caben los dos árboles y fallan lo mismo; con mil claves ya no caben, y el envejecido falla un 30 % más. Tampoco basta con ser nuevo: si las claves llegan revueltas, un árbol recién hecho falla más o menos lo mismo que el envejecido.',
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Elige la estructura y el tamaño del nodo, y pide las operaciones que quieras y en el orden que quieras.',
  configuracion: {
    ...ROJINEGRO,
    inicial: barajadas(15),
    programa: [...poner(16, 17), ...quitar(8), ...buscar(8), RECORRER],
  },
  horizonte: 60,
  fotogramas: [0, 6, 12],
};

export const escenarios: readonly [Escena, ...Escena[]] = [
  veintePreguntas,
  girar,
  partirUnNodo,
  repintarEsPartir,
  sinRaiz(quitarLaRaiz),
  pedirPrestado,
  loMismoConMenosSaltos,
  arbolBFrenteABinario,
  recienHechoYEnvejecido,
  libre,
];
