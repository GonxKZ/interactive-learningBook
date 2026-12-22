/**
 * El camino de un aviso, de la bandera al manejador, en papel sobre silicio.
 *
 * Todo ocurre dentro del chip, así que los circuitos van apoyados en su cristal. Los periféricos y el NVIC son
 * tarjetas con una casilla por cada bit. El programa y los manejadores son hojas, y la que está sobre la mesa del
 * procesador es la que corre. La pila es una pila de hojas. Dónde cae cada bloque y cuánto mide es ilustración.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Fuente = 'letra' | 'boton';

/** El número de interrupción de cada una en el STM32F100, y la prioridad que les da `superbucle.c`. */
export const NUMERO: Readonly<Record<Fuente, number>> = { letra: 37, boton: 6 };
export const PRIORIDAD: Readonly<Record<Fuente, number>> = { letra: 1, boton: 2 };
const FUENTES: readonly Fuente[] = ['letra', 'boton'];

export interface EstadoDelCamino {
  /** Las banderas que están a 1 en los periféricos. */
  readonly banderas: readonly Fuente[];
  /** Las que tienen encendido su bit de pendiente en el NVIC. */
  readonly pendientes: readonly Fuente[];
  /** A 1, no entra nadie. */
  readonly primask: 0 | 1;
  /** Los manejadores empezados y sin terminar. El último es el que corre. */
  readonly activas: readonly Fuente[];
  /** Cuántos marcos de ocho palabras hay en la pila. */
  readonly marcos: number;
}

/**
 * Hasta dónde ha llegado un aviso o una entrada que se cuenta en varios pasos. Las reglas la dan hecha de una vez, y el
 * dibujo enseña solo lo que ya se ha contado: la bandera, el cable y el bit pendiente, sin pedir paso todavía; o el
 * marco, la casilla que se lee y el número que queda en LR, con el manejador sin empezar. En `parado`, la petición ha
 * llegado y lo que corría se detiene.
 */
export type Parte = 'parado' | 'bandera' | 'cable' | 'apuntada' | 'marco' | 'casilla' | 'lr';

export interface Momento extends EstadoDelCamino {
  readonly parte?: Parte;
}

export const EN_CALMA: EstadoDelCamino = {
  banderas: [],
  pendientes: [],
  primask: 0,
  activas: [],
  marcos: 0,
};

const con = (lista: readonly Fuente[], fuente: Fuente): readonly Fuente[] =>
  lista.includes(fuente) ? lista : [...lista, fuente];
const sin = (lista: readonly Fuente[], fuente: Fuente): readonly Fuente[] =>
  lista.filter((una) => una !== fuente);

/** Sube la bandera y queda pendiente. Si ya lo estaba, no cambia nada. */
export const avisar = (estado: EstadoDelCamino, fuente: Fuente): EstadoDelCamino => ({
  ...estado,
  banderas: con(estado.banderas, fuente),
  pendientes: con(estado.pendientes, fuente),
});

/** La pendiente más urgente que puede entrar ahora, o `null`. */
export function laQueToca({ pendientes, primask, activas }: EstadoDelCamino): Fuente | null {
  if (primask === 1) return null;
  const corre = activas.at(-1);
  const tope = corre === undefined ? Infinity : PRIORIDAD[corre];
  const candidatas = FUENTES.filter((una) => pendientes.includes(una) && PRIORIDAD[una] < tope);
  return candidatas.sort((a, b) => PRIORIDAD[a] - PRIORIDAD[b])[0] ?? null;
}

/** Apila lo que estaba corriendo y pone el manejador en la mesa. Si no puede entrar nadie, no hace nada. */
export function entrar(estado: EstadoDelCamino): EstadoDelCamino {
  const quien = laQueToca(estado);
  if (quien === null) return estado;
  return {
    ...estado,
    pendientes: sin(estado.pendientes, quien),
    activas: [...estado.activas, quien],
    marcos: estado.marcos + 1,
  };
}

/** El manejador que corre baja la bandera de su periférico. */
export function atender(estado: EstadoDelCamino): EstadoDelCamino {
  const corre = estado.activas.at(-1);
  return corre === undefined ? estado : { ...estado, banderas: sin(estado.banderas, corre) };
}

/**
 * Termina el manejador que corre. Si su bandera sigue subida, vuelve a quedar pendiente. Si hay alguien que pueda
 * entrar, entra sin tocar la pila. Si no, se saca el marco.
 */
