/**
 * Las piezas de la mesa `intercalar`: hilos con sus líneas y registros, variables con sus escrituras, la
 * fila de las `seq_cst`, los finales que todavía pueden salir y, si la hay, la carrera.
 */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import {
  CARRERA,
  darPaso,
  desenlace,
  haTerminado,
  opcionesDe,
  pasosPosibles,
  type Opcion,
} from './ejecucion.ts';
import { compararFinales, explorar, loQueImpide, type Tabla } from './exploracion.ts';
import {
  buscarEvento,
  cabezas,
  escribe,
  idDeLinea,
  idInicial,
  lee,
  nivelDe,
  todosLosEventos,
  unir,
  type Evento,
  type IdEvento,
} from './grafo.ts';
import { esDelLenguaje, filaSeqCst, REGLAS } from './ordenes.ts';
import {
  adquiere,
  codigo,
  libera,
  lugarDe,
  ordenDe,
  registrosDe,
  relajado,
  type Instruccion,
  type Orden,
  type Programa,
} from './programa.ts';
import {
  comoLeConsta,
  conMayuscula,
  decirFinal,
  enumerar,
  explicarMotivo,
  nombrar,
  rotularFinal,
  SEGUN_LA_REGLA,
  valorDe,
} from './textos.ts';
import type { Estado } from './tipos.ts';
import { instruccionEn } from './traduccion.ts';

const SIN_VALOR = 'Sin valor';

const lugaresDe = (programa: Programa): readonly string[] => [
  ...programa.variables.map(({ nombre }) => nombre),
  ...(programa.cerrojos ?? []),
];

/** Con dos operaciones `seq_cst` o más hay una fila que ordenar. */
const tieneFila = ({ programa, regla }: Estado): boolean =>
  esDelLenguaje(regla) &&
  programa.hilos.flat().filter((una) => ordenDe(programa, una) === 'seq_cst').length > 1;

/** Identificador de la pieza de un final: `finales/r1-0-r2-1`. */
export const idDeFinal = (final: string): IdPieza =>
  `finales/${final
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-|-$/gu, '')}`;

/** Los finales a la vista de cada tabla, para no juntarlos otra vez con cada pieza. */
const vistas = new WeakMap<Tabla, readonly string[]>();

/**
 * Los finales que se enseñan: los que puede dar el programa y los que daría con todo en `relaxed` y sin
 * vallas. Así se ve qué prohíben los órdenes elegidos. Vacío si hay demasiadas historias para mirarlas todas.
 */
export function finalesALaVista({ programa, regla }: Pick<Estado, 'programa' | 'regla'>): readonly string[] {
  const suya = explorar(programa, regla);
  if (suya === null) return [];
  const debil = (): readonly string[] => explorar(relajado(programa), 'cpp')?.finales ?? [];
  const vista = vistas.get(suya) ?? [...new Set([...suya.finales, ...debil()])].sort(compararFinales);
  vistas.set(suya, vista);
  return vista;
}

export function piezas(estado: Estado): readonly IdPieza[] {
  return [
    ...estado.programa.hilos.map((_, posicion) => `hilo-${posicion + 1}`),
    ...lugaresDe(estado.programa).map((lugar) => `variable-${lugar}`),
    ...(tieneFila(estado) ? ['fila-seq-cst'] : []),
    'finales',
    ...(estado.ejecucion.carrera === null ? [] : ['carrera']),
  ];
}

const VALLA_QUE_ADQUIERE =
  'Si el hilo ya ha leído, con cualquier orden, un valor que otro publicó con `release`, todo lo que el otro había hecho hasta publicarlo ocurre antes que lo que viene detrás de esta valla. La valla no cubre lo que haya hecho entre la lectura y ella.';
const VALLA_QUE_LIBERA =
  'Quien lea con `acquire` una escritura atómica que este hilo haga más adelante sabrá todo lo que el hilo había hecho hasta esta valla. La valla no cubre lo que haga entre ella y la escritura.';

