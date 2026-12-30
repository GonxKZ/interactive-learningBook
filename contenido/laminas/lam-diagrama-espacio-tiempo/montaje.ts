/**
 * Las tres máquinas suben por la misma escalera, cada una por su alfombra y con su pasamanos. Un suceso está en el
 * peldaño de su marca de Lamport, que es el más bajo que deja por debajo todo lo que ocurrió antes que él: siguiendo los
 * hilos siempre se sube. Al lado de su nombre está su vector, con una columna por máquina.
 *
 * Si la historia cambia, cambian los números, y cada letrero se va al peldaño que le toca.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const MAQUINAS = ['norte', 'sur', 'este'] as const;
type Maquina = (typeof MAQUINAS)[number];

/** Una línea por suceso, en el orden en que pasan. `trae` es el envío del que llega. */
interface Linea {
  readonly en: Maquina;
  readonly id: string;
  /** Lo que pone en su letrero. */
  readonly nombre: string;
  readonly trae?: string;
}
interface Suceso extends Linea {
  readonly marca: number;
  readonly vector: readonly number[];
}

/**
 * Las dos reglas del capítulo, las de `relojes.py`: lo mayor entre lo que ya había en la máquina y lo que trae el
 * mensaje, y uno más. En la marca hay un solo número, y en el vector se hace columna a columna.
 */
function contar(historia: readonly Linea[]): readonly Suceso[] {
  const hechos: Suceso[] = [];
  for (const linea of historia) {
    const suyo = hechos.findLast(({ en }) => en === linea.en);
    const mensaje = hechos.find(({ id }) => id === linea.trae);
    const antes = [suyo, mensaje].filter((uno) => uno !== undefined);
    hechos.push({
      ...linea,
      marca: Math.max(0, ...antes.map(({ marca }) => marca)) + 1,
      vector: MAQUINAS.map(
        (cual, i) => Math.max(0, ...antes.map(({ vector }) => vector[i] ?? 0)) + (cual === linea.en ? 1 : 0),
      ),
    });
  }
  return hechos;
}

const PREGUNTA: Linea = { en: 'norte', id: 'norte/pregunta', nombre: 'pregunta' };
const COPIA: Linea = { en: 'norte', id: 'norte/envio', nombre: 'sale' };
const ERRATA: Linea = { en: 'norte', id: 'norte/errata', nombre: 'errata' };
const LLEGA_AL_SUR: Linea = { en: 'sur', id: 'sur/llegada', nombre: 'llega', trae: COPIA.id };
const CONTESTA: Linea = { en: 'sur', id: 'sur/respuesta', nombre: 'contesta' };
const RESPUESTA: Linea = { en: 'sur', id: 'sur/envio', nombre: 'sale' };
const FOTO: Linea = { en: 'este', id: 'este/foto', nombre: 'foto' };
const LLEGA_AL_ESTE: Linea = { en: 'este', id: 'este/llegada', nombre: 'llega', trae: RESPUESTA.id };
const GRACIAS: Linea = { en: 'este', id: 'este/gracias', nombre: 'gracias' };
/** Después de una llamada de teléfono, que el foro no ve. No es una de las piezas. */
const CIERRA: Linea = { en: 'sur', id: 'sur/cierre', nombre: 'cierra' };
/** Lo que hacen Bea y Caro si no les ha llegado nada. */
const POR_SU_CUENTA = 'escribe';