export function salir(estado: EstadoDelCamino): EstadoDelCamino {
  const corre = estado.activas.at(-1);
  if (corre === undefined) return estado;
  const fuera: EstadoDelCamino = {
    ...estado,
    activas: estado.activas.slice(0, -1),
    pendientes: estado.banderas.includes(corre) ? con(estado.pendientes, corre) : estado.pendientes,
  };
  const siguiente = laQueToca(fuera);
  return siguiente === null
    ? { ...fuera, marcos: fuera.marcos - 1 }
    : { ...fuera, pendientes: sin(fuera.pendientes, siguiente), activas: [...fuera.activas, siguiente] };
}

type Paso = (estado: EstadoDelCamino) => Momento;
const igual: Paso = (estado) => estado;
const parar: Paso = (estado) => hasta(estado, 'parado');
const puerta = (primask: 0 | 1): Paso => {
  return (estado) => ({ ...estado, primask });
};
const llega = (fuente: Fuente, parte?: Parte): Paso => {
  return (estado) => hasta(avisar(estado, fuente), parte);
};
const hasta = (estado: EstadoDelCamino, parte?: Parte): Momento =>
  parte === undefined ? estado : { ...estado, parte };

/** La misma entrada, contada en tantos pasos como partes. */
const porPartes = (accion: Paso, partes: readonly Parte[]): readonly Paso[] =>
  partes.map((parte, i) => (estado) => hasta(i === 0 ? accion(estado) : estado, parte));

const contar = (pasos: readonly Paso[], desde = EN_CALMA): readonly Momento[] => {
  const momentos: Momento[] = [];
  let estado = desde;
  for (const paso of pasos) {
    const { parte, ...queda } = paso(estado);
    estado = queda;
    momentos.push(hasta(queda, parte));
  }
  return momentos;
};

/** Cómo está todo en cada paso de los recorridos de la lámina, con el mismo nombre y los mismos pasos. */
export const HISTORIAS: Readonly<Record<string, readonly Momento[]>> = {
  'una-sola': contar([
    ...porPartes(llega('letra'), ['bandera', 'cable', 'apuntada', 'apuntada']),
    igual,
    parar,
    ...porPartes(entrar, ['marco', 'casilla', 'lr']),
    atender,
    igual,
    salir,
    igual,
  ]),
  'otra-mas-urgente': contar(
    [igual, llega('letra'), igual, ...porPartes(entrar, ['marco', 'lr']), atender, salir, salir],
    atender(entrar(avisar(EN_CALMA, 'boton'))),
  ),
  'dos-seguidas': contar(
    [
      igual,
      llega('boton', 'bandera'),
      igual,
      igual,
      ...porPartes(salir, ['marco', 'casilla']),
      atender,
      salir,
    ],
    atender(entrar(avisar(EN_CALMA, 'letra'))),
  ),
  'puerta-cerrada': contar([puerta(1), llega('letra', 'bandera'), igual, igual, puerta(0), entrar]),
};

/** El montaje cuando nadie ha pedido nada. */
export const REPOSO: Momento = EN_CALMA;

/** Cómo está en el paso `paso`, contado desde 0, de un recorrido de la lámina. */
export function estadoDelPaso(recorrido: string, paso: number): Momento {
  const momento = HISTORIAS[recorrido]?.[paso];
  if (momento === undefined) throw new RangeError(`El camino no tiene el paso ${paso} de «${recorrido}»`);
  return momento;
}

/** Lo que enseña el dibujo en un momento, quitando lo que todavía no se ha contado. */
interface Visto {
  /** Las banderas cuya petición ha salido por el cable. */
  readonly salen: readonly Fuente[];
  readonly pendientes: readonly Fuente[];
  /** Los manejadores que están en la mesa. */
  readonly enLaMesa: readonly Fuente[];
  /** Si el de arriba está corriendo. A mitad de una entrada no corre nadie. */
  readonly corre: boolean;
  /** De quién es la casilla que se ha leído de la tabla. */
  readonly leida: Fuente | null;
  /** Cuántos manejadores hay empezados según el número que lleva LR. */
  readonly enLr: number;
  readonly pide: boolean;
}

