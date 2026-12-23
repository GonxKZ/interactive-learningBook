/** Las piezas de la mesa `prediccion`: la tira, el programa, la apuesta y todo lo que recuerda el predictor. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { escritor, numeroEscrito } from '../../../texto/numeros.ts';
import { contar, hexadecimal } from '../comun/textos.ts';
import { alEmpezar, contadorEn, dice, ultimos } from './predictores.ts';
import { NOMBRE_DEL_PREDICTOR, historiaEnLetras, opinion } from './relato.ts';
import type {
  Apuesta,
  ClaseDeSalto,
  CuentaDeSitio,
  EstadoDePrediccion,
  Lectura,
  TipoDePredictor,
} from './tipos.ts';

export const PIEZAS_FIJAS = ['tira', 'programa', 'apuesta', 'cuentas'] as const;

/** Primero qué es y luego por qué está ahí. */
const juntar = (queEs: string, porQue: string): string => `${queEs} ${porQue}`;

/** Con más contadores que estos solo se enseñan los que ya se han usado. */
const CONTADORES_A_LA_VISTA = 64;
const SALTOS_A_LA_VISTA = 48;

const usaTabla = ({ predictor: { tipo } }: EstadoDePrediccion): boolean =>
  tipo === 'un-bit' || tipo === 'dos-bits' || tipo === 'gshare' || tipo === 'tage';
const bitsDeHistoria = ({
  predictor: { tipo, bitsDeHistoria: bits, historias },
}: EstadoDePrediccion): number =>
  tipo === 'gshare' ? bits : tipo === 'tage' ? Math.max(0, ...historias) : 0;
const hayDestinos = ({ sitios }: EstadoDePrediccion): boolean =>
  sitios.some(({ clase }) => clase !== 'condicional' && clase !== 'llamada');

export function piezasDe(estado: EstadoDePrediccion): readonly string[] {
  return [
    ...PIEZAS_FIJAS,
    ...(usaTabla(estado) ? ['contadores'] : []),
    ...(bitsDeHistoria(estado) > 0 ? ['historia'] : []),
    ...estado.recuerdos.tablas.map((_, orden) => `tabla-${String(orden + 1)}`),
    ...(hayDestinos(estado) ? ['pila', 'destinos'] : []),
  ];
}

export const idDeLectura = ({ tabla, entrada }: Pick<Lectura, 'tabla' | 'entrada'>): string =>
  tabla === 0 ? `contador-${String(entrada)}` : `tabla-${String(tabla)}/${String(entrada)}`;

/** Los contadores que se enseñan: todos si caben, y si no, los que han cambiado y el que se está leyendo. */
function contadoresVisibles({ predictor, recuerdos, apuesta }: EstadoDePrediccion): readonly number[] {
  const { contadores } = predictor;
  const inicial = alEmpezar(predictor);
  const todos = Array.from({ length: contadores }, (_, entrada) => entrada);
  if (contadores <= CONTADORES_A_LA_VISTA) return todos;
  const leido = apuesta?.lecturas[0]?.entrada;
  return todos.filter((entrada) => entrada === leido || contadorEn(recuerdos, entrada) !== inicial);
}

const cuentasDe = (estado: EstadoDePrediccion): CuentaDeSitio =>
  estado.cuentas.reduce(
    (total, { veces, tomadas, fallos }) => ({
      veces: total.veces + veces,
      tomadas: total.tomadas + tomadas,
      fallos: total.fallos + fallos,
    }),
    { veces: 0, tomadas: 0, fallos: 0 },
  );

export const fallosDe = (estado: EstadoDePrediccion): number => cuentasDe(estado).fallos;
export const apostadosDe = (estado: EstadoDePrediccion): number => cuentasDe(estado).veces;

const conUnDecimal = escritor({ maximumFractionDigits: 1 });
const porCiento = (parte: number, total: number): string => `${conUnDecimal((100 * parte) / total)} %`;

function pasados({ resueltos, tira }: EstadoDePrediccion): readonly number[] {
  const hasta = Math.min(resueltos.length + 1, tira.length);
  const desde = Math.max(hasta - SALTOS_A_LA_VISTA, 0);
  return Array.from({ length: hasta - desde }, (_, orden) => desde + orden);
}