/** El foro del capítulo. Salen los números que imprime `ver.py tabla`. */
const FORO = contar([
  PREGUNTA,
  FOTO,
  COPIA,
  LLEGA_AL_SUR,
  ERRATA,
  CONTESTA,
  RESPUESTA,
  LLEGA_AL_ESTE,
  GRACIAS,
]);
const SIN_EL_MENSAJE = contar([
  PREGUNTA,
  FOTO,
  COPIA,
  ERRATA,
  { ...CONTESTA, nombre: POR_SU_CUENTA },
  RESPUESTA,
  LLEGA_AL_ESTE,
  GRACIAS,
]);
const CON_EL_SUR_PARADO = contar([
  PREGUNTA,
  FOTO,
  COPIA,
  LLEGA_AL_SUR,
  ERRATA,
  CONTESTA,
  { ...GRACIAS, nombre: POR_SU_CUENTA },
]);
const SIN_LA_RESPUESTA = contar([
  PREGUNTA,
  FOTO,
  COPIA,
  LLEGA_AL_SUR,
  ERRATA,
  CONTESTA,
  RESPUESTA,
  { ...GRACIAS, nombre: POR_SU_CUENTA },
]);
/** Las gracias serían el 8, y no hay tantos peldaños. */
const CORREGIDA = contar([PREGUNTA, FOTO, ERRATA, COPIA, LLEGA_AL_SUR, CONTESTA, RESPUESTA, LLEGA_AL_ESTE]);
const CON_LLAMADA = [...FORO, ...contar([...FORO, CIERRA]).slice(-1)];
/** Los que ya han pasado. */
const solo = (historia: readonly Suceso[], ...cuales: readonly Maquina[]): readonly Suceso[] =>
  historia.filter(({ en, id }) => cuales.includes(en) || id === FOTO.id);

export interface Estado {
  readonly sucesos: readonly Suceso[];
  /** Los sucesos encendidos, por el orden en que se pasa por ellos. */
  readonly vistos: readonly string[];
  /** Dónde está la bola que sigue el camino. */
  readonly aqui: string | null;
  /** Dos vectores que se comparan, columna a columna. */
  readonly compara?: readonly [string, string];
  /** De los que se comparan, la única columna que se mira. */
  readonly columna?: Maquina;
  /** El mensaje que acaba de salir. Los demás van por la mitad del camino. */
  readonly saliendo?: string;
  /** El que no ha llegado. */
  readonly perdido?: string;
  readonly parada?: Maquina;
  /** Caro llama a Bea por teléfono. */
  readonly llamada?: boolean;
  /** Todos en una fila: cuántos se han puesto ya, y quién va antes si hay empate. */
  readonly fila?: { readonly cuantos: number; readonly antes: readonly Maquina[] };
  /** Por detrás de qué peldaño se corta cada alfombra. */
  readonly corte?: Readonly<Record<Maquina, number>>;
}

export const REPOSO: Estado = { sucesos: FORO, vistos: [], aqui: null };

const CAMINO = [PREGUNTA, COPIA, LLEGA_AL_SUR, CONTESTA, RESPUESTA, LLEGA_AL_ESTE, GRACIAS].map(
  ({ id }) => id,
);
const hasta = ({ id }: Linea): Estado => ({
  ...REPOSO,
  aqui: id,
  vistos: CAMINO.slice(0, CAMINO.indexOf(id) + 1),
});
const comparar = (sucesos: readonly Suceso[], uno: Linea, otro: Linea): Estado => ({
  sucesos,
  aqui: null,
  vistos: [],
  compara: [uno.id, otro.id],
});
const enUnaFila = (cuantos: number, antes: readonly Maquina[] = ['este', 'norte', 'sur']): Estado => ({
  ...REPOSO,
  fila: { cuantos, antes },
});
const cortar = (norte: number, sur: number, este: number): Estado => ({
  ...REPOSO,
  corte: { norte, sur, este },
});