export function loQueSeVe({ parte, ...estado }: Momento): Visto {
  const { banderas, pendientes, activas } = estado;
  const ultima = activas.at(-1);
  const sinLaUltima = pendientes.filter((una) => una !== banderas.at(-1));
  const entero: Visto = {
    salen: banderas,
    pendientes,
    enLaMesa: activas,
    corre: true,
    leida: ultima ?? null,
    enLr: activas.length,
    pide: laQueToca(estado) !== null,
  };
  if (parte === undefined) return entero;
  switch (parte) {
    case 'parado':
      return { ...entero, corre: false };
    case 'bandera':
      return { ...entero, salen: banderas.slice(0, -1), pendientes: sinLaUltima, pide: false };
    case 'cable':
      return { ...entero, pendientes: sinLaUltima, pide: false };
    case 'apuntada':
      return { ...entero, pide: false };
    case 'marco':
    case 'casilla':
    case 'lr':
      return {
        ...entero,
        // El bit se apaga cuando el manejador empieza.
        pendientes: ultima === undefined ? pendientes : con(pendientes, ultima),
        enLaMesa: activas.slice(0, -1),
        corre: false,
        leida: parte === 'marco' ? null : entero.leida,
        enLr: activas.length - (parte === 'lr' ? 0 : 1),
        pide: false,
      };
  }
}

/* ---- El chip. Todo está apoyado en el silicio ---- */

const SUELO = 0.6;
const CARTON = 0.3;
/** Dónde cae la primera hoja de la mesa del procesador. A su derecha queda sitio para LR. */
const MESA: V3 = [9, SUELO + 0.8, 1.3];
/** Cada hoja que se pone encima cae un poco más atrás, y así se lee el nombre de la de debajo, que va en su borde. */
const enLaMesa = (altura: number): V3 => [MESA[0], MESA[1] + altura * 0.25, MESA[2] - altura * 1.3];
const PILA: readonly [x: number, z: number] = [18, -7];
const CASILLA = 0.32;

const CRISTAL: Solido = {
  id: 'cristal',
  pieza: 'procesador',
  forma: 'caja',
  en: [0, 0, 0],
  mide: [44, SUELO, 26],
  material: 'silicio',
};

interface Tarjeta {
  readonly pieza: string;
  readonly rotulo: string;
  readonly en: readonly [x: number, z: number];
  readonly mide: readonly [ancho: number, fondo: number];
  readonly turno: number;
}

const TARJETAS: readonly Tarjeta[] = [
  { pieza: 'puerto-serie', rotulo: 'USART1', en: [-17, -4.5], mide: [7, 6], turno: 0 },
  { pieza: 'boton', rotulo: 'EXTI0', en: [-17, 4.5], mide: [7, 6], turno: 0 },
  { pieza: 'nvic', rotulo: 'NVIC', en: [-4, 0], mide: [13, 13], turno: 0.2 },
  { pieza: 'tabla', rotulo: 'Tabla de vectores', en: [0, -10.6], mide: [24, 2.6], turno: 0.8 },
  { pieza: 'pila', rotulo: 'Pila', en: PILA, mide: [6.4, 6.4], turno: 0.6 },
];

const tarjetas: readonly Solido[] = TARJETAS.map(
  ({ pieza, rotulo, en: [x, z], mide: [ancho, fondo], turno }) => ({
    id: `tarjeta-${pieza}`,
    pieza,
    forma: 'caja',
    en: [x, SUELO, z],
    mide: [ancho, CARTON, fondo],
    material: 'carton',
    aparte: [0, 3, 0],
    turno,
    impresos: [{ texto: rotulo, en: [0, fondo / 2 - 0.6], cuerpo: 0.7, letra: 'codigo' }],
  }),
);

/** Dónde está la tarjeta de cada fuente. */
const LUGAR: Readonly<Record<Fuente, readonly [x: number, z: number]>> = {
  letra: [-17, -4.5],
  boton: [-17, 4.5],
};

/** Dos filas de 32 casillas, como los dos primeros registros de cada clase. La interrupción 0 está a la derecha. */
const sitioDelBit = (numero: number): readonly [x: number, z: number] => [
  -4 + (15.5 - (numero % 32)) * 0.38,
  Math.floor(numero / 32) * 0.55,
];

function bits(id: string, pieza: string, z: number, encendidas: readonly Fuente[]): Solido {
  const luces = new Uint8Array(64);
  // Las copias van con x por dentro y luego z, y el bit 31 es el primero por la izquierda.
  for (const fuente of encendidas)
    luces[Math.floor(NUMERO[fuente] / 32) * 32 + 31 - (NUMERO[fuente] % 32)] = 255;
  return {
    id,
    pieza,
    forma: 'caja',
    en: [-4 - 15.5 * 0.38, SUELO + CARTON, z],
    mide: [CASILLA, 0.2, 0.45],
    material: 'papel',
    aparte: [0, 3, 0],
    turno: 0.2,
    copias: {
      cuantas: [32, 1, 2],
      paso: [0.38, 1, 0.55],
      luces,
      edicion: encendidas.reduce((suma, fuente) => suma + NUMERO[fuente], 0),
    },
  };
}