function loQuePrometeElOrden(instruccion: Instruccion, orden: Orden | null): string {
  if (instruccion.tipo === 'bloquear') {
    return 'Tomar un cerrojo es una operación `acquire`: detrás de ella se ve todo lo que hizo quien lo soltó.';
  }
  if (instruccion.tipo === 'desbloquear') {
    return 'Soltar un cerrojo es una operación `release`: quien lo tome después verá todo lo hecho hasta aquí.';
  }
  if (orden === null) {
    return 'Es un acceso normal. Si otro hilo toca la misma variable, uno de los dos escribe y nada ordena los dos accesos, hay una carrera de datos.';
  }
  if (instruccion.tipo === 'valla') {
    switch (orden) {
      case 'acquire':
        return VALLA_QUE_ADQUIERE;
      case 'release':
        return VALLA_QUE_LIBERA;
      case 'acq_rel':
      case 'relaxed':
        return `${VALLA_QUE_ADQUIERE} ${VALLA_QUE_LIBERA} No impide que una lectura de después devuelva un valor viejo.`;
      case 'seq_cst':
        return 'Además de lo que hace una valla `acq_rel`, entra en la fila única de las `seq_cst`: es la que separa una escritura de la lectura que viene detrás.';
    }
  }
  switch (orden) {
    case 'relaxed':
      return '`relaxed` garantiza que la operación no se parte y que todos ven las escrituras de esta variable en el mismo orden. De las demás variables no dice nada.';
    case 'acquire':
      return '`acquire`: si lee lo que dejó una operación `release`, todo lo que había delante de aquella ocurre antes que lo que hay detrás de esta línea.';
    case 'release':
      return '`release`: quien lea este valor con `acquire` sabrá todo lo que el hilo había hecho hasta aquí.';
    case 'acq_rel':
      return '`acq_rel`: es `acquire` al leer y `release` al escribir.';
    case 'seq_cst':
      return '`seq_cst`: hace lo que `acquire` y `release` y, además, entra en una fila única en la que todos los hilos ven las operaciones `seq_cst` en el mismo orden.';
  }
}

/** Lo que puede leer la línea, o dónde puede quedar lo que escribe si hay varios sitios. */
function loPosible(lugar: string, escribe: boolean, posibles: readonly Opcion[]): readonly string[] {
  if (!escribe) {
    const valores = posibles.map(({ paso, valor }) => valorDe(valor ?? 0, paso.con ?? ''));
    return [`Puede leer ${enumerar(valores, 'o')}.`];
  }
  return posibles.length === 1
    ? []
    : [`Su escritura puede quedar en ${posibles.length} sitios del orden de \`${lugar}\`.`];
}

/** Una elección, dicha en infinitivo: «leer el 0 inicial» o «quedar justo después que la línea 1 del hilo 2». */
const enInfinitivo = (escribe: boolean, con: IdEvento, valor: number | null): string =>
  escribe ? `quedar justo después que ${nombrar(con)}` : `leer ${valorDe(valor ?? 0, con)}`;

/** Qué podría hacer ahora la línea que toca, y por qué no lo demás. */
function loQuePuedeHacer(
  { programa, regla, ejecucion }: Estado,
  hilo: number,
  instruccion: Instruccion,
): readonly string[] {
  const lugar = lugarDe(instruccion);
  if (lugar === null || instruccion.tipo === 'desbloquear') return [];
  const choque = darPaso(programa, regla, ejecucion, { hilo, con: null })?.ejecucion.carrera;
  if (choque) return [`Si avanza ahora, choca con ${nombrar(choque.primera)} y hay una carrera de datos.`];
  const opciones = opcionesDe(programa, regla, ejecucion, hilo);
  const posibles = opciones.filter(({ motivo }) => motivo === null);
  if (posibles.length === 0) return [`Está esperando a que cambie \`${lugar}\`.`];
  if (instruccion.tipo === 'bloquear') return ['El cerrojo está libre y lo puede tomar.'];
  const escribe = instruccion.tipo === 'guardar';
  const porQueNo = opciones.flatMap(({ paso, valor, motivo }) => {
    if (motivo === null || paso.con === null) return [];
    return [`No puede ${enInfinitivo(escribe, paso.con, valor)}. ${explicarMotivo(regla, motivo)}`];
  });
  return [...loPosible(lugar, escribe, posibles), ...porQueNo];
}

