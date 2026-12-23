/**
 * La mesa de puertas: el lector coloca interruptores, los une con cables, prueba lo que ha hecho y lo mete
 * en una caja para usarlo como pieza de otra cosa.
 *
 * La física está en `#dominio/circuitos`. Aquí se decide qué puede hacer el lector y se cuenta lo que pasa.
 */
import {
  asentar,
  avanzar,
  bitDe,
  mismaLectura,
  mismasLecturas,
  sinTension,
  tensionDe,
  TENSIONES,
  type Bit,
  type Lecturas,
} from '../../circuitos/conduccion.ts';
import {
  defectosDeTablero,
  esInterruptor,
  RESISTENCIA,
  type Caja,
  type Casilla,
  type Tablero,
} from '../../circuitos/red.ts';
import { entradasDeFila, filasDe } from '../../circuitos/tabla.ts';
import { voltios } from '../../circuitos/tension.ts';
import type { Motor, Narracion, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { cajonDe, ENTRADAS_CON_TABLA, redDe } from './circuito.ts';
import { decirToma, nivelDeHilo, nombrarHilo } from './nombres.ts';
import { decirFila, examinar, gasta, hayMandosAMedias, PACIENCIA, piezas, TABLA } from './piezas.ts';
import { decirCambio, enumerar, NO_SE_SABE, nombreDeClase } from './textos.ts';
import type { Accion, Configuracion, Estado, Leido, Suceso } from './tipos.ts';

export const COLUMNAS = 24;
export const FILAS = 14;
/** Con más piezas sueltas la mesa no se lee: para eso están las cajas. */
export const MAXIMO_DE_PIEZAS = 32;

type Paso = Transicion<Estado, Suceso>;

const rechazar = (estado: Estado, motivo: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

const construir = (estado: Estado, texto: string, tocadas: readonly string[] = []): Paso => ({
  estado,
  sucesos: [{ tipo: 'construye', texto, piezas: tocadas }],
});

/** ¿Se quedaría todo igual si pasara más tiempo? */
function estaQuieto({ tablero, cajas, entradas, lecturas, averias }: Omit<Estado, 'quieto'>): boolean {
  const red = redDe({ tablero, cajas });
  return mismasLecturas(red, lecturas, avanzar(red, entradas, lecturas, averias));
}

const conQuietud = (estado: Omit<Estado, 'quieto'>): Estado => ({ ...estado, quieto: estaQuieto(estado) });

/** Lo que había en cada hilo, llevado a la red de ahora. Un hilo nuevo empieza sin nada. */
function heredar(estado: Omit<Estado, 'quieto'>, viejoDe: (nodo: string) => string): Lecturas {
  const nuevas = sinTension(redDe(estado), estado.entradas);
  return Object.fromEntries(
    Object.entries(nuevas).map(([nodo, lectura]) => [
      nodo,
      lectura.estado === 'alimentado' ? lectura : (estado.lecturas[viejoDe(nodo)] ?? lectura),
    ]),
  );
}

/** El mismo estado con otro circuito: lo apuntado en la tabla era del anterior y ya no vale. */
function conCircuito(
  estado: Estado,
  cambios: Partial<Pick<Estado, 'tablero' | 'cajas' | 'averias'>>,
  viejoDe: (nodo: string) => string = (nodo) => nodo,
): Estado {
  const cambiado = { ...estado, ...cambios, tabla: [] };
  return conQuietud({ ...cambiado, lecturas: heredar(cambiado, viejoDe) });
}

function iniciar({ tablero, cajas, entradas, averias, guion, filas }: Configuracion): Estado {
  const tensiones = Object.fromEntries(
    tablero.entradas.map((entrada) => [entrada, tensionDe(entradas[entrada] ?? 0)]),
  );
  return conQuietud({
    tablero,
    cajas,
    entradas: tensiones,
    lecturas: sinTension(redDe({ tablero, cajas }), tensiones),
    averias,
    guion,
    porVer: filas,
    tabla: [],
    tocado: false,
  });
}

/** Los hilos que han cambiado y los interruptores que gobiernan, que cambian con ellos. */
function loQueCambia(antes: Estado, ahora: Estado): readonly string[] {
  const red = redDe(ahora);
  return red.nodos.filter((nodo) => !mismaLectura(antes.lecturas[nodo], ahora.lecturas[nodo]));
}

function conEntradas(estado: Estado, entradas: Estado['entradas']): Estado {
  const red = redDe(estado);
  const fijas = Object.fromEntries(
    estado.tablero.entradas.map((entrada) => [
      red.nodoDe[entrada] ?? entrada,
      { mv: entradas[entrada] ?? 0, estado: 'alimentado' as const },
    ]),
  );
  return conQuietud({ ...estado, entradas, lecturas: { ...estado.lecturas, ...fijas } });
}

/** El número de fila que forman las entradas, o el nombre de la que no es ni 0 ni 1. */
function filaActual({ tablero, entradas }: Estado): number | string {
  let fila = 0;
  for (const entrada of tablero.entradas) {
    const mv = entradas[entrada] ?? 0;
    if (mv !== 0 && mv !== TENSIONES.vdd) return entrada;
    fila = fila * 2 + (mv === 0 ? 0 : 1);
  }
  return fila;
}

const decirSalida = (salida: string, bit: Bit | null): string =>
  bit === null ? `\`${salida}\` sin un bit que leer` : `\`${salida}\` = ${bit}`;

function apuntar(estado: Estado): Paso {
  if (estado.tablero.entradas.length > ENTRADAS_CON_TABLA)
    return rechazar(estado, 'Con tantas entradas la tabla tendría demasiadas filas.');
  if (!estado.quieto)
    return rechazar(estado, 'Todavía hay hilos cambiando: la fila se apunta cuando el circuito está quieto.');
  const fila = filaActual(estado);
  if (typeof fila === 'string')
    return rechazar(
      estado,
      `La entrada \`${fila}\` no es ni un 0 ni un 1, y la tabla solo tiene ceros y unos.`,
    );
  const red = redDe(estado);
  const salidas = estado.tablero.salidas.map((salida): Leido => {
    const lectura = estado.lecturas[red.nodoDe[salida] ?? salida];
    return { bit: bitDe(lectura), firme: lectura?.estado !== 'al-aire' };
  });
  const previa = estado.tabla.find((otra) => otra.fila === fila);
  if (JSON.stringify(previa?.salidas) === JSON.stringify(salidas))
    return rechazar(estado, 'Esa fila ya está apuntada, y sale lo mismo.');
  const tabla = [...estado.tabla.filter((otra) => otra.fila !== fila), { fila, salidas }].sort(
    (una, otra) => una.fila - otra.fila,
  );
  return {
    estado: { ...estado, tabla },
    sucesos: [
      {
        tipo: 'apuntada',
        fila: decirFila(estado.tablero.entradas, fila),
        salidas: enumerar(
          estado.tablero.salidas.map((salida, i) => decirSalida(salida, salidas[i]?.bit ?? null)),
        ),
        firme: salidas.every(({ firme }) => firme),
        piezas: [TABLA, `${TABLA}/fila-${fila}`],
      },
    ],
  };
}

function pasarTiempo(estado: Estado, puertas: number): Paso {
  if (estado.quieto)
    return rechazar(estado, 'El circuito está quieto: no cambiará nada hasta que cambie una entrada.');
  const red = redDe(estado);
  const { lecturas, pasos } = asentar(red, estado.entradas, estado.lecturas, puertas, estado.averias);
  const nuevo = conQuietud({ ...estado, lecturas });
  const cambiados = loQueCambia(estado, nuevo);
  // Primero lo que se ve desde fuera: las salidas, y luego los hilos menos escondidos.
  const porOrden = cambiados.toSorted(
    (uno, otro) =>
      Number(red.salidas.includes(otro)) - Number(red.salidas.includes(uno)) ||
      uno.split('/').length - otro.split('/').length,
  );
  const aLaVista = porOrden.filter((hilo) => nivelDeHilo(hilo) === '');
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'avanza',
        puertas: pasos,
        cambios: aLaVista.map((hilo) => ({
          hilo: nombrarHilo(estado, hilo),
          que: decirCambio(estado.lecturas[hilo], nuevo.lecturas[hilo]),
        })),
        dentro: porOrden.length - aLaVista.length,
        quieto: nuevo.quieto,
        piezas: porOrden,
      },
    ],
  };
}