function examinarSalto(estado: EstadoDePrediccion, numero: number): PiezaViva | null {
  const { resueltos, tira, sitios, configuracion } = estado;
  if (numero < 0 || numero > resueltos.length || numero >= tira.length) return null;
  const salto = tira[numero];
  const sitio = sitios[salto?.sitio ?? -1];
  if (salto === undefined || sitio === undefined) return null;
  const id = `salto-${String(numero + 1)}`;
  const nombre = `Salto ${String(numero + 1)}: ${sitio.texto}`;
  const delPrograma: RelacionViva = {
    tipo: 'describe',
    hacia: `sitio-${String(salto.sitio)}`,
    explicacion: 'Es una de las veces que se ejecuta esta instrucción.',
  };
  const comun = { id, padre: 'tira', nombre, partes: [], relaciones: [delPrograma] } as const;
  if (numero === resueltos.length)
    return {
      ...comun,
      valor: 'Todavía no se sabe',
      explicacion: juntar(
        'El salto que toca ahora. El núcleo ya necesita saber qué instrucción va detrás.',
        'El resultado se conocerá dentro de varios ciclos, y parar hasta entonces costaría esos ciclos en cada salto.',
      ),
    };
  const resuelto = resueltos[numero] ?? null;
  const hecho = salto.tomado ? 'Se toma' : 'No se toma';
  if (sitio.clase !== 'condicional')
    return {
      ...comun,
      valor:
        resuelto === null
          ? `Va a ${hexadecimal(salto.destino)}`
          : `Va a ${hexadecimal(salto.destino)}, ${resuelto.acierto ? 'acertado' : 'fallado'}`,
      explicacion: juntar(
        `Un salto que se toma siempre y va a ${hexadecimal(salto.destino)}.`,
        'Aquí no hay que acertar si salta. Hay que acertar adónde.',
      ),
    };
  return {
    ...comun,
    valor: `${hecho}, ${resuelto?.acierto === true ? 'acertado' : 'fallado'}`,
    explicacion: juntar(
      `${hecho}. El predictor había dicho que ${resuelto?.apostado === true ? 'sí' : 'no'}.`,
      resuelto?.acierto === true
        ? 'Las instrucciones que entraron detrás eran las buenas y no se ha perdido nada.'
        : `Las instrucciones que entraron detrás no servían. Tirarlas y volver a empezar cuesta ${contar(configuracion.ciclosPorFallo, 'ciclo', 'ciclos')}.`,
    ),
  };
}

/** De todo lo que se podría saber de un salto, lo que mira el predictor. */
function enQueSeFija(clase: ClaseDeSalto, tipo: TipoDePredictor): string {
  if (clase === 'llamada')
    return 'Salta siempre al mismo sitio, que va escrito en el programa, así que no hay nada que adivinar.';
  if (clase !== 'condicional')
    return 'Salta siempre. Lo que el predictor tiene que acertar es adónde, y no puede esperar a leer el registro.';
  if (tipo === 'se-toma' || tipo === 'no-se-toma') return 'Este predictor dice lo mismo de todos los saltos.';
  if (tipo === 'hacia-atras') return 'Este predictor solo mira si el destino queda detrás o delante.';
  return 'El predictor no mira los registros. Reconoce el salto por su dirección y con ella busca lo que ha aprendido.';
}

function examinarSitio(estado: EstadoDePrediccion, orden: number): PiezaViva | null {
  const sitio = estado.sitios[orden];
  const cuenta = estado.cuentas[orden];
  if (sitio === undefined || cuenta === undefined) return null;
  const { veces, tomadas, fallos } = cuenta;
  const queHace = {
    condicional: 'Compara dos registros y salta o sigue según lo que salga.',
    llamada: 'Salta a una función y guarda en un registro la dirección a la que hay que volver.',
    'llamada-indirecta':
      'Salta a la función que diga un registro y guarda la dirección a la que hay que volver.',
    vuelta: 'Vuelve de una función a la dirección que guardó la llamada.',
    indirecto: 'Salta a la dirección que hay en un registro.',
  }[sitio.clase];
  return {
    id: `sitio-${String(orden)}`,
    padre: 'programa',
    nombre: `Salto de ${hexadecimal(sitio.pc)}: ${sitio.texto}`,
    valor:
      sitio.clase === 'llamada'
        ? 'No hace falta apostar'
        : veces === 0
          ? 'Aún no ha pasado'
          : `${contar(fallos, 'fallo', 'fallos')} en ${contar(veces, 'vez', 'veces')}`,
    explicacion: juntar(queHace, enQueSeFija(sitio.clase, estado.configuracion.predictor.tipo)),
    partes: [],
    relaciones: [],
    cifras:
      sitio.clase === 'condicional' && veces > 0
        ? [{ nombre: 'Veces que se ha tomado', valor: String(tomadas), categoria: 'ilustracion' }]
        : [],
  };
}

