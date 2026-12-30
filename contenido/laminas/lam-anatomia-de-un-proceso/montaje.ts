/**
 * El proceso `hola` abierto por la mitad, un instante antes de `fork`.
 *
 * Detrás, sobre un escalón, lo que un programa toca por su cuenta. Delante, sobre el oro, lo que apunta el núcleo. A la
 * izquierda está el proceso 6. A la derecha, el sitio de su hijo, el 7. En la columna de en medio, lo que usan los dos.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { estadoDelPaso, NOTAS, REPOSO, SALIDA, TERMINAL } from './casos.ts';
import type { Destino, Estado, Proceso } from './casos.ts';
import {
  bordeDeLaTabla,
  COLUMNA,
  DEL_CRISTAL,
  discoDe,
  dondeCae,
  elArchivo,
  elCristal,
  elProcesador,
  elSitioDeLaMemoria,
  elSuelo,
  enElArchivo,
  laTerminal,
  losAbiertos,
  losTableros,
  PLANOS,
  sitioDelAbierto,
  VENTANA,
} from './comun.ts';
import { fichaDe, huecosDe } from './ficha.ts';
import lamina from './lamina.ts';
import { arribaDeLaTorre, cimaDeLaPila, memoriaDe } from './memoria.ts';
import {
  DE_LA_MEMORIA,
  enElBufer,
  enElRenglon,
  enLaTarjeta,
  enSuHueco,
  ENTRE_HILERAS,
  REGISTROS,
  suPieza,
  zDeLaFila,
  zDelRenglon,
} from './planos.ts';
import type { Dibujar, Plano, Quien } from './planos.ts';
import {
  codigo,
  conCodos,
  EN_LA_TARJETA,
  EN_SU_SITIO,
  ENCIMA,
  ESCALON,
  esconder,
  esfera,
  hilo,
  JUNTO,
  ORO,
  paraQueQuepa,
  siEsta,
} from './solidos.ts';
import type { Pieza } from './solidos.ts';

export { estadoDelPaso, REPOSO };

/* ---- Los hilos del procesador ---- */

/** Quién tiene el procesador, si lo tiene alguno de los dos. */
function quienCorre({ padre, hijo }: Estado): { readonly quien: Quien; readonly de: Proceso } | null {
  if (padre.registros === 'procesador') return { quien: '6', de: padre };
  return hijo.tiene.registros && hijo.registros === 'procesador' ? { quien: '7', de: hijo } : null;
}

/** Los hilos van por detrás de la memoria, por encima de todo lo que hay en ella. */
const POR_DETRAS = -12.5;

/** De la siguiente instrucción a donde está escrita: un renglón de `main`, o la biblioteca. */
function haciaLaSiguiente({ quien, de }: { readonly quien: Quien; readonly de: Proceso }): readonly V3[] {
  const plano = PLANOS[quien];
  const [x, y] = [15.2, 5.1];
  const sale: readonly V3[] = [
    [x, 2.3, POR_DETRAS],
    [x, y, POR_DETRAS],
  ];
  if (de.enLaBiblioteca) {
    const [suya] = plano.biblioteca;
    return [...sale, [suya, y, POR_DETRAS], [suya, ESCALON + plano.altoDeLaBiblioteca + 0.15, -11.7]];
  }
  if (de.renglon === null) return [];
  const [marca, alto, z] = enElRenglon(plano, de.renglon);
  const suya = plano.pasillo;
  return [...sale, [suya, y, POR_DETRAS], [suya, alto + 0.3, z], [marca + 0.2, alto + 0.3, z]];
}

/** De la cima de la pila a la última hoja que se ha puesto. */
function haciaLaCima({ quien, de }: { readonly quien: Quien; readonly de: Proceso }): readonly V3[] {
  const plano = PLANOS[quien];
  const [x, y, z] = cimaDeLaPila(plano, de);
  const [suya, alto] = [-8.95, 2.7];
  if (quien === '6')
    return [
      [COLUMNA[0] - 4, alto, suya],
      [x + plano.pila[1] / 2 - 0.3, y + 0.3, z],
    ];
  const fuera = COLUMNA[0] + 5.1;
  return [
    [COLUMNA[0] + 4, alto, suya],
    [fuera, alto, suya],
    [fuera, 5.8, POR_DETRAS + 0.4],
    [x, 5.8, POR_DETRAS + 0.4],
    // Su hoja es estrecha y el nombre la ocupa entera, así que baja por el canto de atrás.
    [x, y + 0.3, z - 1.25],
  ];
}