function cambiarEntrada(estado: Estado, entrada: string, mv: number): Paso {
  if (!estado.tablero.entradas.includes(entrada))
    return rechazar(estado, `Este circuito no tiene ninguna entrada \`${entrada}\`.`);
  if (!Number.isInteger(mv) || mv < 0 || mv > TENSIONES.vdd)
    return rechazar(estado, `La entrada va de 0 V a ${voltios(TENSIONES.vdd)}.`);
  if (estado.entradas[entrada] === mv) return rechazar(estado, `La entrada \`${entrada}\` ya está así.`);
  const nuevo = conEntradas(estado, { ...estado.entradas, [entrada]: mv });
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'cambia-entrada',
        texto: `La entrada \`${entrada}\` ${decirCambio(
          { mv: estado.entradas[entrada] ?? null, estado: 'alimentado' },
          { mv, estado: 'alimentado' },
        )}.`,
        piezas: loQueCambia(estado, nuevo),
      },
    ],
  };
}

function probarFila(estado: Estado, numero: number): Paso {
  const nombres = estado.tablero.entradas;
  if (!Number.isInteger(numero) || numero < 0 || numero >= filasDe(nombres.length))
    return rechazar(estado, 'La tabla no tiene esa fila.');
  const porVer = estado.porVer[0] === numero ? estado.porVer.slice(1) : estado.porVer;
  const entradas = Object.fromEntries(
    Object.entries(entradasDeFila(nombres, numero)).map(([nombre, bit]) => [nombre, tensionDe(bit)]),
  );
  const nuevo = { ...conEntradas(estado, entradas), porVer };
  const cambiados = loQueCambia(estado, nuevo);
  if (cambiados.length === 0 && porVer === estado.porVer)
    return rechazar(estado, 'Las entradas ya están así.');
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'cambia-entrada',
        texto: `Se prueba con ${decirFila(nombres, numero)}.`,
        piezas: cambiados,
      },
    ],
  };
}