const POR_QUE_APUESTA =
  'Buscar la instrucción siguiente no puede esperar a que se resuelva el salto. Si la apuesta sale bien, no se pierde ni un ciclo.';

function examinarApuesta(estado: EstadoDePrediccion): PiezaViva {
  const { apuesta, predictor } = estado;
  const base = {
    id: 'apuesta',
    padre: null,
    nombre: 'La apuesta',
    termino: 'prediccion-de-saltos',
    ingles: 'branch prediction',
    explicacion: juntar(
      `Lo que dice el predictor antes de saber qué hará el salto. ${NOMBRE_DEL_PREDICTOR[predictor.tipo]}.`,
      POR_QUE_APUESTA,
    ),
    partes: [],
  } as const;
  if (apuesta === null) return { ...base, valor: ultimaApuesta(estado), relaciones: [] };
  return { ...base, valor: valorDeLaApuesta(apuesta), relaciones: relacionesDeLaApuesta(estado, apuesta) };
}

/** Entre salto y salto, lo que pasó con la última. */
function ultimaApuesta({ resueltos, tira, sitios }: EstadoDePrediccion): string {
  const ultimo = resueltos.at(-1) ?? null;
  if (ultimo === null) return 'Sin hacer';
  const clase = sitios[tira[resueltos.length - 1]?.sitio ?? -1]?.clase;
  const dijo =
    clase === 'condicional'
      ? `La última fue que ${ultimo.apostado ? 'sí' : 'no'}`
      : 'La última fue un destino';
  return `${dijo}, y ${ultimo.acierto ? 'acertó' : 'falló'}`;
}

function valorDeLaApuesta({ quien, tomado, destino }: Apuesta): string {
  if (quien === 'nadie') return 'No sabe adónde irá';
  if (quien === 'pila' || quien === 'ultimo-destino') return `Irá a ${hexadecimal(destino ?? 0)}`;
  return tomado ? 'Salta' : 'No salta';
}

function relacionesDeLaApuesta(
  { predictor }: EstadoDePrediccion,
  { decide, suplente, quien }: Apuesta,
): readonly RelacionViva[] {
  if (quien === 'pila')
    return [{ tipo: 'copia', hacia: 'pila', explicacion: 'Es la dirección que había arriba en la pila.' }];
  if (quien === 'ultimo-destino')
    return [{ tipo: 'copia', hacia: 'destinos', explicacion: 'Es adonde fue este salto la última vez.' }];
  if (decide === null) return [];
  const suya: RelacionViva = {
    tipo: 'copia',
    hacia: idDeLectura(decide),
    explicacion: `Vale ${String(decide.contador)} y dice que ${dice(predictor, decide) ? 'sí' : 'no'}.`,
  };
  if (suplente === null) return [suya];
  return [
    suya,
    {
      tipo: 'compite',
      hacia: idDeLectura(suplente),
      explicacion: `Habría decidido si la otra no tuviera apuntado este caso. Dice que ${dice(predictor, suplente) ? 'sí' : 'no'}.`,
    },
  ];
}