export const estadoDelPaso = pasosDe<Estado>({
  'de-la-pregunta-a-las-gracias': [
    hasta(PREGUNTA),
    { ...hasta(COPIA), saliendo: COPIA.id },
    hasta(LLEGA_AL_SUR),
    { ...hasta(RESPUESTA), saliendo: RESPUESTA.id },
    hasta(LLEGA_AL_ESTE),
    hasta(GRACIAS),
  ],
  'la-ha-leido': [
    comparar(FORO, PREGUNTA, CONTESTA),
    { ...comparar(FORO, PREGUNTA, CONTESTA), columna: 'norte' },
  ],
  'la-errata-se-queda-sola': [
    // Primero el norte solo. Después aparece lo demás, y se ve que el mensaje había salido de más abajo.
    { sucesos: solo(FORO, 'norte'), aqui: ERRATA.id, vistos: [ERRATA.id] },
    { ...REPOSO, aqui: ERRATA.id, vistos: [ERRATA.id, COPIA.id, LLEGA_AL_SUR.id] },
    comparar(FORO, ERRATA, CONTESTA),
  ],
  'corregir-antes-de-mandar': [
    { sucesos: solo(CORREGIDA, 'norte'), aqui: COPIA.id, vistos: [ERRATA.id, COPIA.id] },
    { sucesos: CORREGIDA, aqui: CONTESTA.id, vistos: [ERRATA.id, COPIA.id, LLEGA_AL_SUR.id, CONTESTA.id] },
    comparar(CORREGIDA, ERRATA, CONTESTA),
  ],
  'se-corta-la-red': [
    { sucesos: solo(SIN_EL_MENSAJE, 'norte'), aqui: COPIA.id, vistos: [COPIA.id], perdido: COPIA.id },
    {
      sucesos: solo(SIN_EL_MENSAJE, 'norte', 'sur'),
      aqui: CONTESTA.id,
      vistos: [CONTESTA.id],
      perdido: COPIA.id,
    },
    {
      sucesos: SIN_EL_MENSAJE,
      aqui: LLEGA_AL_ESTE.id,
      vistos: [CONTESTA.id, RESPUESTA.id, LLEGA_AL_ESTE.id],
      perdido: COPIA.id,
    },
    { ...comparar(SIN_EL_MENSAJE, PREGUNTA, GRACIAS), perdido: COPIA.id },
  ],
  'se-para-el-sur': [
    {
      sucesos: solo(CON_EL_SUR_PARADO, 'norte', 'sur'),
      aqui: CONTESTA.id,
      vistos: [CONTESTA.id],
      parada: 'sur',
    },
    { sucesos: CON_EL_SUR_PARADO, aqui: GRACIAS.id, vistos: [FOTO.id, GRACIAS.id], parada: 'sur' },
    { sucesos: SIN_LA_RESPUESTA, aqui: RESPUESTA.id, vistos: [RESPUESTA.id], perdido: RESPUESTA.id },
  ],
  'ponerlos-en-fila': [enUnaFila(2), enUnaFila(5), enUnaFila(9), enUnaFila(9, ['norte', 'sur', 'este'])],
  'una-llamada-de-telefono': [
    { ...REPOSO, aqui: GRACIAS.id, vistos: [GRACIAS.id], llamada: true },
    { sucesos: CON_LLAMADA, aqui: CIERRA.id, vistos: [GRACIAS.id, CIERRA.id], llamada: true },
    { ...comparar(CON_LLAMADA, GRACIAS, CIERRA), llamada: true },
  ],
  'cortar-el-dibujo': [cortar(3, 3, 3), cortar(2, 4, 1), cortar(1, 3, 1)],
}) satisfies EstadoDelPaso<Estado>;