/** «hilo 1 hasta la línea 2; hilo 3 hasta la línea 1»: lo que cuenta un reloj de los otros hilos. */
function deOtrosHilos(reloj: readonly number[], hilo: number): string {
  const partes = reloj.flatMap((linea, posicion) =>
    linea === 0 || posicion === hilo - 1 ? [] : [`hilo ${posicion + 1} hasta la línea ${linea}`],
  );
  return partes.length === 0 ? 'nada' : partes.join('; ');
}

const relacion = (
  tipo: RelacionViva['tipo'],
  matiz: string,
  hacia: IdPieza,
  explicacion: string,
): RelacionViva => ({ tipo, matiz, hacia, explicacion });

/** Vínculos que hablan de valores. Tras una carrera ya no significan nada. */
function relacionesDeValores({ ejecucion }: Estado, evento: Evento): readonly RelacionViva[] {
  const variable = `\`${evento.variable ?? ''}\``;
  const orden = ejecucion.modificaciones[evento.variable ?? ''] ?? [];
  const siguienteEn = orden[orden.indexOf(escribe(evento) ? evento.id : (evento.fuente ?? '')) + 1];
  const lectores = todosLosEventos(ejecucion).filter(({ fuente }) => fuente === evento.id);
  const entrega = `Le entrega el ${evento.escrito ?? 0} que hay en ${variable}.`;
  return [
    ...lectores.map(({ id }) => relacion('alimenta', 'lee-de', id, entrega)),
    ...(siguienteEn === undefined
      ? []
      : [
          escribe(evento)
            ? relacion(
                'precede',
                'antes-en-la-variable',
                siguienteEn,
                `Las dos escriben en ${variable}, y todos los hilos ven esta primero.`,
              )
            : relacion(
                'precede',
                'lee-antes-que',
                siguienteEn,
                `Ha leído un valor de ${variable} que la otra sustituye.`,
              ),
        ]),
  ];
}

/**
 * Lo que se lleva quien lea una escritura con `acquire`: lo que sabían las liberaciones de su secuencia.
 * Una suma `relaxed` lo pasa de mano en mano, y un `store` corriente empieza otra vez sin nada.
 */
function loQueLleva({ regla, ejecucion }: Estado, evento: Evento): readonly Cifra[] {
  if (!esDelLenguaje(regla) || evento.orden === null || !escribe(evento)) return [];
  const reloj = cabezas(ejecucion, evento)
    .flatMap(({ liberador }) => buscarEvento(ejecucion, liberador) ?? [])
    .reduce<readonly number[]>(
      (junto, liberacion) => unir(junto, liberacion.reloj),
      ejecucion.hilos.map(() => 0),
    );
  return [{ nombre: 'Lleva consigo', valor: deOtrosHilos(reloj, 0), categoria: 'norma' }];
}

/** Los vínculos del grafo que salen de un suceso. */
function relacionesDe(estado: Estado, evento: Evento): readonly RelacionViva[] {
  const { hilos, carrera } = estado.ejecucion;
  const siguienteEnElHilo = hilos[evento.hilo - 1]?.eventos.find(({ linea }) => linea > evento.linea);
  const enterados = hilos
    .flatMap(({ eventos }) => eventos)
    .filter(({ sincronizaCon }) => sincronizaCon.includes(evento.id));
  const rival = carrera?.primera === evento.id ? carrera.segunda : carrera?.primera;
  const compite = carrera?.primera === evento.id || carrera?.segunda === evento.id;
  return [
    ...(siguienteEnElHilo === undefined
      ? []
      : [
          relacion(
            'precede',
            'antes-en-el-programa',
            siguienteEnElHilo.id,
            `Las dos son del hilo ${evento.hilo}, y en ese orden las escribió quien hizo el programa.`,
          ),
        ]),
    ...enterados.map((otro) =>
      relacion(
        'precede',
        'se-sincroniza-con',
        otro.id,
        `Lo que el hilo ${evento.hilo} había hecho hasta aquí ocurre antes que lo que hace después el hilo ${otro.hilo}.`,
      ),
    ),
    ...(carrera === null && evento.variable !== null ? relacionesDeValores(estado, evento) : []),
    ...(compite && rival !== undefined
      ? [
          relacion(
            'compite',
            'en-carrera-con',
            rival,
            `Tocan \`${evento.variable ?? ''}\`, una de las dos escribe y nada las ordena.`,
          ),
        ]
      : []),
  ];
}