const PENDIENTES_Z = -4.6;

function delPeriferico(
  banderas: readonly Fuente[],
  salen: readonly Fuente[],
  fuente: Fuente,
): readonly Solido[] {
  const [x, z] = LUGAR[fuente];
  const [xBit, zBit] = sitioDelBit(NUMERO[fuente]);
  const levantada = banderas.includes(fuente);
  const pieza = fuente === 'letra' ? 'bandera' : 'boton';
  return [
    {
      id: `mastil-${fuente}`,
      pieza,
      forma: 'cilindro',
      en: [x - 2, SUELO + CARTON, z - 1],
      mide: [0.16, 3, 0.16],
      material: 'papel',
      aparte: [0, 3, 0],
      turno: 0,
    },
    {
      id: `bandera-${fuente}`,
      pieza,
      forma: 'caja',
      en: [x - 1.1, SUELO + CARTON + (levantada ? 2 : 0.2), z - 1],
      mide: [1.6, 0.9, 0.08],
      material: 'papel',
      luz: levantada ? 1 : 0,
      aparte: [0, 3, 0],
      turno: 0,
    },
    {
      id: `cable-${fuente}`,
      pieza,
      forma: 'hilo',
      en: [x + 3.5, SUELO + 0.5, z],
      hasta: [xBit, SUELO + CARTON + 0.3, PENDIENTES_Z + zBit],
      radio: 0.07,
      arco: 1.6,
      material: 'cobre',
      luz: salen.includes(fuente) ? 1 : 0,
      aparte: [0, 3, 0],
      turno: 0.1,
    },
    {
      id: `prioridad-${fuente}`,
      pieza: 'prioridades',
      forma: 'caja',
      en: [fuente === 'letra' ? -6 : -2, SUELO + CARTON, 2.4],
      // La más urgente es la más alta, y lleva escrito el número más bajo.
      mide: [3, 3.6 - PRIORIDAD[fuente] * 1.2, 1.2],
      material: 'papel',
      aparte: [0, 3, 0],
      turno: 0.2,
      impresos: [
        { texto: `${NUMERO[fuente]} · ${PRIORIDAD[fuente]}`, en: [0, 0], cuerpo: 0.6, letra: 'codigo' },
      ],
    },
  ];
}

const ARMADO: Solido = {
  id: 'armado',
  pieza: 'permiso-del-periferico',
  forma: 'caja',
  en: [-15.2, SUELO + CARTON, -5.5],
  mide: [0.7, 0.25, 0.7],
  material: 'papel',
  luz: 1,
  aparte: [0, 3, 0],
  turno: 0,
};

const TAPA: Solido = {
  id: 'pulsador',
  pieza: 'boton',
  forma: 'cilindro',
  en: [-15.4, SUELO + CARTON, 4],
  mide: [1.8, 0.8, 1.8],
  material: 'plastico',
  aparte: [0, 3, 0],
  turno: 0,
};

/** Las hojas, en su sitio cuando no corren y sobre la mesa cuando les toca. */
type Hoja = 'programa' | Fuente;
const GROSOR_DE_HOJA = 0.12;
const HOJAS: Readonly<Record<Hoja, { readonly pieza: string; readonly rotulo: string; readonly en: V3 }>> = {
  programa: { pieza: 'programa', rotulo: 'main', en: [9, SUELO, 9] },
  letra: { pieza: 'manejador', rotulo: 'USART1_IRQHandler', en: [1, SUELO, 9] },
  boton: { pieza: 'otro-manejador', rotulo: 'EXTI0_IRQHandler', en: [-7, SUELO, 9] },
};

/** De abajo arriba: el programa y los manejadores que se han ido poniendo encima. */
const enOrden = ({ enLaMesa }: Visto): readonly Hoja[] => ['programa', ...enLaMesa];
const alturaDe = (hoja: Hoja, visto: Visto): number => enOrden(visto).indexOf(hoja);
const TURNO_DE_LAS_HOJAS = 0.5;
/** Las de la mesa se separan entre ellas. La que espera en su sitio sube menos. */
const subeLaHoja = (altura: number): V3 => [0, altura === -1 ? 4 : 5.5 + altura * 1.5, 0];
const enSuSitio = (hoja: Hoja, visto: Visto): V3 => {
  const altura = alturaDe(hoja, visto);
  return altura === -1 ? HOJAS[hoja].en : enLaMesa(altura);
};