/** El último peldaño es el de la marca mayor. */
const PELDANOS = Math.max(...FORO.map(({ marca }) => marca));
const FONDO = 2.45;
const ALTO = 1.1;
const CARRIL = 15.9;
const ANCHO = 14.1;
/** El pasamanos de cada máquina sube por la izquierda de su alfombra, y los mensajes salen por la derecha. */
const PASAMANOS = -ANCHO / 2 + 0.7;
const SALIDA = ANCHO / 2 - 0.35;
/** A qué altura sobre el peldaño va el pasamanos: tiene que pasar por encima del canto de los que sube. */
const POSTE = 0.95;
/** Lo que sobresale la escalera por la izquierda, donde van los números. */
const NUMEROS = 2.8;
const IZQUIERDA = -CARRIL - ANCHO / 2 - NUMEROS;
const DERECHA = CARRIL + ANCHO / 2 + 0.8;
const ALFOMBRA = 0.07;
/** El nombre va en un letrero echado hacia atrás, para que se lea de frente. */
const LETRERO = { ancho: 7.1, fondo: 2, echado: 24, x: -2.3 } as const;
/** Una columna del vector. Mide lo que cuenta, y con un cero no levanta nada. */
const COLUMNA = { ancho: 1.55, fondo: 1.8, desde: 2.2, paso: 1.68, porUno: 0.25, suelo: 0.1 } as const;
/** Lo que lleva un mensaje, que cabe en el hueco que queda entre dos alfombras. */
const CARTA = { ancho: 1.7, fondo: 1.9, cuerpo: 1.5 } as const;
/** Lo que se levantan dos letreros que se comparan. */
const EN_LA_MANO = 0.7;

const enX = (maquina: Maquina): number => (MAQUINAS.indexOf(maquina) - 1) * CARRIL;
const enZ = (peldano: number): number => ((PELDANOS + 1) / 2 - peldano) * FONDO;
const enY = (peldano: number): number => peldano * ALTO;

const peldanos = (): readonly Solido[] =>
  Array.from({ length: PELDANOS }, (_, i) => {
    const peldano = i + 1;
    const medio = (IZQUIERDA + DERECHA) / 2;
    return caja(
      `peldano-${String(peldano)}`,
      'escalera',
      [medio, 0, enZ(peldano)],
      [DERECHA - IZQUIERDA, enY(peldano), FONDO],
      'papel',
      { impresos: [letra(String(peldano), 1.9, [IZQUIERDA + NUMEROS / 2 - medio, 0])] },
    );
  });

/** Una alfombra que sube por la escalera, y al pie, el nombre de su máquina. */
function alfombra(maquina: Maquina, { parada, sucesos }: Estado): readonly Solido[] {
  const x = enX(maquina);
  const ultima = sucesos.findLast(({ en }) => en === maquina)?.marca ?? 0;
  return [
    ...Array.from({ length: PELDANOS }, (_, i) => {
      const peldano = i + 1;
      return [
        caja(
          `alfombra-${maquina}-${String(peldano)}`,
          maquina,
          [x, enY(peldano), enZ(peldano)],
          [ANCHO, ALFOMBRA, FONDO],
          'carton',
        ),
        caja(
          `caida-${maquina}-${String(peldano)}`,
          maquina,
          [x, enY(peldano - 1), enZ(peldano) + (FONDO + ALFOMBRA) / 2],
          [ANCHO, ALTO, ALFOMBRA],
          'carton',
        ),
      ];
    }).flat(),
    ...(parada === maquina
      ? [
          tarjeta(
            `parada-${maquina}`,
            maquina,
            [x, enY(ultima + 1) + 0.42, enZ(ultima + 1)],
            {
              renglones: ['parada'],
              cuerpo: 1.4,
              ancho: LETRERO.ancho,
              grosor: 0.2,
              letra: 'interfaz',
              material: 'laca',
            },
            { giro: [LETRERO.echado, 0, 0] },
          ),
        ]
      : []),
    tarjeta(
      `nombre-${maquina}`,
      maquina,
      [x, 0.45, enZ(1) + FONDO / 2 + 1.25],
      { renglones: [maquina], cuerpo: 1.7, ancho: ANCHO, fondo: 2.1, grosor: 0.2, letra: 'interfaz' },
      { giro: [LETRERO.echado, 0, 0] },
    ),
  ];
}

const SE_LEVANTA = { aparte: [0, 1, 0], turno: 0.6 } as const;
/** De qué pieza es un suceso. El único que no tiene la suya es de su máquina. */
const piezaDe = ({ id, en }: Suceso): string => (id === CIERRA.id ? en : id);