function examinarContadores(estado: EstadoDePrediccion): PiezaViva {
  const { predictor } = estado;
  const { tipo, contadores } = predictor;
  const indice =
    tipo === 'gshare'
      ? 'Se elige uno mezclando la dirección del salto con los últimos resultados.'
      : 'A cada salto le toca uno según su dirección.';
  return {
    id: 'contadores',
    padre: null,
    nombre: tipo === 'tage' ? 'Tabla 0, sin etiquetas' : 'Tabla de contadores',
    ingles: 'pattern history table',
    termino: 'contador-saturado',
    valor: `${contar(contadores, 'contador', 'contadores')} de ${tipo === 'un-bit' ? 'un bit' : 'dos bits'}`,
    explicacion: juntar(
      `Una memoria pequeña con ${contar(contadores, 'contador', 'contadores')}. ${indice}`,
      'Los contadores no guardan de qué salto son. Si a dos saltos les toca el mismo, cada uno cambia lo que el otro ha aprendido.',
    ),
    partes: contadoresVisibles(estado).map((entrada) => `contador-${String(entrada)}`),
    relaciones: [],
  };
}

function examinarContador(estado: EstadoDePrediccion, entrada: number): PiezaViva | null {
  const { predictor, recuerdos, apuesta } = estado;
  if (!usaTabla(estado) || !contadoresVisibles(estado).includes(entrada)) return null;
  const valor = contadorEn(recuerdos, entrada);
  const unBit = predictor.tipo === 'un-bit';
  return {
    id: `contador-${String(entrada)}`,
    padre: 'contadores',
    nombre: `Contador ${String(entrada)}`,
    termino: 'contador-saturado',
    valor: `${String(valor)}: ${opinion(predictor, 0, valor)}`,
    explicacion: juntar(
      unBit
        ? 'Un bit que guarda lo que hizo el salto la última vez.'
        : 'Va de 0 a 3. Sube uno cuando el salto se toma y baja uno cuando no. Con 2 o 3 dice que sí.',
      unBit
        ? 'Una sola excepción basta para que cambie de opinión, y luego se equivoca otra vez al volver a lo normal.'
        : 'Cuando está en un extremo, hacen falta dos sorpresas seguidas para que cambie de opinión. Así la salida de un bucle no le hace olvidar las vueltas.',
    ),
    partes: [],
    relaciones:
      apuesta?.lecturas[0]?.entrada === entrada
        ? [
            {
              tipo: 'controla',
              hacia: 'apuesta',
              explicacion: 'Es el contador que le toca al salto de ahora.',
            },
          ]
        : [],
  };
}

function examinarHistoria(estado: EstadoDePrediccion): PiezaViva | null {
  const bits = bitsDeHistoria(estado);
  if (bits === 0) return null;
  const { recuerdos, predictor } = estado;
  return {
    id: 'historia',
    padre: null,
    nombre: 'La historia',
    ingles: 'global history register',
    termino: 'historia-de-saltos',
    valor: historiaEnLetras(ultimos(recuerdos.historia, bits), bits),
    explicacion: juntar(
      bits === 1
        ? 'El resultado del último salto, sea el que sea. S es que se tomó y N que no.'
        : `Los últimos ${String(bits)} resultados de todos los saltos, sean del que sean, con el más reciente a la derecha. S es que se tomó y N que no.`,
      'Lo que hace un salto depende a menudo de lo que han hecho los anteriores. Con esto el predictor puede notarlo.',
    ),
    partes: [],
    relaciones: [
      {
        tipo: 'controla',
        hacia: predictor.tipo === 'tage' ? 'tabla-1' : 'contadores',
        explicacion: 'Mezclada con la dirección del salto, decide qué entrada se lee.',
      },
    ],
  };
}

function examinarTabla(estado: EstadoDePrediccion, tabla: number): PiezaViva | null {
  const entradas = estado.recuerdos.tablas[tabla - 1];
  const longitud = estado.predictor.historias[tabla - 1];
  if (entradas === undefined || longitud === undefined) return null;
  const ocupadas = entradas.flatMap((guardada, entrada) => (guardada === null ? [] : [entrada]));
  return {
    id: `tabla-${String(tabla)}`,
    padre: null,
    nombre: `Tabla ${String(tabla)}`,
    valor: `${contar(ocupadas.length, 'entrada ocupada', 'entradas ocupadas')} de ${String(entradas.length)}`,
    explicacion: juntar(
      `Distingue los casos por ${longitud === 1 ? 'el último resultado' : `los últimos ${String(longitud)} resultados`} y guarda una etiqueta para reconocerlos.`,
      'Una historia larga ve más lejos, pero tarda más en aprender porque hay muchos más casos distintos. Con varias tablas, cada salto usa la que le hace falta.',
    ),
    partes: ocupadas.map((entrada) => `tabla-${String(tabla)}/${String(entrada)}`),
    relaciones: [
      {
        tipo: 'necesita',
        hacia: 'historia',
        explicacion: 'De ella salen el número de entrada y la etiqueta.',
      },
    ],
  };
}