const enElTablero = ([columna, fila]: Casilla): boolean =>
  Number.isInteger(columna) &&
  Number.isInteger(fila) &&
  columna >= 0 &&
  fila >= 0 &&
  columna < COLUMNAS &&
  fila < FILAS;

/** Por qué no se puede poner algo en esa casilla, o `null` si se puede. */
function estorbo({ piezas: puestas }: Tablero, en: Casilla): string | null {
  if (!enElTablero(en)) return 'Ahí ya no hay tablero.';
  const otra = puestas.find((pieza) => pieza.en[0] === en[0] && pieza.en[1] === en[1]);
  return otra === undefined ? null : `En ese sitio ya está \`${otra.id}\`.`;
}

const PREFIJOS: Readonly<Record<string, string>> = {
  nmos: 'n',
  pmos: 'p',
  trabajo: 't',
  reposo: 'r',
  [RESISTENCIA]: 'carga-',
};

/** El primer nombre libre para una pieza de esa clase: `n1`, `n2`, `nand-1`. */
function nombreLibre({ entradas, salidas, piezas: puestas }: Tablero, clase: string): string {
  const usados = new Set([...entradas, ...salidas, ...puestas.map(({ id }) => id)]);
  const prefijo = PREFIJOS[clase] ?? `${clase}-`;
  let numero = 1;
  while (usados.has(`${prefijo}${numero}`)) numero += 1;
  return `${prefijo}${numero}`;
}

function colocar(estado: Estado, clase: string, en: Casilla): Paso {
  const { tablero } = estado;
  const cajon = cajonDe(estado.cajas);
  if (!esInterruptor(clase) && clase !== RESISTENCIA && cajon[clase] === undefined)
    return rechazar(estado, `En el cajón no hay ninguna pieza que se llame \`${clase}\`.`);
  if (tablero.piezas.length >= MAXIMO_DE_PIEZAS)
    return rechazar(
      estado,
      `En la mesa no caben más de ${MAXIMO_DE_PIEZAS} piezas. Mete algunas en una caja.`,
    );
  const motivo = estorbo(tablero, en);
  if (motivo !== null) return rechazar(estado, motivo);
  const id = nombreLibre(tablero, clase);
  const nuevo = conCircuito(estado, {
    tablero: { ...tablero, piezas: [...tablero.piezas, { id, clase, en }] },
  });
  return construir(
    nuevo,
    `En la mesa hay una pieza más: ${nombreDeClase(clase, cajon)}, con el nombre \`${id}\`.`,
    [id],
  );
}

const perteneceA = (terminal: string, pieza: string): boolean => terminal.startsWith(`${pieza}/`);