const enLasMaquinas = (programa: Programa, instruccion: Instruccion): readonly Cifra[] =>
  (['x86', 'armv8'] as const).map((maquina) => {
    const nombre = instruccionEn(maquina, programa, instruccion);
    return {
      nombre: SEGUN_LA_REGLA[maquina],
      valor: nombre === null ? 'ninguna instrucción' : `\`${nombre}\``,
      categoria: 'implementacion',
      matiz: 'con Clang 21 y `-O2`',
    };
  });

function valorDeLaLinea(
  estado: Estado,
  hilo: number,
  linea: number,
  instruccion: Instruccion,
  evento: Evento | undefined,
): string {
  const { siguiente = 0 } = estado.ejecucion.hilos[hilo - 1] ?? {};
  if (evento === undefined) {
    if (linea <= siguiente) return 'Saltada';
    if (estado.ejecucion.carrera !== null) return 'No llega a hacerse';
    return linea === siguiente + 1 ? 'Le toca' : 'Pendiente';
  }
  if (estado.ejecucion.carrera !== null) return SIN_VALOR;
  if (evento.clase === 'valla') return 'Pasada';
  if (instruccion.tipo === 'bloquear') return 'Tomado';
  if (instruccion.tipo === 'desbloquear') return 'Soltado';
  const partes = [
    ...(lee(evento) ? [`lee ${evento.leido ?? 0}`] : []),
    ...(escribe(evento) ? [`escribe ${evento.escrito ?? 0}`] : []),
  ];
  return conMayuscula(partes.join(' y '));
}

function examinarLinea(estado: Estado, hilo: number, linea: number): PiezaViva | null {
  const { programa, ejecucion } = estado;
  const instruccion = programa.hilos[hilo - 1]?.[linea - 1];
  if (instruccion === undefined) return null;
  const id = idDeLinea(hilo, linea);
  const evento = buscarEvento(ejecucion, id);
  const leToca = (ejecucion.hilos[hilo - 1]?.siguiente ?? 0) === linea - 1 && ejecucion.carrera === null;
  const explicacion = [
    `\`${codigo(programa, instruccion)}\`.`,
    loQuePrometeElOrden(instruccion, ordenDe(programa, instruccion)),
    ...(leToca ? loQuePuedeHacer(estado, hilo, instruccion) : []),
  ];
  return {
    id,
    padre: `hilo-${hilo}`,
    nombre: `Línea ${linea} del hilo ${hilo}`,
    valor: valorDeLaLinea(estado, hilo, linea, instruccion, evento),
    explicacion: explicacion.join(' '),
    cifras: [
      ...(evento === undefined || !esDelLenguaje(estado.regla)
        ? []
        : [
            {
              nombre: 'De otros hilos, ocurre antes',
              valor: deOtrosHilos(evento.reloj, evento.hilo),
              categoria: 'norma' as const,
            },
          ]),
      ...(evento === undefined ? [] : loQueLleva(estado, evento)),
      ...enLasMaquinas(programa, instruccion),
    ],
    partes: [],
    relaciones: evento === undefined ? [] : relacionesDe(estado, evento),
  };
}