function examinarEntrada(estado: EstadoDePrediccion, tabla: number, entrada: number): PiezaViva | null {
  const guardada = estado.recuerdos.tablas[tabla - 1]?.[entrada] ?? null;
  if (guardada === null) return null;
  const { etiqueta, contador, utilidad } = guardada;
  const { decide } = estado.apuesta ?? { decide: null };
  return {
    id: `tabla-${String(tabla)}/${String(entrada)}`,
    padre: `tabla-${String(tabla)}`,
    nombre: `Tabla ${String(tabla)}, entrada ${String(entrada)}`,
    valor: `${String(contador)}: ${opinion(estado.predictor, tabla, contador)}`,
    explicacion: juntar(
      'Un caso apuntado: qué suele hacer un salto después de unos resultados concretos. El contador va de 0 a 7 y desde 4 dice que sí.',
      'La etiqueta evita casi siempre que otro salto se crea que este contador es suyo.',
    ),
    partes: [],
    relaciones:
      decide?.tabla === tabla && decide.entrada === entrada
        ? [
            {
              tipo: 'controla',
              hacia: 'apuesta',
              explicacion: 'De las que reconocen el caso, es la que mira más atrás.',
            },
          ]
        : [],
    cifras: [
      { nombre: 'Etiqueta', valor: hexadecimal(etiqueta), categoria: 'ilustracion' },
      { nombre: 'Utilidad, de 0 a 3', valor: String(utilidad), categoria: 'ilustracion' },
    ],
  };
}

function examinarPila({ recuerdos: { pila }, predictor }: EstadoDePrediccion): PiezaViva {
  return {
    id: 'pila',
    padre: null,
    nombre: 'Pila de direcciones de vuelta',
    ingles: 'return address stack',
    termino: 'pila-de-direcciones-de-vuelta',
    valor:
      predictor.pila === 0
        ? 'No hay'
        : pila.length === 0
          ? 'Vacía'
          : `${String(pila.length)} de ${String(predictor.pila)}`,
    explicacion: juntar(
      'Cada llamada deja aquí la dirección de detrás, y cada vuelta se lleva la de arriba.',
      'Una función se llama desde muchos sitios, y su `ret` vuelve cada vez a uno distinto. Lo que hizo la última vez no sirve, pero la última llamada sin contestar sí.',
    ),
    partes: pila.map((_, orden) => `pila/${String(orden)}`),
    relaciones: [],
  };
}

function examinarGuardada({ recuerdos: { pila } }: EstadoDePrediccion, orden: number): PiezaViva | null {
  const direccion = pila[orden];
  if (direccion === undefined) return null;
  return {
    id: `pila/${String(orden)}`,
    padre: 'pila',
    nombre: `Dirección ${String(orden + 1)} de la pila`,
    valor: hexadecimal(direccion),
    explicacion: juntar(
      'La dirección de la instrucción que hay detrás de una llamada.',
      orden === pila.length - 1
        ? 'Es la de arriba, y la usará la próxima vuelta.'
        : 'Espera a que vuelvan las funciones que se llamaron después.',
    ),
    partes: [],
    relaciones: [],
  };
}

function examinarDestinos({ recuerdos: { destinos } }: EstadoDePrediccion): PiezaViva {
  return {
    id: 'destinos',
    padre: null,
    nombre: 'Últimos destinos',
    ingles: 'branch target buffer',
    termino: 'btb',
    valor:
      destinos.length === 0
        ? 'Ninguno todavía'
        : destinos.map(({ pc, destino }) => `${hexadecimal(pc)} fue a ${hexadecimal(destino)}`).join(', '),
    explicacion: juntar(
      'Adónde fue la última vez cada salto que lee su destino de un registro.',
      'Cuando no hay nada mejor, repetir el último destino acierta si el salto va siempre al mismo sitio.',
    ),
    partes: [],
    relaciones: [],
  };
}

