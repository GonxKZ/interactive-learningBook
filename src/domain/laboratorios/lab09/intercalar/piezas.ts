/**
 * Las piezas de la mesa `intercalar`: hilos con sus líneas y registros, variables con sus escrituras, la
 * fila de las `seq_cst`, los finales que todavía pueden salir y, si la hay, la carrera.
 */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { CARRERA, desenlace, haTerminado, opcionesDe, pasosPosibles } from './ejecucion.ts';
import { compararFinales, explorar, type Tabla } from './exploracion.ts';
import {
  buscarEvento,
  escribe,
  idDeLinea,
  idInicial,
  lee,
  todosLosEventos,
  type Evento,
  type IdEvento,
} from './grafo.ts';
import { esDelLenguaje, filaSeqCst, REGLAS, type Regla } from './ordenes.ts';
import {
  codigo,
  lugarDe,
  ordenDe,
  registrosDe,
  relajado,
  type Instruccion,
  type Orden,
  type Programa,
} from './programa.ts';
import { conMayuscula, enumerar, explicarMotivo, nombrar, NOMBRES_DE_REGLA, rotularFinal } from './textos.ts';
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
 * Los finales que se enseñan: los que puede dar el programa y los que daría con todo en `relaxed`. Así se
 * ve qué prohíben los órdenes elegidos. Vacío si hay demasiadas historias para mirarlas todas.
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
        return 'Esta valla convierte en `acquire` las lecturas atómicas que el hilo ha hecho antes.';
      case 'release':
        return 'Esta valla convierte en `release` las escrituras atómicas que el hilo haga después.';
      case 'acq_rel':
      case 'relaxed':
        return 'Esta valla convierte en `acquire` las lecturas atómicas de antes y en `release` las escrituras de después. No impide que una lectura de después devuelva un valor viejo.';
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

/** Qué podría hacer ahora la línea que toca, y por qué no lo demás. */
function loQuePuedeHacer(
  { programa, regla, ejecucion }: Estado,
  hilo: number,
  instruccion: Instruccion,
): string {
  const opciones = opcionesDe(programa, regla, ejecucion, hilo);
  const lugar = lugarDe(instruccion);
  if (lugar === null || opciones.some(({ paso }) => paso.con === null)) return '';
  const verbo = instruccion.tipo === 'guardar' || instruccion.tipo === 'desbloquear' ? 'escribir' : 'leer';
  const posibles = opciones.filter(({ motivo }) => motivo === null);
  const frases = opciones.flatMap(({ paso, valor, motivo }) =>
    motivo === null || paso.con === null
      ? []
      : [
          verbo === 'leer'
            ? `No puede leer el ${valor ?? 0} de ${nombrar(paso.con)}. ${explicarMotivo(regla, motivo)}`
            : `No puede escribir justo detrás de ${nombrar(paso.con)}. ${explicarMotivo(regla, motivo)}`,
        ],
  );
  const puede =
    posibles.length === 0
      ? `Está esperando a que cambie \`${lugar}\`.`
      : verbo === 'escribir'
        ? posibles.length === 1
          ? ''
          : `Su escritura puede quedar en ${posibles.length} sitios del orden de \`${lugar}\`.`
        : `Puede leer ${enumerar(
            posibles.map(({ paso, valor }) => `el ${valor ?? 0} de ${nombrar(paso.con ?? '')}`),
            'o',
          )}.`;
  return [puede, ...frases].filter((frase) => frase !== '').join(' ');
}

/** «hilo 1 hasta la línea 2; hilo 3, línea 1»: lo que ocurre antes que un suceso en los otros hilos. */
function quienOcurreAntes({ reloj, hilo }: Evento): string {
  const partes = reloj.flatMap((linea, posicion) =>
    linea === 0 || posicion === hilo - 1 ? [] : [`hilo ${posicion + 1} hasta la línea ${linea}`],
  );
  return partes.length === 0 ? 'nada de otros hilos' : partes.join('; ');
}