function examinarHilo(estado: Estado, hilo: number): PiezaViva | null {
  const { programa, regla, ejecucion } = estado;
  const lineas = programa.hilos[hilo - 1];
  const suyo = ejecucion.hilos[hilo - 1];
  if (lineas === undefined || suyo === undefined) return null;
  const hechas = `${suyo.siguiente} de ${lineas.length} ${lineas.length === 1 ? 'línea' : 'líneas'}`;
  const parado =
    !haTerminado(programa, ejecucion, hilo) &&
    opcionesDe(programa, regla, ejecucion, hilo).every(({ motivo }) => motivo !== null);
  const situacion = (): string => {
    if (ejecucion.carrera !== null) return `Parado en ${hechas}, por la carrera`;
    if (haTerminado(programa, ejecucion, hilo)) return `Ha terminado: ${hechas}`;
    return parado ? `Espera: lleva ${hechas}` : `Lleva ${hechas}`;
  };
  return {
    id: `hilo-${hilo}`,
    padre: null,
    nombre: `Hilo ${hilo}`,
    valor: situacion(),
    explicacion:
      'Hace sus líneas en orden. Lo que otro hilo ve de ellas, y cuándo, depende de cómo se sincronicen los dos.',
    partes: [
      ...lineas.map((_, posicion) => idDeLinea(hilo, posicion + 1)),
      ...registrosDe(lineas).map((registro) => `hilo-${hilo}/registro-${registro}`),
      ...programa.variables.map(({ nombre }) => `hilo-${hilo}/sabe-${nombre}`),
    ],
    relaciones: [],
  };
}

function examinarRegistro(estado: Estado, hilo: number, registro: string): PiezaViva | null {
  if (!registrosDe(estado.programa.hilos[hilo - 1] ?? []).includes(registro)) return null;
  const { ejecucion } = estado;
  const vale = ejecucion.hilos[hilo - 1]?.registros[registro];
  return {
    id: `hilo-${hilo}/registro-${registro}`,
    padre: `hilo-${hilo}`,
    nombre: `\`${registro}\``,
    valor: ejecucion.carrera !== null ? SIN_VALOR : vale === undefined ? 'Vacío' : String(vale),
    explicacion: `Una variable local del hilo ${hilo}. Ningún otro la ve.`,
    partes: [],
    relaciones: [],
  };
}

const esUnCerrojo = (programa: Programa, lugar: string): boolean => (programa.cerrojos ?? []).includes(lugar);

/** Un valor de una variable o de un cerrojo como lo lee el lector. */
function valorEn({ programa, ejecucion }: Estado, lugar: string, valor: number): string {
  if (ejecucion.carrera !== null) return SIN_VALOR;
  if (esUnCerrojo(programa, lugar)) return valor === 0 ? 'Libre' : 'Echado';
  return String(valor);
}

/** La última escritura de la variable que le consta al hilo: ya no puede leer nada anterior. */
function examinarLoQueSabe(estado: Estado, hilo: number, lugar: string): PiezaViva | null {
  const { programa, ejecucion } = estado;
  const suyo = ejecucion.hilos[hilo - 1];
  if (suyo === undefined || !programa.variables.some(({ nombre }) => nombre === lugar)) return null;
  const reloj = suyo.eventos.at(-1)?.reloj ?? [];
  const niveles = todosLosEventos(ejecucion)
    .filter((evento) => evento.variable === lugar && evento.linea <= (reloj[evento.hilo - 1] ?? 0))
    .map((evento) => nivelDe(ejecucion, evento));
  const id = ejecucion.modificaciones[lugar]?.[Math.floor(Math.max(...niveles) / 2)] ?? '';
  return {
    id: `hilo-${hilo}/sabe-${lugar}`,
    padre: `hilo-${hilo}`,
    nombre: `Lo que sabe el hilo ${hilo} de \`${lugar}\``,
    valor:
      ejecucion.carrera === null
        ? conMayuscula(valorDe(buscarEvento(ejecucion, id)?.escrito ?? 0, id))
        : SIN_VALOR,
    explicacion:
      'Es lo más reciente que le consta. Ya no puede leer nada anterior, y puede leer algo posterior aunque nadie le haya avisado.',
    partes: [],
    relaciones: [],
  };
}