function examinarCuentas(estado: EstadoDePrediccion): PiezaViva {
  const { veces, fallos } = cuentasDe(estado);
  const perdidos = fallos * estado.configuracion.ciclosPorFallo;
  const cifras: readonly Cifra[] =
    veces === 0
      ? []
      : [
          { nombre: 'Aciertos', valor: porCiento(veces - fallos, veces), categoria: 'ilustracion' },
          { nombre: 'Ciclos perdidos', valor: numeroEscrito(perdidos), categoria: 'ilustracion' },
        ];
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Las cuentas',
    termino: 'fallo-de-prediccion',
    valor:
      veces === 0
        ? 'Ninguna apuesta todavía'
        : `${contar(fallos, 'fallo', 'fallos')} en ${contar(veces, 'apuesta', 'apuestas')}`,
    explicacion: juntar(
      `Cuántas veces se ha equivocado el predictor. Cada fallo cuesta ${contar(estado.configuracion.ciclosPorFallo, 'ciclo', 'ciclos')}.`,
      'Hay un salto cada pocas instrucciones, y un núcleo hace varias por ciclo. Por eso unos pocos fallos de más ya se notan en el tiempo.',
    ),
    partes: [],
    relaciones: [],
    cifras,
  };
}

export function examinar(estado: EstadoDePrediccion, id: string): PiezaViva | null {
  switch (id) {
    case 'tira':
      return {
        id,
        padre: null,
        nombre: 'La tira de saltos',
        valor:
          estado.configuracion.tira.tipo === 'lector'
            ? contar(estado.resueltos.length, 'salto tuyo', 'saltos tuyos')
            : `${String(estado.resueltos.length)} de ${String(estado.tira.length)}`,
        explicacion: juntar(
          'Los saltos en el orden en que se ejecutan. Los que faltan no se ven, y el predictor tampoco los conoce.',
          'Un predictor no lee el programa. Solo ve pasar saltos y sus resultados.',
        ),
        partes: pasados(estado).map((numero) => `salto-${String(numero + 1)}`),
        relaciones: [],
      };
    case 'programa':
      return {
        id,
        padre: null,
        nombre: 'Los saltos del programa',
        valor: contar(estado.sitios.length, 'instrucción de salto', 'instrucciones de salto'),
        explicacion: juntar(
          'Las instrucciones que saltan. Cada una pasa por la tira tantas veces como se ejecuta.',
          'Mirando los fallos de cada una se ve cuál es la difícil.',
        ),
        partes: estado.sitios.map((_, orden) => `sitio-${String(orden)}`),
        relaciones: [],
      };
    case 'apuesta':
      return examinarApuesta(estado);
    case 'cuentas':
      return examinarCuentas(estado);
    case 'contadores':
      return usaTabla(estado) ? examinarContadores(estado) : null;
    case 'historia':
      return examinarHistoria(estado);
    case 'pila':
      return hayDestinos(estado) ? examinarPila(estado) : null;
    case 'destinos':
      return hayDestinos(estado) ? examinarDestinos(estado) : null;
    default:
      return conSuNombre(id, examinarParte(estado, id));
  }
}

/** Una pieza tiene un solo identificador: `contador-05` no es `contador-5`. */
const conSuNombre = (id: string, pieza: PiezaViva | null): PiezaViva | null =>
  pieza?.id === id ? pieza : null;

function examinarParte(estado: EstadoDePrediccion, id: string): PiezaViva | null {
  const partes = /^(salto|sitio|contador|tabla|pila)[-/](\d+)(?:\/(\d+))?$/u.exec(id);
  if (partes === null) return null;
  const [, clase, primero, segundo] = partes;
  const numero = Number(primero);
  if (segundo !== undefined)
    return clase === 'tabla' ? examinarEntrada(estado, numero, Number(segundo)) : null;
  switch (clase) {
    case 'salto':
      return examinarSalto(estado, numero - 1);
    case 'sitio':
      return examinarSitio(estado, numero);
    case 'contador':
      return examinarContador(estado, numero);
    case 'tabla':
      return examinarTabla(estado, numero);
    case 'pila':
      return examinarGuardada(estado, numero);
    case undefined:
    default:
      return null;
  }
}