function hojas(visto: Visto): readonly Solido[] {
  return (['programa', 'letra', 'boton'] as const).map((hoja) => {
    const { pieza, rotulo } = HOJAS[hoja];
    return {
      id: `hoja-${hoja}`,
      pieza,
      forma: 'caja',
      en: enSuSitio(hoja, visto),
      mide: [7, GROSOR_DE_HOJA, 4.6],
      material: 'papel',
      luz: visto.corre && hoja === enOrden(visto).at(-1) ? 0.6 : 0,
      aparte: subeLaHoja(alturaDe(hoja, visto)),
      turno: TURNO_DE_LAS_HOJAS,
      impresos: [{ texto: rotulo, en: [0, 1.5], cuerpo: 0.62, letra: 'codigo' }],
    };
  });
}

const PALABRAS = ['xpsr', 'pc', 'lr', 'r12', 'r3', 'r2', 'r1', 'r0'] as const;
const ROTULOS: Readonly<Record<(typeof PALABRAS)[number], string>> = {
  xpsr: 'xPSR',
  pc: 'PC',
  lr: 'LR',
  r12: 'R12',
  r3: 'R3',
  r2: 'R2',
  r1: 'R1',
  r0: 'R0',
};
const HOJA_DE_PILA = 0.22;

/** Un marco encima de otro. En cada uno, xPSR abajo y R0 arriba, que es donde queda el puntero de pila. */
function marcos(cuantos: number): readonly Solido[] {
  return Array.from({ length: cuantos }, (_, marco) =>
    PALABRAS.map((palabra, i): Solido => {
      const orden = marco * PALABRAS.length + i;
      return {
        id: `marco-${marco}-${palabra}`,
        pieza: `marco-${palabra}`,
        forma: 'caja',
        en: [PILA[0], SUELO + CARTON + 0.1 + orden * HOJA_DE_PILA, PILA[1]],
        mide: [5, HOJA_DE_PILA * 0.8, 4],
        material: 'papel',
        // Los dos marcos se distinguen por el tono: el segundo es del manejador que se ha interrumpido.
        tono: marco === 0 ? 0 : -0.35,
        luz: palabra === 'pc' ? 0.5 : 0,
        // Al abrirla, el segundo marco se queda al lado del primero, y se leen las ocho palabras de los dos.
        aparte: [marco * 7, 3 + i * 0.75 - marco * PALABRAS.length * HOJA_DE_PILA, 0],
        turno: 0.6,
        impresos: [{ texto: ROTULOS[palabra], en: [-1.5, 1.6], cuerpo: 0.6, letra: 'codigo' }],
      };
    }),
  ).flat();
}

/** Las 16 del núcleo y las interrupciones 0 a 37. */
const CASILLAS = 54;
const PASO_DE_LA_TABLA = 0.42;
const xDeLaCasilla = (i: number): number => (i - (CASILLAS - 1) / 2) * PASO_DE_LA_TABLA;
const casillaDe = (fuente: Fuente): number => 16 + NUMERO[fuente];

/** Las casillas de la tabla que hay entre dos, sin contarlas a ellas. */
const casillasEntre = (una: number, otra: number): Solido => ({
  id: `vectores-${una + 1}`,
  pieza: 'tabla',
  forma: 'caja',
  en: [xDeLaCasilla(una + 1), SUELO + CARTON, -11.1],
  mide: [0.34, 0.22, 0.9],
  material: 'papel',
  copias: { cuantas: [otra - una - 1, 1, 1], paso: [PASO_DE_LA_TABLA, 1, 1] },
  aparte: [0, 3, 0],
  turno: 0.8,
});

/** La tabla, con las casillas de las dos fuentes aparte. La que se lee se enciende y se une con su manejador. */
function tabla(visto: Visto): readonly Solido[] {
  const [boton, letra] = [casillaDe('boton'), casillaDe('letra')];
  const casillas = FUENTES.map((fuente): Solido => {
    const leida = visto.leida === fuente;
    return {
      id: `casilla-${fuente}`,
      pieza: fuente === 'letra' ? 'casilla' : 'tabla',
      forma: 'caja',
      en: [xDeLaCasilla(casillaDe(fuente)), SUELO + CARTON, -11.1],
      mide: [0.34, 0.3, 0.9],
      material: 'papel',
      tono: 0.3,
      luz: leida ? 1 : 0,
      // Al abrir, sube con la hoja a la que lleva, y el hilo no se queda sin ninguno de sus dos extremos.
      aparte: leida ? subeLaHoja(alturaDe(fuente, visto)) : [0, 3, 0],
      turno: leida ? TURNO_DE_LAS_HOJAS : 0.8,
    };
  });
  return [casillasEntre(-1, boton), casillasEntre(boton, letra), ...casillas, ...hiloAlManejador(visto)];
}