function examinarInicial(estado: Estado, lugar: string): PiezaViva | null {
  const evento = estado.ejecucion.iniciales.find(({ variable }) => variable === lugar);
  if (evento === undefined) return null;
  return {
    id: evento.id,
    padre: `variable-${lugar}`,
    nombre: `Valor inicial de \`${lugar}\``,
    valor: valorEn(estado, lugar, evento.escrito ?? 0),
    explicacion: 'Se escribe antes de que arranquen los hilos, así que ocurre antes que todo lo demás.',
    partes: [],
    relaciones: relacionesDe(estado, evento),
  };
}

function examinarLugar(estado: Estado, lugar: string): PiezaViva | null {
  const { programa, ejecucion } = estado;
  if (!lugaresDe(programa).includes(lugar)) return null;
  const esCerrojo = esUnCerrojo(programa, lugar);
  const atomica = programa.variables.some(({ nombre, atomica: suya }) => nombre === lugar && suya);
  const orden = ejecucion.modificaciones[lugar] ?? [];
  const valores = orden.map((id) => valorEn(estado, lugar, buscarEvento(ejecucion, id)?.escrito ?? 0));
  const ultima = orden.at(-1) ?? idInicial(lugar);
  const clase = esCerrojo
    ? 'Un `mutex`. Solo un hilo puede tenerlo, y soltarlo se sincroniza con quien lo toma después.'
    : atomica
      ? 'Una variable atómica. Todos los hilos ven sus escrituras en el mismo orden, aunque no a la vez.'
      : 'Una variable normal. Solo es segura si algo ordena los accesos de los distintos hilos.';
  return {
    id: `variable-${lugar}`,
    padre: null,
    nombre: esCerrojo ? `Cerrojo \`${lugar}\`` : `Variable \`${lugar}\``,
    valor: valores.at(-1) ?? SIN_VALOR,
    explicacion: clase,
    cifras: [
      {
        nombre: 'Orden de sus escrituras',
        valor: ejecucion.carrera === null ? valores.join(' → ') : SIN_VALOR,
        categoria: 'norma',
      },
    ],
    partes: [idInicial(lugar)],
    relaciones:
      ejecucion.carrera === null
        ? [{ tipo: 'apunta', hacia: ultima, explicacion: 'Es la última escritura de su orden, por ahora.' }]
        : [],
  };
}

/** Lo que tiene que cumplir la fila. RC11 no pide que cuadre con todo lo que se lee: por ahí se aparta la norma. */
const LO_QUE_RESPETA = {
  cpp: 'el orden de cada hilo y el de las escrituras `seq_cst`: quien todavía no ve una va delante de ella. Haber leído de una escritura que no es `seq_cst` solo cuenta si sincroniza a los dos hilos, o si pasa entre dos vallas `seq_cst`.',
  norma: 'el orden de cada hilo y todo lo que se ha leído.',
} as const;

function examinarFila(estado: Estado): PiezaViva | null {
  if (!tieneFila(estado)) return null;
  const fila =
    estado.ejecucion.carrera === null ? filaSeqCst(estado.regla, estado.programa, estado.ejecucion) : [];
  return {
    id: 'fila-seq-cst',
    padre: null,
    nombre: 'La fila de las `seq_cst`',
    valor: fila.length === 0 ? 'Vacía' : fila.map((id) => conMayuscula(nombrar(id).slice(3))).join(' → '),
    explicacion: `Todas las operaciones \`seq_cst\` caben en una sola fila que respeta ${LO_QUE_RESPETA[estado.regla === 'norma' ? 'norma' : 'cpp']} Puede haber varias filas válidas, y esta es una.`,
    partes: [],
    relaciones: [],
  };
}

/** Qué da cada regla para un final; vacío si el programa es demasiado grande para mirarlas todas. */
function quienLoDa(programa: Programa, final: string): readonly Cifra[] {
  const cifras = REGLAS.map((regla) => ({ regla, tabla: explorar(programa, regla) }));
  if (cifras.some(({ tabla }) => tabla === null)) return [];
  return cifras.map(({ regla, tabla }) => ({
    nombre: SEGUN_LA_REGLA[regla],
    valor: (tabla?.finales.includes(final) ?? false) ? 'puede salir' : 'no sale nunca',
    categoria: regla === 'cpp' || regla === 'norma' ? 'norma' : 'abi',
  }));
}