/** El letrero con el nombre a la izquierda y el vector a la derecha. */
function suceso(uno: Suceso, { sucesos, vistos, aqui, compara, columna, corte }: Estado): readonly Solido[] {
  const { id, en, nombre, marca, vector } = uno;
  const seCompara = compara?.includes(id) === true;
  const otro = sucesos.find((este) => seCompara && compara.includes(este.id) && este.id !== id);
  const haPasado = corte !== undefined && marca <= corte[en];
  const seEstaAqui = aqui === id;
  const [x, y, z] = [enX(en), enY(marca) + ALFOMBRA, enZ(marca)];
  const alto = seCompara ? EN_LA_MANO : 0;
  const pieza = piezaDe(uno);
  return [
    caja(
      `letrero-${id}`,
      pieza,
      [x + LETRERO.x, y + 0.42 + alto, z],
      [LETRERO.ancho, 0.2, LETRERO.fondo],
      'papel',
      {
        ...SE_LEVANTA,
        giro: [LETRERO.echado, 0, 0],
        luz: seEstaAqui ? 1 : seCompara || haPasado || vistos.includes(id) ? 0.35 : 0,
        impresos: [letra(nombre, 1.4, [0, 0], { letra: 'interfaz' })],
      },
    ),
    ...vector.map((cuantos, i) => {
      // Al comparar se enciende la columna en la que gana cada uno. Si solo hay que mirar una, las otras se quedan en
      // el peldaño y en blanco.
      const seMira = columna === undefined || !seCompara || columna === MAQUINAS[i];
      const gana = columna === undefined ? cuantos > (otro?.vector[i] ?? 0) : seMira;
      return caja(
        `vector-${id}/${String(i)}`,
        pieza,
        [x + COLUMNA.desde + i * COLUMNA.paso, y + (seMira ? alto : 0), z],
        [COLUMNA.ancho, seMira ? COLUMNA.suelo + cuantos * COLUMNA.porUno : 0.05, COLUMNA.fondo],
        !seMira ? 'carton' : cuantos === 0 ? 'papel' : 'aluminio',
        {
          ...SE_LEVANTA,
          luz: seCompara ? (gana ? 1 : 0) : seEstaAqui ? 1 : 0,
          impresos: seMira ? [letra(String(cuantos), 1.65)] : [],
        },
      );
    }),
    poste(`poste-${id}`, pieza, [x + PASAMANOS, y, z]),
  ];
}

const poste = (id: string, pieza: string, en: V3): Solido => ({
  id,
  pieza,
  forma: 'cilindro',
  en,
  mide: [0.28, POSTE - ALFOMBRA, 0.28],
  material: 'cobre',
  ...SE_LEVANTA,
});

/** Donde está un suceso en el pasamanos de su máquina. */
const enElPasamanos = ({ en, marca }: Suceso, x: number = PASAMANOS): V3 => [
  enX(en) + x,
  enY(marca) + POSTE,
  enZ(marca),
];
const entre = ([a, b, c]: V3, [x, y, z]: V3, cuanto: number): V3 => [
  a + (x - a) * cuanto,
  b + (y - b) * cuanto,
  c + (z - c) * cuanto,
];
const ARCO = 0.9;