function hilosDelProcesador(estado: Estado): readonly Solido[] {
  const corre = quienCorre(estado);
  const mapa = estado.mapa === 'nadie' ? null : PLANOS[estado.mapa === 'padre' ? '6' : '7'];
  const enSuMapa = mapa === null ? null : enLaTarjeta(mapa, 'tablas', 0, -2.5);
  return [
    ...conCodos('hilo-rip', null, corre === null ? [] : haciaLaSiguiente(corre), 4),
    ...conCodos('hilo-rsp', null, corre === null ? [] : haciaLaCima(corre), 4),
    ...conCodos(
      'hilo-del-mapa',
      mapa === null ? null : suPieza(mapa.quien, 'ficha/tablas'),
      enSuMapa === null
        ? []
        : [
            [14.2, 1.1, -4.2],
            [14.2, 1.1, -2.95],
            [enSuMapa[0], 1.1, -2.95],
            [enSuMapa[0], enSuMapa[1] + 0.1, enSuMapa[2]],
          ],
      3,
    ),
  ];
}

/* ---- Los hilos de las tablas ---- */

/** La pantalla está inclinada: cuanto más atrás, más alta. */
const enLaPantalla = (z: number): number => ORO + 0.2 + (2.1 - z) * 0.7;

/** Adónde lleva una fila, por el lado de la columna que le toca a ese proceso. */
function adondeLleva(
  { abierto, otro }: Estado,
  quien: Quien,
  { filas, loAbreEl }: Proceso,
  fila: 0 | 1 | 2 | 3,
) {
  const que = filas[fila];
  const x = COLUMNA[0] + (quien === '6' ? -4.1 : 4.1);
  if (que === TERMINAL) {
    const z = -1.1 + fila * 0.8;
    return [x, enLaPantalla(z), z] as const;
  }
  const enElOtro = otro?.nombre === que && (que === NOTAS || loAbreEl);
  if (!enElOtro && (que !== SALIDA || abierto === null)) return null;
  const { z } = sitioDelAbierto(enElOtro ? 'otro' : 'suyo', otro !== null);
  return [x, ORO + 0.35, z + (fila - 1) * 0.35] as const;
}

/** Lo que se levanta el hilo de cada fila. El 2 salta por encima del 1, que va más abajo. */
const SALTO = { '6': [0.4, 0.4, 1.7, 0.4], '7': [0.3, 0.3, 0.9, 0.3] } as const;
const hilosDeLaTabla = (estado: Estado, quien: Quien): readonly Solido[] => {
  const proceso = quien === '6' ? estado.padre : estado.hijo;
  const borde = bordeDeLaTabla(PLANOS[quien]);
  return ([0, 1, 2, 3] as const).map((fila) => {
    const hasta = adondeLleva(estado, quien, proceso, fila);
    const desde: V3 = [borde, EN_LA_TARJETA - 0.1, zDeLaFila(fila)];
    const pieza = suPieza(quien, fila < 3 ? `ficha/descriptores/${String(fila)}` : 'ficha/descriptores');
    return siEsta(
      proceso.tiene.hilos && hasta !== null,
      hilo(`hilo-${String(fila)}-${quien}`, pieza, desde, hasta ?? desde, { arco: SALTO[quien][fila] }),
      desde,
    );
  });
};

/** De la posición al renglón del archivo en el que va a caer lo próximo que se escriba. */
const hilosDeLaPosicion = ({ abierto, otro, archivo }: Estado): readonly Solido[] =>
  (['suyo', 'otro'] as const).flatMap((cual, i) => {
    const posicion = cual === 'suyo' ? abierto : otro?.nombre === SALIDA ? otro.posicion : null;
    const [x, y, z] = discoDe(cual, otro !== null);
    const pasillo = COLUMNA[0] - 4.95 + i * 0.35;
    const cae = posicion === null ? null : dondeCae(posicion);
    return conCodos(
      `hilo-de-la-posicion-${cual}`,
      'archivo-abierto/posicion',
      cae === null || archivo === null
        ? []
        : [[x - 1.1, y + 0.1, z + 0.3], [pasillo, y, z + 0.3], [pasillo, cae[1], cae[2]], cae],
      3,
      { radio: 0.08 },
    );
  });

/* ---- Lo que se pide ---- */