function quitar(estado: Estado, pieza: string): Paso {
  const { tablero, averias } = estado;
  if (!tablero.piezas.some(({ id }) => id === pieza))
    return rechazar(estado, `En el tablero no hay ninguna pieza que se llame \`${pieza}\`.`);
  const nuevo = conCircuito(estado, {
    tablero: {
      ...tablero,
      piezas: tablero.piezas.filter(({ id }) => id !== pieza),
      cables: tablero.cables.filter((cable) => !cable.some((terminal) => perteneceA(terminal, pieza))),
    },
    averias: Object.fromEntries(
      Object.entries(averias).filter(([ruta]) => ruta !== pieza && !perteneceA(ruta, pieza)),
    ),
  });
  return construir(nuevo, `Se quita \`${pieza}\` con los cables que llegaban a ella.`, [pieza]);
}

function mover(estado: Estado, pieza: string, en: Casilla): Paso {
  const { tablero } = estado;
  if (!tablero.piezas.some(({ id }) => id === pieza))
    return rechazar(estado, `En el tablero no hay ninguna pieza que se llame \`${pieza}\`.`);
  const motivo = estorbo(tablero, en);
  if (motivo !== null) return rechazar(estado, motivo);
  const movido = {
    ...tablero,
    piezas: tablero.piezas.map((otra) => (otra.id === pieza ? { ...otra, en } : otra)),
  };
  return construir({ ...estado, tablero: movido }, `\`${pieza}\` cambia de sitio con sus cables.`);
}

function cablear(estado: Estado, desde: string, hasta: string): Paso {
  const { tablero, cajas } = estado;
  const { nodoDe } = redDe(estado);
  if (desde === hasta) return rechazar(estado, `Un cable no puede unir ${decirToma(estado, desde)} consigo.`);
  if (nodoDe[desde] !== undefined && nodoDe[desde] === nodoDe[hasta])
    return rechazar(
      estado,
      `Un cable más entre ${decirToma(estado, desde)} y ${decirToma(estado, hasta)} no cambia nada: ya están unidos.`,
    );
  const unido: Tablero = { ...tablero, cables: [...tablero.cables, [desde, hasta]] };
  const [defecto] = defectosDeTablero(unido, cajonDe(cajas));
  if (defecto !== undefined) return rechazar(estado, `${defecto}.`);
  return construir(
    conCircuito(estado, { tablero: unido }),
    `Un cable une ${decirToma(estado, desde)} con ${decirToma(estado, hasta)}.`,
  );
}

function cortar(estado: Estado, desde: string, hasta: string): Paso {
  const { tablero } = estado;
  const cables = tablero.cables.filter(
    ([uno, otro]) => !((uno === desde && otro === hasta) || (uno === hasta && otro === desde)),
  );
  if (cables.length === tablero.cables.length)
    return rechazar(
      estado,
      `No hay ningún cable entre ${decirToma(estado, desde)} y ${decirToma(estado, hasta)}.`,
    );
  return construir(
    conCircuito(estado, { tablero: { ...tablero, cables } }),
    `Se corta el cable que unía ${decirToma(estado, desde)} con ${decirToma(estado, hasta)}.`,
  );
}

function encerrar(estado: Estado, id: string, nombre: string): Paso {
  const { tablero, cajas, averias } = estado;
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/u.test(id))
    return rechazar(estado, 'El nombre de una caja lleva minúsculas, números y guiones.');
  if (esInterruptor(id) || id === RESISTENCIA || cajonDe(cajas)[id] !== undefined)
    return rechazar(estado, `En el cajón ya hay una pieza que se llama \`${id}\`.`);
  if (nombre.trim() === '') return rechazar(estado, 'La caja necesita un rótulo.');
  if (tablero.piezas.length === 0) return rechazar(estado, 'Todavía no hay nada que meter en la caja.');
  const nueva: Caja = { id, nombre, tablero };
  const pieza = `${id}-1`;
  const encerrado = conCircuito(
    estado,
    {
      tablero: {
        entradas: tablero.entradas,
        salidas: tablero.salidas,
        piezas: [{ id: pieza, clase: id, en: [3, 2] }],
        cables: [...tablero.entradas, ...tablero.salidas].map((puerto) => [puerto, `${pieza}/${puerto}`]),
      },
      cajas: [...cajas, nueva],
      averias: Object.fromEntries(
        Object.entries(averias).map(([ruta, averia]) => [`${pieza}/${ruta}`, averia]),
      ),
    },
    (nodo) => (perteneceA(nodo, pieza) ? nodo.slice(pieza.length + 1) : nodo),
  );
  return construir(
    encerrado,
    `Todo lo que había en la mesa está ahora dentro de una caja que se llama ${nombre}. Por fuera quedan sus entradas y sus salidas, y en el cajón hay cuantas copias hagan falta.`,
    [pieza],
  );
}