type Situacion = 'ha-salido' | 'posible' | 'descartado' | 'prohibido';

function situacionDe(
  estado: Estado,
  final: string,
): { readonly situacion: Situacion; readonly faltan: number } {
  const { programa, regla, ejecucion } = estado;
  const tabla = explorar(programa, regla);
  const faltan = tabla?.desde(ejecucion)?.get(final)?.pasos;
  // Dando vueltas ya se está en ese final, pero el hilo todavía puede salir del bucle.
  const puedeSeguir = faltan === 0 && pasosPosibles(programa, regla, ejecucion).length > 0;
  if (faltan === 0 && !puedeSeguir) return { situacion: 'ha-salido', faltan };
  if (faltan !== undefined) return { situacion: 'posible', faltan };
  return { situacion: (tabla?.finales.includes(final) ?? false) ? 'descartado' : 'prohibido', faltan: 0 };
}

const VALOR_DE_FINAL = {
  'ha-salido': 'Es lo que ha salido',
  posible: 'Puede salir todavía',
  descartado: 'Ya no puede salir',
  prohibido: 'No puede salir nunca',
} as const satisfies Record<Situacion, string>;

/** Qué se interpone en el camino de un final que los órdenes prohíben. */
function porQueNoSale({ programa, regla }: Estado, final: string): string {
  if (final === CARRERA && !esDelLenguaje(regla)) {
    return 'Las carreras de datos son cosa del lenguaje. Con esta regla, cualquier acceso devuelve algún valor.';
  }
  const quien = regla === 'cpp' ? 'Con los órdenes elegidos' : SEGUN_LA_REGLA[regla];
  const base = `${quien} no puede salir. Con todas las operaciones en \`relaxed\`, C++ sí dejaría que saliera.`;
  const tope = loQueImpide(programa, regla, final);
  const instruccion = programa.hilos[(tope?.hilo ?? 0) - 1]?.[(tope?.linea ?? 0) - 1];
  if (tope === null || instruccion === undefined) return base;
  const { motivo, con, valor } = tope;
  const linea = `Por el camino más corto, ${nombrar(idDeLinea(tope.hilo, tope.linea))}`;
  if (motivo.clase === 'ya-ordenada') {
    const aviso = motivo.aviso === null ? '' : `: ${comoLeConsta(motivo.por, motivo.aviso)}`;
    return `${base} ${linea} chocaría con ${nombrar(motivo.por)}, pero aquí esa ya ha ocurrido${aviso}.`;
  }
  const accion = enInfinitivo(instruccion.tipo === 'guardar', con ?? '', valor);
  const donde = `\`${lugarDe(instruccion) ?? ''}\``;
  return `${base} ${linea} tendría que ${accion} en ${donde}. ${explicarMotivo(regla, motivo)}`;
}

function explicarFinal(estado: Estado, final: string, situacion: Situacion, faltan: number): string {
  switch (situacion) {
    case 'ha-salido':
      return final === CARRERA
        ? 'La historia ha topado con una carrera de datos, y ahí se acaba.'
        : 'Esta historia ha acabado así.';
    case 'posible':
      if (faltan === 0) {
        return 'Basta con no leer nunca otra cosa que lo último: con ese valor no se sale, y ya nadie lo va a cambiar.';
      }
      return `Desde aquí se llega en ${faltan === 1 ? 'un paso' : `${faltan} pasos`}, como poco.`;
    case 'descartado':
      return 'El programa puede acabar así, pero no después de lo que ya ha pasado en esta historia.';
    case 'prohibido':
      return porQueNoSale(estado, final);
  }
}

function examinarFinal(estado: Estado, id: IdPieza): PiezaViva | null {
  const final = finalesALaVista(estado).find((uno) => idDeFinal(uno) === id);
  if (final === undefined) return null;
  const { situacion, faltan } = situacionDe(estado, final);
  return {
    id,
    padre: 'finales',
    nombre: rotularFinal(final),
    valor: VALOR_DE_FINAL[situacion],
    explicacion: explicarFinal(estado, final, situacion, faltan),
    cifras: quienLoDa(estado.programa, final),
    partes: [],
    relaciones: [],
  };
}