/** Por dónde llega una petición, desde la ventana de la frontera hasta lo que tiene que mirar. */
function caminoHacia(destino: Destino, plano: Plano): readonly V3[] {
  const [alto, abajo] = [ESCALON + 0.45, 1.35];
  const entra: readonly V3[] = [
    [VENTANA, alto, -5],
    [VENTANA, alto, DEL_CRISTAL],
    [VENTANA, abajo, DEL_CRISTAL + 0.6],
  ];
  if (destino === 'tablas') {
    const [x, , z] = enLaTarjeta(plano, 'tablas', 2.1);
    return [...entra, [VENTANA, abajo, z], [x, EN_LA_TARJETA + 0.2, z]];
  }
  if (destino === 'dueno' || destino === 'carpeta') {
    // Acaba en el canto de la tarjeta, para no caer encima de lo que se compara.
    const [x, , z] = enLaTarjeta(plano, destino, 0, -2.95);
    return [
      ...entra,
      [VENTANA, abajo, ENTRE_HILERAS],
      [x, abajo, ENTRE_HILERAS],
      [x, EN_LA_TARJETA + 0.2, z],
    ];
  }
  const z = zDeLaFila(Number(destino.slice(-1)));
  const [x, ancho] = plano.tabla;
  return [...entra, [VENTANA, abajo, z], [x - ancho / 2 - 0.05, EN_LA_TARJETA + 0.2, z]];
}

/** Lo que la biblioteca pide al núcleo, y por dónde va. */
function laPeticion({ peticion }: Estado): readonly Solido[] {
  const texto = peticion?.texto ?? '';
  const plano = PLANOS['6'];
  const [x] = plano.biblioteca;
  return [
    siEsta(
      peticion !== null,
      caja('peticion', 'memoria/biblioteca', [x, ESCALON, -5], [7.6, 0.35, 1.5], 'papel', {
        tono: 0.35,
        aparte: ENCIMA,
        turno: 0.3,
        impresos: [codigo(texto, paraQueQuepa(texto, 7.1, 1.2))],
      }),
    ),
    ...conCodos('hilo-de-la-peticion', null, peticion === null ? [] : caminoHacia(peticion.hacia, plano), 5, {
      radio: 0.12,
      luz: 0.6,
    }),
  ];
}

/** Contra qué se choca quien se sale de lo suyo: el cristal, o el tope de la pila. */
function elChoque({ choca, padre }: Estado): readonly Solido[] {
  const plano = PLANOS['6'];
  const [marca, alto, z] = enElRenglon(plano, padre.renglon ?? 0);
  const enElCristal: V3 = [plano.pasillo, alto - 0.4, DEL_CRISTAL - 0.2];
  const arriba = arribaDeLaTorre({ plano });
  const donde = choca === 'pila' ? arriba : enElCristal;
  return [
    ...conCodos(
      'hilo-del-choque',
      'frontera',
      choca === 'frontera' ? [[marca, alto + 0.3, z], [plano.pasillo, alto + 0.3, z], enElCristal] : [],
      2,
      { punta: false, radio: 0.12 },
    ),
    siEsta(
      choca !== null,
      esfera(
        'choque',
        choca === 'pila' ? 'memoria/pila' : 'frontera',
        [donde[0], donde[1] + (choca === 'pila' ? 0.3 : -0.4), donde[2]],
        [1.1, 1.1, 1.1],
        'dato',
        { luz: 0.9, aparte: JUNTO, turno: 0.4 },
      ),
      [plano.pasillo, ORO, DEL_CRISTAL + 0.5],
    ),
  ];
}

/* ---- La palabra ---- */

const LETRAS = [0, 1, 2, 3, 4] as const;
/** Adónde se ha ido la palabra cuando ya no está en ninguno de los sitios que se dibujan. */
function adondeSeHaIdo({ pantalla, archivo }: Estado, plano: Plano, letra: number): V3 {
  if (pantalla.includes('hola')) return [COLUMNA[0] - 3 + letra * 0.6, 2, 0];
  if ((archivo?.bytes ?? 0) > 100) return enElArchivo(1, letra);
  return enElBufer(plano, letra);
}