function averiar(estado: Estado, ruta: string, averia: 'abierto' | 'cerrado' | null): Paso {
  if (!redDe(estado).interruptores.some(({ id }) => id === ruta))
    return rechazar(estado, `No hay ningún interruptor que se llame \`${ruta}\`.`);
  const { [ruta]: previa, ...sanas } = estado.averias;
  if ((previa ?? null) === averia) return rechazar(estado, `\`${ruta}\` ya está así.`);
  const nuevo = conCircuito(estado, {
    averias: averia === null ? sanas : { ...estado.averias, [ruta]: averia },
  });
  const TEXTOS = {
    abierto: `\`${ruta}\` se rompe y ya no conduce.`,
    cerrado: `\`${ruta}\` se rompe y conduce sin parar.`,
  };
  return construir(nuevo, averia === null ? `\`${ruta}\` vuelve a funcionar.` : TEXTOS[averia], [ruta]);
}

const CONSTRUYEN: ReadonlySet<Accion['tipo']> = new Set([
  'coloca',
  'quita',
  'mueve',
  'cablea',
  'corta',
  'encierra',
  'averia',
]);

function aplicar(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'entrada':
      return cambiarEntrada(estado, accion.entrada, accion.mv);
    case 'fila':
      return probarFila(estado, accion.numero);
    case 'paso':
      return pasarTiempo(estado, 1);
    case 'asienta': {
      return pasarTiempo(estado, PACIENCIA);
    }
    case 'apunta':
      return apuntar(estado);
    case 'coloca':
      return colocar(estado, accion.clase, accion.en);
    case 'quita':
      return quitar(estado, accion.pieza);
    case 'mueve':
      return mover(estado, accion.pieza, accion.en);
    case 'cablea':
      return cablear(estado, accion.desde, accion.hasta);
    case 'corta':
      return cortar(estado, accion.desde, accion.hasta);
    case 'encierra':
      return encerrar(estado, accion.caja, accion.nombre);
    case 'averia':
      return averiar(estado, accion.interruptor, accion.averia);
  }
}

/** Seguir el guion lo va gastando. Construir otra cosa lo abandona: lo que quede ya no encajaría. */
function reducir(estado: Estado, accion: Accion): Paso {
  const paso = aplicar(estado, accion);
  if (paso.estado === estado) return paso;
  const [previsto, ...resto] = estado.guion;
  if (previsto !== undefined && JSON.stringify(previsto) === JSON.stringify(accion))
    return { ...paso, estado: { ...paso.estado, guion: resto } };
  if (!CONSTRUYEN.has(accion.tipo)) return paso;
  return { ...paso, estado: { ...paso.estado, guion: [], tocado: true } };
}

function siguiente(estado: Estado): Accion | null {
  const [previsto] = estado.guion;
  if (previsto !== undefined) return previsto;
  if (!estado.quieto) return { tipo: 'paso' };
  const fila = filaActual(estado);
  const seApunta = estado.tablero.entradas.length <= ENTRADAS_CON_TABLA && typeof fila === 'number';
  if (seApunta && !estado.tabla.some((otra) => otra.fila === fila)) return { tipo: 'apunta' };
  const [proxima] = estado.porVer;
  return proxima === undefined ? null : { tipo: 'fila', numero: proxima };
}

function describir(accion: Accion, estado: Estado): string {
  const { tablero, cajas } = estado;
  switch (accion.tipo) {
    case 'entrada': {
      const que = accion.mv === 0 ? 'un 0' : accion.mv === TENSIONES.vdd ? 'un 1' : voltios(accion.mv);
      return `Pone ${que} en la entrada \`${accion.entrada}\``;
    }
    case 'fila':
      return `Prueba con ${decirFila(tablero.entradas, accion.numero)}`;
    case 'paso':
      return 'Deja pasar el tiempo de una puerta';
    case 'asienta':
      return 'Espera a que el circuito se quede quieto';
    case 'apunta':
      return 'Apunta en la tabla lo que ha salido';
    case 'coloca': {
      const esCaja = !esInterruptor(accion.clase) && accion.clase !== RESISTENCIA;
      const nombre = nombreDeClase(accion.clase, cajonDe(cajas));
      if (esCaja) return `Coloca una caja ${nombre}`;
      return `Coloca ${accion.clase === RESISTENCIA ? 'una resistencia' : `un ${nombre.replace('Contacto', 'contacto')}`}`;
    }
    case 'quita':
      return `Quita \`${accion.pieza}\` con sus cables`;
    case 'mueve':
      return `Cambia \`${accion.pieza}\` de sitio`;
    case 'cablea':
      return `Une ${decirToma(estado, accion.desde)} con ${decirToma(estado, accion.hasta)}`;
    case 'corta':
      return `Corta el cable entre ${decirToma(estado, accion.desde)} y ${decirToma(estado, accion.hasta)}`;
    case 'encierra':
      return accion.nombre.trim() === ''
        ? 'Mete el circuito en una caja sin rótulo'
        : `Mete el circuito en una caja que se llama ${accion.nombre.trim()}`;
    case 'averia':
      if (accion.averia === null) return `Arregla \`${accion.interruptor}\``;
      return `Avería \`${accion.interruptor}\`: ${accion.averia === 'abierto' ? 'ya no conduce' : 'conduce sin parar'}`;
  }
}