const relacion = (
  tipo: RelacionViva['tipo'],
  matiz: string,
  hacia: IdPieza,
  explicacion: string,
): RelacionViva => ({ tipo, matiz, hacia, explicacion });

/** Los vínculos del grafo que salen de un suceso. */
function relacionesDe({ ejecucion }: Estado, evento: Evento): readonly RelacionViva[] {
  const eventos = todosLosEventos(ejecucion);
  const { carrera } = ejecucion;
  const orden = ejecucion.modificaciones[evento.variable ?? ''] ?? [];
  const siguienteEn = orden[orden.indexOf(escribe(evento) ? evento.id : (evento.fuente ?? '')) + 1];
  const enElHilo = ejecucion.hilos[evento.hilo - 1]?.eventos.find(({ linea }) => linea > evento.linea);
  const variable = `\`${evento.variable ?? ''}\``;
  const rivales =
    carrera === null
      ? []
      : [
          [carrera.primera, carrera.segunda],
          [carrera.segunda, carrera.primera],
        ].flatMap(([una, otra]) => (una === evento.id && otra !== undefined ? [otra] : []));
  return [
    ...(enElHilo === undefined
      ? []
      : [
          relacion(
            'precede',
            'antes-en-el-programa',
            enElHilo.id,
            `Las dos son del hilo ${evento.hilo}, y en ese orden las escribió quien hizo el programa.`,
          ),
        ]),
    ...eventos
      .filter(({ fuente }) => fuente === evento.id)
      .map((lector) =>
        relacion(
          'alimenta',
          'lee-de',
          lector.id,
          `Le entrega el ${evento.escrito ?? 0} que hay en ${variable}.`,
        ),
      ),
    ...eventos
      .filter(({ sincronizaCon }) => sincronizaCon.includes(evento.id))
      .map((otro) =>
        relacion(
          'precede',
          'se-sincroniza-con',
          otro.id,
          `Lo que el hilo ${evento.hilo} había hecho hasta aquí ocurre antes que lo que hace después el hilo ${otro.hilo}.`,
        ),
      ),
    ...(siguienteEn === undefined || siguienteEn === evento.id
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
    ...rivales.map((otra) =>
      relacion(
        'compite',
        'en-carrera-con',
        otra,
        `Tocan ${variable}, una de las dos escribe y nada las ordena.`,
      ),
    ),
  ];
}

const enLasMaquinas = (programa: Programa, instruccion: Instruccion): readonly Cifra[] =>
  (['x86', 'armv8'] as const).map((maquina) => ({
    nombre: `En ${NOMBRES_DE_REGLA[maquina]}`,
    valor: `\`${instruccionEn(maquina, programa, instruccion) ?? ''}\``,
    categoria: 'implementacion',
    matiz: 'con Clang 21 y `-O2`',
  }));

function valorDeLaLinea(estado: Estado, hilo: number, linea: number, evento: Evento | undefined): string {
  const { siguiente = 0 } = estado.ejecucion.hilos[hilo - 1] ?? {};
  if (evento === undefined) {
    if (linea <= siguiente) return 'Saltada';
    if (estado.ejecucion.carrera !== null) return 'No llega a hacerse';
    return linea === siguiente + 1 ? 'Le toca' : 'Pendiente';
  }
  if (estado.ejecucion.carrera !== null) return SIN_VALOR;
  if (evento.clase === 'valla') return 'Pasada';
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
    leToca ? loQuePuedeHacer(estado, hilo, instruccion) : '',
  ];
  return {
    id,
    padre: `hilo-${hilo}`,
    nombre: `Línea ${linea} del hilo ${hilo}`,
    valor: valorDeLaLinea(estado, hilo, linea, evento),
    explicacion: explicacion.filter((frase) => frase !== '').join(' '),
    cifras: [
      ...(evento === undefined || !esDelLenguaje(estado.regla)
        ? []
        : [
            { nombre: 'Ocurre antes que ella', valor: quienOcurreAntes(evento), categoria: 'norma' as const },
          ]),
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
  const hechas = `${suyo.siguiente} de ${lineas.length} líneas`;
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

function examinarInicial(estado: Estado, lugar: string): PiezaViva | null {
  const evento = estado.ejecucion.iniciales.find(({ variable }) => variable === lugar);
  if (evento === undefined) return null;
  return {
    id: evento.id,
    padre: `variable-${lugar}`,
    nombre: `Valor inicial de \`${lugar}\``,
    valor: String(evento.escrito ?? 0),
    explicacion: 'Se escribe antes de que arranquen los hilos, así que ocurre antes que todo lo demás.',
    partes: [],
    relaciones: relacionesDe(estado, evento),
  };
}

function examinarLugar(estado: Estado, lugar: string): PiezaViva | null {
  const { programa, ejecucion } = estado;
  if (!lugaresDe(programa).includes(lugar)) return null;
  const esCerrojo = (programa.cerrojos ?? []).includes(lugar);
  const atomica = programa.variables.some(({ nombre, atomica: suya }) => nombre === lugar && suya);
  const orden = ejecucion.modificaciones[lugar] ?? [];
  const valores = orden.map((id) => buscarEvento(ejecucion, id)?.escrito ?? 0);
  const ultimo = valores.at(-1) ?? 0;
  const ultima = orden.at(-1) ?? idInicial(lugar);
  const valor = (): string => {
    if (ejecucion.carrera !== null) return SIN_VALOR;
    if (esCerrojo) return ultimo === 0 ? 'Libre' : 'Echado';
    return String(ultimo);
  };
  const clase = esCerrojo
    ? 'Un `mutex`. Solo un hilo puede tenerlo, y soltarlo se sincroniza con quien lo toma después.'
    : atomica
      ? 'Una variable atómica. Todos los hilos ven sus escrituras en el mismo orden, aunque no a la vez.'
      : 'Una variable normal. Solo es segura si algo ordena los accesos de los distintos hilos.';
  return {
    id: `variable-${lugar}`,
    padre: null,
    nombre: esCerrojo ? `Cerrojo \`${lugar}\`` : `Variable \`${lugar}\``,
    valor: valor(),
    explicacion: clase,
    cifras: [
      {
        nombre: 'Orden de sus escrituras',
        valor: ejecucion.carrera === null ? valores.join(' → ') : SIN_VALOR,
        categoria: 'norma',
      },
    ],
    partes: [idInicial(lugar)],
    relaciones: [
      { tipo: 'apunta', hacia: ultima, explicacion: 'Es la última escritura de su orden, por ahora.' },
    ],
  };
}

function examinarFila(estado: Estado): PiezaViva | null {
  if (!tieneFila(estado)) return null;
  const fila = estado.ejecucion.carrera === null ? filaSeqCst(estado.ejecucion) : [];
  return {
    id: 'fila-seq-cst',
    padre: null,
    nombre: 'La fila de las `seq_cst`',
    valor: fila.length === 0 ? 'Vacía' : fila.map((id) => conMayuscula(nombrar(id).slice(3))).join(' → '),
    explicacion:
      'Todas las operaciones `seq_cst` caben en una sola fila que respeta el orden de cada hilo y lo que se ha leído. Puede haber varias filas válidas, y esta es una.',
    partes: [],
    relaciones: [],
  };
}

/** Qué da cada regla para un final; vacío si el programa es demasiado grande para mirarlas todas. */
function quienLoDa(programa: Programa, final: string): readonly Cifra[] {
  const cifras = REGLAS.map((regla) => ({ regla, tabla: explorar(programa, regla) }));
  if (cifras.some(({ tabla }) => tabla === null)) return [];
  return cifras.map(({ regla, tabla }) => ({
    nombre: NOMBRE_EN_LISTA[regla],
    valor: (tabla?.finales.includes(final) ?? false) ? 'puede salir' : 'no sale nunca',
    categoria: regla === 'cpp' || regla === 'norma' ? 'norma' : 'abi',
  }));
}

const NOMBRE_EN_LISTA: Readonly<Record<Regla, string>> = {
  cpp: 'En C++ (RC11)',
  norma: 'Con la letra de la norma',
  sc: 'Intercalando línea a línea',
  x86: 'En x86-64',
  armv8: 'En ARMv8',
};

type Situacion = 'ha-salido' | 'posible' | 'descartado' | 'prohibido';

function situacionDe(
  estado: Estado,
  final: string,
): { readonly situacion: Situacion; readonly faltan: number } {
  const { programa, regla, ejecucion } = estado;
  const tabla = explorar(programa, regla);
  const faltan = tabla?.desde(ejecucion)?.get(final)?.pasos;
  if (faltan === 0) return { situacion: 'ha-salido', faltan };
  if (faltan !== undefined) return { situacion: 'posible', faltan };
  return { situacion: (tabla?.finales.includes(final) ?? false) ? 'descartado' : 'prohibido', faltan: 0 };
}

const VALOR_DE_FINAL = {
  'ha-salido': 'Es el que ha salido',
  posible: 'Puede salir todavía',
  descartado: 'Ya no puede salir',
  prohibido: 'No puede salir nunca',
} as const satisfies Record<Situacion, string>;

function explicarFinal({ regla }: Estado, final: string, situacion: Situacion, faltan: number): string {
  const deQuien =
    regla === 'cpp'
      ? 'Los órdenes elegidos lo impiden'
      : `${conMayuscula(NOMBRES_DE_REGLA[regla])} lo impide`;
  switch (situacion) {
    case 'ha-salido':
      return final === CARRERA
        ? 'La historia ha topado con una carrera de datos, y ahí se acaba.'
        : 'Esta historia ha acabado así.';
    case 'posible':
      return `Desde aquí se llega en ${faltan === 1 ? 'un paso' : `${faltan} pasos`}, como poco.`;
    case 'descartado':
      return 'El programa puede acabar así, pero no después de lo que ya ha pasado en esta historia.';
    case 'prohibido':
      return `${deQuien}. Con todas las operaciones en \`relaxed\`, C++ sí dejaría que saliera.`;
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

function examinarFinales(estado: Estado): PiezaViva {
  const { programa, regla, ejecucion } = estado;
  const todos = finalesALaVista(estado);
  const quedan = todos.filter((final) => situacionDe(estado, final).situacion === 'posible').length;
  const haAcabado = pasosPosibles(programa, regla, ejecucion).length === 0;
  const valor = (): string => {
    if (haAcabado) return `Ha salido ${rotularFinal(desenlace(programa, ejecucion))}`;
    if (todos.length === 0) return 'Son demasiadas historias para mirarlas todas';
    return quedan === 1 ? 'Solo queda uno posible' : `Quedan ${quedan} posibles de ${todos.length}`;
  };
  return {
    id: 'finales',
    padre: null,
    nombre: 'Cómo puede acabar',
    valor: valor(),
    explicacion:
      'Salen de recorrer todas las historias del programa. Cada paso descarta algunos finales, y cambiar el orden de una operación puede prohibir otros para siempre.',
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
  const deHilo = /^hilo-([1-9]\d*)(?:\/(linea|registro)-([a-z0-9]+))?$/u.exec(id);
  if (deHilo !== null) {
    const [, numero, parte, cual = ''] = deHilo;
    const hilo = Number(numero);
    if (parte === undefined) return examinarHilo(estado, hilo);
    return parte === 'linea'
      ? examinarLinea(estado, hilo, Number(cual))
      : examinarRegistro(estado, hilo, cual);
  }
  const [, lugar = '', inicial] = /^variable-([a-z0-9]+)(\/inicial)?$/u.exec(id) ?? [];
  return inicial === undefined ? examinarLugar(estado, lugar) : examinarInicial(estado, lugar);
}