function laPalabra(estado: Estado, quien: Quien): readonly Solido[] {
  const { letras, palabra, tiene, estado: comoEsta } = quien === '6' ? estado.padre : estado.hijo;
  const plano = PLANOS[quien];
  const [, lado] = plano.letras;
  const fila: V3 = [plano.tabla[0], EN_LA_TARJETA + 2.2, zDeLaFila(1)];
  // Quien todavía no ha nacido no tiene la suya: saldrá de la de su padre.
  const porNacer = quien === '7' && !tiene.memoria && comoEsta !== 'Z';
  return LETRAS.map((i) => {
    const SITIOS = {
      texto: [plano.instrucciones[0] - 0.35 + (i - 2) * 0.7, ESCALON + 0.5, DE_LA_MEMORIA.z + zDelRenglon(0)],
      bufer: enElBufer(plano, i),
      fila: [fila[0] + (i - 2) * 1.2, fila[1], fila[2]],
      'primera-linea': enElArchivo(0, i),
      'segunda-linea': enElArchivo(1, i),
      tapada: enElArchivo(0, i),
      fuera: adondeSeHaIdo(estado, plano, i),
    } as const satisfies Readonly<Record<Proceso['palabra'], V3>>;
    const DE_QUE_PIEZA: Readonly<Record<Proceso['palabra'], Pieza>> = {
      texto: null,
      bufer: suPieza(quien, 'memoria/monton/bufer'),
      fila: 'ficha/descriptores/1',
      'primera-linea': 'archivo',
      'segunda-linea': 'archivo',
      tapada: null,
      fuera: null,
    };
    const pieza = DE_QUE_PIEZA[palabra];
    const mide = palabra === 'bufer' ? lado : 1.1;
    const texto = letras[i] ?? '';
    const uno = caja(`letra-${String(i)}-${quien}`, pieza, SITIOS[palabra], [mide, 0.55, mide], 'dato', {
      luz: 0.75,
      aparte: pieza === 'archivo' ? EN_SU_SITIO : ENCIMA,
      turno: 0.3,
      impresos: [codigo(texto, Math.min(1.1, mide * 0.85), [0, 0], 'claro')],
    });
    // Lo que ya está en el archivo se queda ahí, aunque quien lo escribió no exista.
    const esta = texto !== '' && pieza !== null && (tiene.memoria || pieza === 'archivo');
    return siEsta(esta, uno, porNacer ? enElBufer(PLANOS['6'], i) : uno.en);
  });
}

/* ---- El conjunto ---- */

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos.slice(0, paso + 1) ?? [];
  return new Map(pasos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.8 : 0.12]));
}
/**
 * Lo que no se enciende aunque se hable de su pieza: los huecos vacíos y lo que hay debajo de todo. El escalón del 6 sí,
 * porque de la memoria entera no hay otra cosa.
 */
const APAGADOS = /^(?:hueco|sitio-(?:7|de-)|tablero|escalon-7|letra-)/;
/**
 * Los hilos que cruzan media lámina se encienden con su registro, pero no son de su pieza. Si lo fueran, para ir a ver el
 * registro habría que alejarse hasta que cupiera el hilo entero.
 */
const DE_LEJOS: Readonly<Record<string, string>> = {
  'hilo-rip': 'registros/siguiente',
  'hilo-rsp': 'registros/cima',
};

export function montaje(estado: Estado): Montaje {
  const { padre, hijo } = estado;
  const delPadre: Dibujar = { plano: PLANOS['6'], de: padre, donde: ({ en }) => en };
  const los6 = [...memoriaDe(delPadre), ...fichaDe(delPadre)];
  const sitios = new Map([
    ...los6.map(({ id, en }) => [id, en] as const),
    // Los registros se copian de los que hay guardados en la ficha, y no del procesador.
    ...REGISTROS.map(({ nombre }, fila) => [`${nombre}-6`, enSuHueco(PLANOS['6'], fila)] as const),
  ]);
  const delHijo: Dibujar = {
    plano: PLANOS['7'],
    de: hijo,
    // Al nacer, cada cosa sale de la de su padre. Al acabar, se apaga donde está.
    donde: ({ id, en }) => (hijo.estado === 'Z' ? en : (sitios.get(id.replace(/7$/, '6')) ?? en)),
  };
  const luz = luces(estado);
  // De la ficha del hijo, cuando se queda libre, no hay otra cosa que encender que sus huecos.
  const esLibre = ({ id, pieza }: Solido): boolean =>
    pieza === 'hijo' && !hijo.tiene.numero && id.startsWith('hueco-');
  const conLuz = (uno: Solido): Solido => {
    const pieza = DE_LEJOS[uno.id.slice(0, 'hilo-rip'.length)] ?? uno.pieza;
    const apagada = APAGADOS.test(uno.id) && !esLibre(uno);
    const suya = pieza === undefined || apagada ? undefined : luz.get(pieza);
    return suya === undefined ? uno : { ...uno, luz: Math.max(suya, uno.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [9.7, 1, 0.8], distancia: 128, grados: -8, altura: 52 },
    solidos: esconder([
      ...elSuelo(),
      ...losTableros(estado),
      elSitioDeLaMemoria(estado),
      ...los6,
      ...huecosDe(delHijo),
      ...memoriaDe(delHijo),
      ...fichaDe(delHijo),
      ...elCristal(estado),
      ...elProcesador(),
      ...laTerminal(estado),
      ...losAbiertos(estado),
      ...elArchivo(estado),
      ...hilosDelProcesador(estado),
      ...hilosDeLaTabla(estado, '6'),
      ...hilosDeLaTabla(estado, '7'),
      ...hilosDeLaPosicion(estado),
      ...laPeticion(estado),
      ...elChoque(estado),
      ...laPalabra(estado, '6'),
      ...laPalabra(estado, '7'),
    ]).map(conLuz),
  };
}