function hiloAlManejador(visto: Visto): readonly Solido[] {
  const { leida } = visto;
  if (leida === null) return [];
  const [x, y, z] = enSuSitio(leida, visto);
  return [
    {
      id: 'de-la-tabla-al-manejador',
      pieza: leida === 'letra' ? 'casilla' : 'tabla',
      forma: 'hilo',
      en: [xDeLaCasilla(casillaDe(leida)), SUELO + CARTON + 0.3, -11.1],
      // Con el botón, a la izquierda de la hoja, para no pasar por encima de las prioridades.
      hasta: [x - (leida === 'boton' ? 2.9 : 0), y + GROSOR_DE_HOJA, z],
      radio: 0.05,
      arco: 3,
      material: 'papel',
      luz: 1,
      aparte: subeLaHoja(alturaDe(leida, visto)),
      turno: TURNO_DE_LAS_HOJAS,
    },
  ];
}

function procesador(primask: 0 | 1, { enLr, pide }: Visto): readonly Solido[] {
  return [
    {
      id: 'mesa',
      pieza: 'procesador',
      forma: 'caja',
      en: [MESA[0] + 1.7, SUELO, 0],
      mide: [12, 0.8, 7.2],
      material: 'electrodo',
      aparte: [0, 3, 0],
      // Sube después que las hojas que lleva encima.
      turno: 0.6,
    },
    {
      id: 'puerta',
      pieza: 'primask',
      forma: 'caja',
      // Cerrada se levanta entre el NVIC y la mesa. Abierta es un listón en el suelo.
      en: [3.6, SUELO, 0],
      mide: [0.4, primask === 1 ? 3 : 0.4, 7],
      material: 'papel',
      luz: primask,
      aparte: [0, 3, 0],
      turno: 0.3,
    },
    {
      id: 'peticion',
      pieza: 'nvic',
      forma: 'hilo',
      en: [2.5, SUELO + CARTON, 0],
      hasta: [MESA[0] - 4.3, MESA[1] - 0.3, 0],
      radio: 0.09,
      arco: 0.8,
      material: 'cobre',
      luz: pide ? 1 : 0,
      aparte: [0, 3, 0],
      turno: 0.3,
    },
    {
      id: 'etiqueta-de-lr',
      pieza: 'exc-return',
      forma: 'caja',
      // Al lado de las hojas. Mientras corre un manejador, lleva el número con el que se vuelve.
      en: [MESA[0] + 5.6, MESA[1], 1.6],
      mide: [3.5, 0.15, 1],
      material: 'papel',
      luz: enLr === 0 ? 0 : 1,
      aparte: [0, 5.5, 0],
      turno: 0.55,
      impresos: [
        {
          texto: enLr === 0 ? 'LR' : enLr === 1 ? '0xFFFFFFF9' : '0xFFFFFFF1',
          en: [0, 0],
          cuerpo: 0.5,
          letra: 'codigo',
        },
      ],
    },
  ];
}

export const montaje = (momento: Momento): Montaje => {
  const { banderas, primask, marcos: cuantos } = momento;
  const visto = loQueSeVe(momento);
  return {
    metros: 1e-4,
    pose: { mira: [0, 5, 4], distancia: 82, grados: -18, altura: 46 },
    solidos: [
      CRISTAL,
      ...tarjetas,
      ARMADO,
      TAPA,
      ...FUENTES.flatMap((fuente) => delPeriferico(banderas, visto.salen, fuente)),
      bits('pendientes', 'pendiente', PENDIENTES_Z, visto.pendientes),
      bits('permisos', 'permiso-del-nvic', -2.4, FUENTES),
      ...procesador(primask, visto),
      ...tabla(visto),
      ...hojas(visto),
      {
        id: 'bandeja',
        pieza: 'marco',
        forma: 'caja',
        en: [PILA[0], SUELO + CARTON, PILA[1]],
        mide: [5.4, 0.1, 4.4],
        material: 'carton',
        tono: 0.2,
        aparte: [0, 3, 0],
        turno: 0.6,
      },
      ...marcos(cuantos),
    ],
  };
};