/** Los hilos que unen cada suceso con el siguiente. Los que se han seguido son del suceso al que han llevado. */
function hilos(estado: Estado): readonly Solido[] {
  const { sucesos, vistos, aqui, saliendo, perdido, fila } = estado;
  if (fila !== undefined) return [];
  return sucesos.flatMap((uno, i) => {
    const suyo = sucesos.slice(0, i).findLast(({ en }) => en === uno.en);
    const mensaje = sucesos.find(({ id }) => id === uno.trae);
    const seguido = (de: Suceso): boolean => vistos.includes(de.id) && vistos.includes(uno.id);
    return [
      ...(suyo === undefined
        ? []
        : flecha(
            `hilo-${uno.id}`,
            seguido(suyo) && aqui !== null ? piezaDe(uno) : uno.en,
            enElPasamanos(suyo),
            enElPasamanos(uno),
            { arco: 0, radio: 0.14 },
            { ...SE_LEVANTA, luz: seguido(suyo) ? 1 : 0 },
          )),
      ...(mensaje === undefined
        ? []
        : porLaRed(mensaje, enElPasamanos(uno), {
            pieza: seguido(mensaje) && aqui !== null ? uno.id : mensaje.id,
            luz: seguido(mensaje) ? 1 : 0,
            carta: saliendo === mensaje.id ? 0.08 : 0.5,
          })),
      ...(uno.id === perdido ? seQuedaEnElCamino(uno) : []),
    ];
  });
}

interface Envio {
  readonly pieza: string;
  readonly luz: number;
  /** Por dónde va la carta, de 0 a 1. */
  readonly carta: number;
}

/** Un mensaje: sale por la derecha de su alfombra y llega al pasamanos de la otra, con su número encima. */
function porLaRed(de: Suceso, llega: V3, { pieza, luz, carta }: Envio): readonly Solido[] {
  const sale = enElPasamanos(de, SALIDA);
  const [x, y, z] = entre(sale, llega, carta);
  return [
    salida(de),
    ...flecha(`mensaje-${de.id}`, pieza, sale, llega, { arco: ARCO, radio: 0.17 }, { ...SE_LEVANTA, luz }),
    laCarta(de, [x, y + 4 * ARCO * carta * (1 - carta) + 0.2, z], LETRERO.echado),
  ];
}

const salida = (de: Suceso): Solido => {
  const [x, y, z] = enElPasamanos(de, SALIDA);
  return poste(`salida-${de.id}`, de.id, [x, y - POSTE + ALFOMBRA, z]);
};

/** El número con el que ha salido, que viaja con el mensaje. */
const laCarta = (de: Suceso, en: V3, echada: number): Solido =>
  caja(`carta-${de.id}`, de.id, en, [CARTA.ancho, 0.16, CARTA.fondo], 'laca', {
    ...SE_LEVANTA,
    giro: [echada, 0, 0],
    impresos: [letra(String(de.marca), CARTA.cuerpo)],
  });

/** El hilo no llega al otro lado, y la carta se cae entre las dos alfombras. */
function seQuedaEnElCamino(de: Suceso): readonly Solido[] {
  const sale = enElPasamanos(de, SALIDA);
  const medio = enX(de.en) + CARRIL / 2;
  return [
    salida(de),
    ...flecha(
      `mensaje-${de.id}`,
      de.id,
      sale,
      [medio, enY(de.marca) + POSTE + 0.5, enZ(de.marca) - FONDO / 2],
      { arco: 0.3, radio: 0.17 },
      { ...SE_LEVANTA, luz: 1 },
    ),
    laCarta(de, [medio, enY(de.marca) + 0.02, enZ(de.marca) + 0.15], 0),
  ];
}

/** La llamada va de las gracias a lo que Bea hace después, y es el único hilo que baja. */
const llamada = ({ sucesos, llamada: hay = false }: Estado): readonly Solido[] => {
  const gracias = sucesos.find(({ id }) => id === GRACIAS.id);
  if (!hay || gracias === undefined) return [];
  const cierre = contar([...FORO, CIERRA]).at(-1);
  if (cierre === undefined) return [];
  return flecha(
    'por-telefono',
    GRACIAS.id,
    enElPasamanos(gracias),
    enElPasamanos(cierre, SALIDA),
    { arco: 0.9, radio: 0.17, material: 'plastico' },
    { ...SE_LEVANTA, luz: 0 },
  );
};