/**
 * Dos hilos que leen y después escriben sin nada que ordene las dos cosas: es la forma de LB, donde ARMv8 da
 * algún final que la mesa no enseña.
 */
function puedeFaltarAlguno({ programa, regla }: Estado): boolean {
  const seAdelanta = (lineas: readonly Instruccion[]): boolean => {
    const lectura = lineas.findIndex((una) => una.tipo !== 'guardar' && !adquiere(ordenDe(programa, una)));
    return (
      lectura !== -1 &&
      lineas.slice(lectura + 1).some((una) => una.tipo === 'guardar' && !libera(ordenDe(programa, una)))
    );
  };
  return regla === 'armv8' && programa.hilos.filter(seAdelanta).length > 1;
}

function examinarFinales(estado: Estado): PiezaViva {
  const { programa, regla, ejecucion } = estado;
  const todos = finalesALaVista(estado);
  const quedan = todos.filter((final) => situacionDe(estado, final).situacion === 'posible').length;
  const haAcabado = pasosPosibles(programa, regla, ejecucion).length === 0;
  const valor = (): string => {
    if (haAcabado) return decirFinal(desenlace(programa, ejecucion));
    if (todos.length === 0) return 'Son demasiadas historias para mirarlas todas';
    return quedan === 1 ? 'Solo queda uno posible' : `Quedan ${quedan} posibles de ${todos.length}`;
  };
  return {
    id: 'finales',
    padre: null,
    nombre: 'Cómo puede acabar',
    valor: valor(),
    explicacion: `Salen de recorrer todas las historias del programa. Cada paso descarta algunos finales, y cambiar el orden de una operación puede prohibir otros para siempre.${
      puedeFaltarAlguno(estado)
        ? ' ARMv8 puede dar además algún final en el que una lectura espera a una escritura posterior. Esta mesa no los enseña.'
        : ''
    }`,
    partes: todos.map(idDeFinal),
    relaciones: [],
  };
}

function examinarCarrera({ ejecucion }: Estado): PiezaViva | null {
  const { carrera } = ejecucion;
  if (carrera === null) return null;
  const enlace = (hacia: IdEvento): RelacionViva => ({
    tipo: 'describe',
    hacia,
    explicacion: `Es uno de los dos accesos a \`${carrera.variable}\` que nada ordena.`,
  });
  return {
    id: 'carrera',
    padre: null,
    nombre: 'Carrera de datos',
    valor: `Entre ${nombrar(carrera.primera)} y ${nombrar(carrera.segunda)}`,
    explicacion:
      'Dos hilos tocan la misma variable normal, al menos uno escribe y ninguno de los dos accesos ocurre antes que el otro. C++ no dice nada de lo que hace un programa así, ni siquiera de lo que hizo antes de llegar aquí.',
    categoria: 'norma',
    cita: { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '[intro.races] 21, p. 88' },
    partes: [],
    relaciones: [enlace(carrera.primera), enlace(carrera.segunda)],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'finales') return examinarFinales(estado);
  if (id === 'fila-seq-cst') return examinarFila(estado);
  if (id === 'carrera') return examinarCarrera(estado);
  if (id.startsWith('finales/')) return examinarFinal(estado, id);
  const deHilo = /^hilo-([1-9]\d*)(?:\/(linea|registro|sabe)-([a-z0-9]+))?$/u.exec(id);
  if (deHilo !== null) {
    const [, numero, parte, cual = ''] = deHilo;
    const hilo = Number(numero);
    if (parte === undefined) return examinarHilo(estado, hilo);
    if (parte === 'linea') return examinarLinea(estado, hilo, Number(cual));
    return parte === 'sabe' ? examinarLoQueSabe(estado, hilo, cual) : examinarRegistro(estado, hilo, cual);
  }
  const [, lugar = '', inicial] = /^variable-([a-z0-9]+)(\/inicial)?$/u.exec(id) ?? [];
  return inicial === undefined ? examinarLugar(estado, lugar) : examinarInicial(estado, lugar);
}