const CAMBIOS_QUE_SE_CUENTAN = 3;

function narrarTiempo({
  puertas,
  cambios,
  dentro,
  quieto,
}: Extract<Suceso, { readonly tipo: 'avanza' }>): string {
  const sabidos = cambios.filter(({ que }) => que !== NO_SE_SABE);
  const porSaber = cambios.filter(({ que }) => que === NO_SE_SABE).map(({ hilo }) => hilo);
  const contados = sabidos.slice(0, CAMBIOS_QUE_SE_CUENTAN).map(({ hilo, que }) => `${hilo} ${que}`);
  const otros = sabidos.length - contados.length;
  if (otros > 0) contados.push(otros === 1 ? 'cambia otro hilo' : `cambian otros ${otros} hilos`);
  if (porSaber.length > 0)
    contados.push(
      `aún no se sabe ${porSaber.length === 1 ? 'cuánto vale' : 'cuánto valen'} ${enumerar(porSaber)}`,
    );
  if (dentro > 0)
    contados.push(`dentro de las cajas ${dentro === 1 ? 'cambia un hilo' : `cambian ${dentro} hilos`}`);
  const cuando = puertas === 1 ? 'Una puerta después' : `Después de ${puertas} puertas`;
  if (!quieto && puertas === PACIENCIA)
    return `${cuando} todavía hay hilos cambiando. Este circuito no se queda quieto.`;
  // Cada hilo puede llevar ya sus propias comas, así que entre unos y otros va un punto y coma.
  const separados = contados.some((contado) => contado.includes(','))
    ? contados.join('; ')
    : enumerar(contados);
  return `${cuando}, ${separados}.${quieto ? ' Ya no cambia nada más.' : ''}`;
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'no-procede':
      return { texto: suceso.motivo };
    case 'avanza':
      return { texto: narrarTiempo(suceso), piezas: suceso.piezas };
    case 'cambia-entrada':
    case 'construye':
      return { texto: suceso.texto, piezas: suceso.piezas };
    case 'apuntada':
      return {
        texto: `Con ${suceso.fila} sale ${suceso.salidas}.${
          suceso.firme ? '' : ' Pero nadie sujeta la salida: es la carga que quedaba de antes.'
        }`,
        piezas: suceso.piezas,
      };
  }
}

/** Sin resistencias ni transistores atascados, que unen la alimentación con tierra aunque no deban. */
const soloTransistoresSanos = (estado: Estado): boolean =>
  !Object.values(estado.averias).includes('cerrado') && redDe(estado).resistencias.length === 0;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-mesa-de-puertas',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'con tensiones enteras en todos los mandos, una puerta complementaria quieta no gasta',
      // Lo que monta el lector puede estar en corto, y tiene que poder verlo.
      // Una bombilla o una resistencia están para que pase corriente: ahí no hay ninguna puerta complementaria.
      seCumple: (estado) =>
        estado.tocado ||
        !estado.quieto ||
        redDe(estado).resistencias.length > 0 ||
        !gasta(estado) ||
        hayMandosAMedias(estado),
      exigible: soloTransistoresSanos,
    },
    {
      nombre: 'en el hilo de una entrada hay lo que se ha puesto en ella',
      seCumple: (estado) => {
        const { nodoDe } = redDe(estado);
        return estado.tablero.entradas.every(
          (entrada) => estado.lecturas[nodoDe[entrada] ?? entrada]?.mv === estado.entradas[entrada],
        );
      },
    },
    {
      nombre: 'ninguna tensión se sale de la que da la pila',
      seCumple: ({ lecturas }) =>
        Object.values(lecturas).every(({ mv }) => mv === null || (mv >= 0 && mv <= TENSIONES.vdd)),
    },
  ],
};