/**
 * Los que ya están en la fila, unidos en el orden en que van. Entre dos máquinas, el hilo sale por el lado del letrero que
 * mira a la otra: por el pasamanos pasaría por encima de los nombres.
 */
function laFila({ sucesos, fila }: Estado): readonly Solido[] {
  if (fila === undefined) return [];
  const turno = ({ en }: Suceso): number => fila.antes.indexOf(en);
  const enOrden = sucesos.toSorted((a, b) => a.marca - b.marca || turno(a) - turno(b)).slice(0, fila.cuantos);
  return enOrden.flatMap((uno, i) => {
    const siguiente = enOrden[i + 1];
    if (siguiente === undefined) return [];
    const [de, a] = [enX(uno.en), enX(siguiente.en)];
    return flecha(
      `fila-${String(i + 1)}`,
      siguiente.id,
      enElPasamanos(uno, a > de ? SALIDA : PASAMANOS),
      enElPasamanos(siguiente, a < de ? SALIDA : PASAMANOS),
      { arco: 0, radio: 0.17 },
      { ...SE_LEVANTA, luz: 1 },
    );
  });
}

/** La raya que separa lo que ha pasado de lo que no. Cruza cada alfombra por un peldaño, y entre dos sube o baja. */
function elCorte({ corte }: Estado): readonly Solido[] {
  if (corte === undefined) return [];
  const alto = 0.16;
  const detras = (peldano: number): number => enZ(peldano) - FONDO / 2 + 0.2;
  const hilo = (id: string, en: V3, a: V3): Solido => ({
    id,
    pieza: 'escalera',
    forma: 'hilo',
    en,
    hasta: a,
    radio: 0.17,
    material: 'dato',
    luz: 1,
  });
  return MAQUINAS.flatMap((maquina, i) => {
    const peldano = corte[maquina];
    const siguiente = MAQUINAS[i + 1];
    const [y, z] = [enY(peldano) + ALFOMBRA + alto, detras(peldano)];
    const canto = enX(maquina) + CARRIL / 2;
    const [de, a] = siguiente === undefined ? [0, 0] : [peldano, corte[siguiente]].toSorted((p, q) => p - q);
    return [
      caja(
        `corte-${maquina}`,
        'escalera',
        [enX(maquina), y - alto, z],
        [CARRIL, 2 * alto, 2 * alto],
        'dato',
        { luz: 1 },
      ),
      ...Array.from({ length: (a ?? 0) - (de ?? 0) }, (_, k) => {
        const este = (de ?? 0) + k;
        const [bajo, subido] = [enY(este) + ALFOMBRA + alto, enY(este + 1) + ALFOMBRA + alto];
        return [
          hilo(`sube-${maquina}-${String(k)}`, [canto, bajo, detras(este)], [canto, subido, detras(este)]),
          hilo(
            `sigue-${maquina}-${String(k)}`,
            [canto, subido, detras(este)],
            [canto, subido, detras(este + 1)],
          ),
        ];
      }).flat(),
    ];
  });
}

/** La bola que sigue el camino, sobre el pasamanos. */
function bola({ sucesos, aqui }: Estado): readonly Solido[] {
  const donde = sucesos.find(({ id }) => id === aqui);
  if (donde === undefined) return [];
  const [x, y, z] = enElPasamanos(donde);
  return [
    {
      id: 'la-bola',
      forma: 'esfera',
      en: [x, y - 0.5, z],
      mide: [1.1, 1.1, 1.1],
      material: 'dato',
      luz: 1,
      ...SE_LEVANTA,
    },
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...peldanos(),
  ...MAQUINAS.flatMap((maquina) => alfombra(maquina, estado)),
  ...estado.sucesos.flatMap((uno) => suceso(uno, estado)),
  ...hilos(estado),
  ...llamada(estado),
  ...laFila(estado),
  ...elCorte(estado),
  ...bola(estado),
];

const MIRAR = { grados: -10, altura: 49 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
