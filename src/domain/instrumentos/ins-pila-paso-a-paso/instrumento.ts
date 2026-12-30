import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { citarCodigo } from '../../texto/marcado.ts';
import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import { enBytes } from '../ins-paso-a-paso/ensamblar.ts';
import { ejecutar, encender, valorDe } from '../ins-paso-a-paso/maquina.ts';
import type { Paso, Zona } from '../ins-paso-a-paso/maquina.ts';
import { comoDireccion, deHex, enPocoSitio, enUtf8 } from '../ins-paso-a-paso/numeros.ts';
import { examinarComun, piezasDistintas, SE_DEVUELVEN } from '../ins-paso-a-paso/piezas.ts';
import type { Vista } from '../ins-paso-a-paso/piezas.ts';
import {
  comoSeLlama,
  funcionesDe,
  idDeLinea,
  lineaEn,
  prepararPrograma,
  registrosEnJuego,
  zonaDeCodigo,
} from '../ins-paso-a-paso/programa.ts';
import type { Funcion, Linea, Programa } from '../ins-paso-a-paso/programa.ts';
import { deFinal, legible, relatar } from '../ins-paso-a-paso/relato.ts';
import { marcoDe, palabraEn, RSP, seguir, zonaDeLaPila } from './marcos.ts';
import type { Contenido, Marco, Nota, Seguimiento } from './marcos.ts';
import { CUADRADOS, FACTORIAL, RESTA, SALUDA, SALUDA_CON_CANARIO } from './programas.ts';

export interface Configuracion {
  /** En ensamblador de x86-64, con la sintaxis de AT&T. */
  readonly programa: string;
  /** Lo que se le escribe al programa cuando lee. `\x41` es un byte escrito en hexadecimal. */
  readonly entrada: string;
  /** Deja que el programa pise una dirección de vuelta, para ver qué pasa. */
  readonly sinRed: boolean;
}

export interface Estado extends Vista, Seguimiento {
  readonly funciones: readonly Funcion[];
  readonly sinRed: boolean;
  /** La dirección más baja a la que ha llegado rsp. */
  readonly masHondo: number;
}

export interface Accion {
  readonly tipo: 'ejecutar';
}
export type Suceso =
  | {
      readonly tipo: 'ejecuta';
      readonly texto: string;
      readonly relato: string;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

/** Dónde acaba lo que se dibuja de la pila, y cuántos bytes son. */
export const TECHO = 0x7fff_ffff_e000;
const LARGO = 112;
const BASE = TECHO - LARGO;
/** Lo que hay por encima y no se dibuja. `lee` pide 4096 bytes como mucho, así que nunca se sale de ahí. */
const POR_ENCIMA = 4096;
/** Lo que ya hay en la pila cuando empieza el programa, por encima de rsp. */
const DEL_SISTEMA = 16;
const PRINCIPIO = TECHO - DEL_SISTEMA;
const BASE_DEL_HILO = 0x7fff_f7d8_0000;
/** Uno de los que ha dado un Ubuntu de verdad. El primer byte es siempre cero. */
const CANARIO = 0x59c5_2a14_e8b8_7400n;

const deEntrada = (texto: string): readonly number[] =>
  (texto.match(/\\x[\da-f]{2}|[^]/giu) ?? []).flatMap((trozo) =>
    trozo.length === 4 && trozo.startsWith('\\x') ? [Number.parseInt(trozo.slice(2), 16)] : enUtf8(trozo),
  );

/** Los que hacen falta para seguir una llamada. Los demás se usan, y no se enseñan. */
const A_LA_LARGA = new Set(['rax', 'rbx', 'rsp', 'rbp', 'rsi', 'rdi']);

const ceros = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, () => 0);
const zonasDe = (programa: Programa): readonly Zona[] => [
  zonaDeCodigo(programa),
  {
    id: 'pila',
    nombre: 'La pila',
    base: BASE,
    bytes: ceros(LARGO + POR_ENCIMA),
    escribir: true,
    ejecutar: false,
  },
  {
    id: 'hilo',
    nombre: 'Los datos del hilo',
    base: BASE_DEL_HILO,
    bytes: [...ceros(40), ...enBytes(CANARIO, 8)],
    escribir: true,
    ejecutar: false,
  },
];

/** Cuántas instrucciones se ven a la vez. Caben todas las de una función corta, y las largas se ven por partes. */
export const A_LA_VISTA = 5;
/** Lo que se ve del programa: la función en marcha y sus instrucciones, de cinco en cinco. */
export function aLaVista({ maquina, funciones, marcos }: Estado): Funcion {
  const toca = deHex(maquina.pc);
  const lugarEn = ({ lineas }: Funcion): number =>
    lineas.findIndex(({ direccion }) => BigInt(direccion) === toca);
  // Si se ha perdido, se enseña la función en la que debería estar.
  const funcion =
    funciones.find((una) => lugarEn(una) !== -1) ??
    funciones.find(({ nombre }) => nombre === marcos.at(-1)?.funcion);
  if (funcion === undefined) return { nombre: '', lineas: [] };
  const lugar = Math.max(0, lugarEn(funcion));
  const desde = lugar - (lugar % A_LA_VISTA);
  return { nombre: funcion.nombre, lineas: funcion.lineas.slice(desde, desde + A_LA_VISTA) };
}
/** Por su número: en un estado copiado, la misma línea es otro objeto. */
const seVe = (estado: Estado, { numero }: Linea): boolean =>
  aLaVista(estado).lineas.some((linea) => linea.numero === numero);

const cimaDe = ({ maquina }: Vista): number => Number(valorDe(maquina, RSP));
const enLaPila = (direccion: number): boolean => direccion >= BASE && direccion < TECHO;
/** Las direcciones de 8 en 8 que caen dentro de la pila, de la más alta a la más baja. */
const palabras = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: LARGO / 8 }, (_, lugar) => TECHO - 8 * (lugar + 1)).filter(
    (sitio) => sitio >= desde - (desde % 8) && sitio < hasta,
  );

/** Cada sitio de la pila se llama por lo que le falta para llegar al final. */
const idDePalabra = (direccion: number): string => `palabra-${(TECHO - direccion) / 8}`;
const direccionDePalabra = (numero: number): number => TECHO - 8 * numero;

/** Cuántas palabras de la pila se ven a la vez: el marco más grande de los programas, con lo que llama, son siete. */
export const PALABRAS_A_LA_VISTA = 7;
/**
 * La primera que se ve. La página baja hasta lo más hondo a lo que se ha llegado, para que lo que se suelta siga a la
 * vista, y sube lo justo para enseñar entero el marco en marcha.
 */
function primeraALaVista(estado: Estado): number {
  const numeroDe = (direccion: number): number => Math.ceil((TECHO - direccion) / 8);
  const bajando = (hasta: number): number => hasta - PALABRAS_A_LA_VISTA + 1;
  const cima = cimaDe(estado);
  const delMarco = numeroDe(estado.marcos.at(-1)?.techo ?? cima);
  return Math.max(1, bajando(numeroDe(cima)), Math.min(bajando(numeroDe(estado.masHondo)), delMarco));
}
function queSeVen(estado: Estado, sitios: readonly number[]): readonly string[] {
  const alta = direccionDePalabra(primeraALaVista(estado));
  return sitios.filter((sitio) => sitio <= alta && sitio > alta - 8 * PALABRAS_A_LA_VISTA).map(idDePalabra);
}

function deContenido(contenido: Contenido): readonly [string, string] {
  switch (contenido.tipo) {
    case 'vuelta':
      return [
        `vuelta de ${contenido.funcion}`,
        `La dirección a la que volverá \`${contenido.funcion}\` cuando termine. La apiló el \`call\`.`,
      ];
    case 'registro':
      return [
        `${contenido.registro} guardado`,
        SE_DEVUELVEN.has(contenido.registro)
          ? `El valor que tenía \`${contenido.registro}\` en la función que ha llamado. Hay que devolvérselo antes de volver.`
          : `Una copia de lo que había en \`${contenido.registro}\`. Quien la ha guardado puede recogerla en el registro que quiera.`,
      ];
    case 'canario':
      return ['canario', 'Un número al azar. Si al terminar ha cambiado, alguien ha escrito de más.'];
    case 'datos':
      return ['datos', 'Bytes que ha escrito el programa.'];
  }
}

function rotuloDe(nota: Nota | undefined, direccion: number, libre: boolean): readonly [string, string] {
  if (libre) {
    return [
      'libre',
      'Está por debajo de la cima. Lo que haya aquí ya no es de nadie y se puede escribir encima.',
    ];
  }
  if (nota === undefined) {
    return direccion >= PRINCIPIO
      ? [
          'del sistema',
          'Aquí deja Linux los argumentos y el entorno al arrancar. En esta máquina está a cero.',
        ]
      : ['sin usar', 'Está reservado, y todavía no se ha escrito nada.'];
  }
  const [rotulo, explicacion] = deContenido(nota.contenido);
  return nota.pisado ? [`${rotulo}, pisado`, `${explicacion} Le han escrito encima.`] : [rotulo, explicacion];
}

function dePalabra(estado: Estado, id: string): PiezaViva | null {
  const numero = Number(/^palabra-(\d+)$/u.exec(id)?.[1] ?? Number.NaN);
  const direccion = direccionDePalabra(numero);
  if (!enLaPila(direccion)) return null;
  const { maquina, marcos, notas, programa } = estado;
  const libre = direccion + 8 <= cimaDe(estado);
  const nota = notas.find((una) => una.direccion === direccion);
  const [rotulo, explicacion] = rotuloDe(nota, direccion, libre);
  const marco = libre ? null : marcoDe(marcos, direccion);
  const valor = palabraEn(maquina, direccion);
  const linea = lineaEn(programa, valor);
  const esVuelta = !libre && nota?.contenido.tipo === 'vuelta';
  const porDonde = esVuelta && linea !== null ? ` Se seguirá por \`${linea.texto}\`.` : '';
  return {
    id,
    padre: marco === null ? 'libre' : `marco-${marco.numero}`,
    nombre: `${comoDireccion(direccion)}, ${rotulo}`,
    valor: legible(valor),
    explicacion: `${explicacion}${porDonde}`,
    ...(esVuelta ? { termino: 'direccion-de-vuelta' } : {}),
    partes: Array.from({ length: 8 }, (_, lugar) => `byte-${numero}-${lugar}`),
    relaciones:
      esVuelta && linea !== null && seVe(estado, linea)
        ? [
            {
              tipo: 'apunta',
              hacia: idDeLinea(linea),
              explicacion: 'Por ahí seguirá el programa cuando la función vuelva.',
            },
          ]
        : [],
  };
}

function deByte({ maquina }: Estado, id: string): PiezaViva | null {
  const [, numero, lugar] = /^byte-(\d+)-([0-7])$/u.exec(id) ?? [];
  const direccion = direccionDePalabra(Number(numero)) + Number(lugar);
  const zona = zonaDeLaPila(maquina);
  const byte = zona?.bytes[direccion - zona.base];
  if (byte === undefined || !enLaPila(direccion)) return null;
  const frases = [
    `El byte que hay en ${comoDireccion(direccion)}.`,
    ...(lugar === '0' ? ['Es el de menos peso de los ocho.'] : []),
    ...(lugar === '7' ? ['Es el de más peso de los ocho.'] : []),
    ...(byte > 32 && byte < 127 ? [`Leído como texto es ${citarCodigo(String.fromCodePoint(byte))}.`] : []),
  ];
  return {
    id,
    padre: `palabra-${numero ?? ''}`,
    nombre: comoDireccion(direccion),
    valor: byte.toString(16).padStart(2, '0'),
    explicacion: frases.join(' '),
    termino: 'byte',
    partes: [],
    relaciones: [],
  };
}

const delMarco = (estado: Estado, marco: Marco): readonly number[] =>
  palabras(cimaDe(estado), TECHO).filter((sitio) => marcoDe(estado.marcos, sitio) === marco);
const libres = (estado: Estado): readonly number[] =>
  palabras(BASE, TECHO).filter((sitio) => sitio + 8 <= cimaDe(estado));

function deMarco(estado: Estado, id: string): PiezaViva | null {
  const { marcos } = estado;
  const marco = marcos.find(({ numero }) => id === `marco-${numero}`);
  if (marco === undefined) return null;
  const { funcion, numero, techo } = marco;
  const suyas = delMarco(estado, marco);
  return {
    id,
    padre: 'pila',
    nombre: techo === null ? `Marco de ${funcion}` : `Marco de ${funcion}, llamada ${numero}`,
    valor: `${8 * suyas.length} bytes`,
    explicacion:
      techo === null
        ? 'El principio de la pila. Encima no hay ninguna llamada.'
        : `Lo que ocupa en la pila una llamada a \`${funcion}\`. Empieza en su dirección de vuelta.`,
    termino: 'marco-de-llamada',
    partes: queSeVen(estado, suyas),
    relaciones: [],
  };
}

function dePila(estado: Estado, id: string): PiezaViva | null {
  const cima = cimaDe(estado);
  if (id === 'pila') {
    const encima = 8 * (primeraALaVista(estado) - 1);
    return {
      id,
      padre: null,
      nombre: 'La pila',
      valor: `${Math.max(0, PRINCIPIO - cima)} bytes en uso`,
      explicacion: `La cima está en ${comoDireccion(cima)}, que es lo que guarda \`rsp\`. Crece hacia las direcciones bajas.${encima === 0 ? '' : ` Hay ${encima} bytes más arriba, de las llamadas más antiguas.`}`,
      cifras: [
        {
          nombre: 'Lo más que ha llegado a ocupar',
          valor: `${PRINCIPIO - estado.masHondo} bytes`,
          categoria: 'ilustracion',
        },
      ],
      termino: 'pila',
      partes: [
        ...estado.marcos
          .filter((marco) => queSeVen(estado, delMarco(estado, marco)).length > 0)
          .map(({ numero }) => `marco-${numero}`),
        ...(queSeVen(estado, libres(estado)).length > 0 ? ['libre'] : []),
      ],
      relaciones: [],
    };
  }
  if (id !== 'libre') return null;
  const suyas = libres(estado);
  return {
    id,
    padre: 'pila',
    nombre: 'Lo que está libre',
    valor: `${8 * suyas.length} bytes`,
    explicacion:
      'La parte de la pila que queda por debajo de la cima. Conserva lo último que se escribió en ella.',
    partes: queSeVen(estado, suyas),
    relaciones: [],
  };
}

function delPrograma(estado: Estado, id: string): PiezaViva | null {
  if (id !== 'programa') return null;
  const { nombre, lineas } = aLaVista(estado);
  return {
    id,
    padre: null,
    nombre: 'El programa',
    valor: `\`${nombre}\``,
    explicacion: 'Las instrucciones de la función en marcha. Si son muchas, se ven de cinco en cinco.',
    partes: lineas.map(idDeLinea),
    relaciones: [],
  };
}

const piezas = (): readonly string[] => ['contador', 'registros', 'programa', 'pila'];
const examinar = (estado: Estado, id: string): PiezaViva | null =>
  delPrograma(estado, id) ??
  examinarComun(estado, id) ??
  dePila(estado, id) ??
  deMarco(estado, id) ??
  dePalabra(estado, id) ??
  deByte(estado, id);

/** Las instrucciones no cambian, y los bytes de una palabra solo cambian si cambia ella. */
function sinCambios(anterior: Estado, siguiente: Estado, id: string): boolean {
  const { maquina: antes } = anterior;
  const { maquina: ahora } = siguiente;
  if (id === 'programa')
    return aLaVista(anterior).lineas[0]?.numero === aLaVista(siguiente).lineas[0]?.numero;
  const numero = /^palabra-(\d+)$/u.exec(id)?.[1];
  if (numero === undefined) return false;
  const direccion = direccionDePalabra(Number(numero));
  return palabraEn(antes, direccion) === palabraEn(ahora, direccion);
}

const seHaAcabado = ({ maquina, programa }: Estado): boolean =>
  maquina.final !== null || programa.errores.length > 0;
function porQueNoSigue({ errores }: Programa): string {
  const [error] = errores;
  return error === undefined
    ? 'El programa se ha acabado y ya no ejecuta nada.'
    : `El programa no se puede ensamblar. Línea ${error.numero}: ${error.motivo}`;
}

const estanIntactas = ({ maquina, marcos }: Estado): boolean =>
  marcos.every(({ techo, vuelta }: Marco) => techo === null || palabraEn(maquina, techo) === deHex(vuelta));

const nombreDeFuncion = (programa: Programa, direccion: bigint): string =>
  comoSeLlama(programa, direccion).replaceAll('`', '');

const trasUnPaso = (estado: Estado, paso: Paso): Estado => ({
  ...estado,
  maquina: paso.maquina,
  ...seguir(estado, paso, nombreDeFuncion(estado.programa, deHex(paso.maquina.pc))),
  masHondo: Math.min(estado.masHondo, Number(valorDe(paso.maquina, RSP))),
});

/** La instrucción siguiente, sin contar qué piezas ha cambiado: buscarlas cuesta más que ejecutarla. */
export const avanzar = (estado: Estado): Estado =>
  seHaAcabado(estado) ? estado : trasUnPaso(estado, ejecutar(estado.maquina));

function reducir(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const { maquina, programa } = estado;
  if (seHaAcabado(estado)) {
    return { estado, sucesos: [{ tipo: 'no-procede', motivo: porQueNoSigue(programa) }] };
  }
  const linea = lineaEn(programa, deHex(maquina.pc));
  const paso = ejecutar(maquina);
  const nuevo = trasUnPaso(estado, paso);
  const siguiente = linea === null ? 0n : BigInt(linea.direccion + linea.bytes.length);
  const relato = relatar(paso, programa, siguiente);
  const pisada = estanIntactas(estado) && !estanIntactas(nuevo);
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'ejecuta',
        texto: linea?.texto ?? '',
        relato: pisada ? `${relato} Lo escrito ha cambiado una dirección de vuelta.` : relato,
        piezas: piezasDistintas(estado, nuevo, piezas, examinar, sinCambios),
      },
    ],
  };
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-pila-paso-a-paso',
  iniciar: ({ programa: texto, entrada, sinRed }) => {
    const programa = prepararPrograma(texto);
    const pc = programa.lineas[0]?.direccion ?? 0;
    return {
      maquina: encender(zonasDe(programa), pc, new Map([['rsp', BigInt(PRINCIPIO)]]), deEntrada(entrada)),
      programa,
      funciones: funcionesDe(programa),
      enJuego: registrosEnJuego(programa, ['rsp']).filter((numero) => A_LA_LARGA.has(registro64(numero))),
      marcos: [{ numero: 0, funcion: nombreDeFuncion(programa, BigInt(pc)), techo: null, vuelta: '' }],
      notas: [],
      llamadas: 0,
      sinRed,
      masHondo: PRINCIPIO,
    };
  },
  reducir,
  siguiente: (estado) => (seHaAcabado(estado) ? null : { tipo: 'ejecutar' }),
  describir: (_accion, { maquina, programa }) => {
    const linea = lineaEn(programa, deHex(maquina.pc));
    return linea === null ? 'Busca la instrucción siguiente' : `Ejecuta \`${linea.texto}\``;
  },
  narrar: (suceso) =>
    suceso.tipo === 'no-procede'
      ? { texto: suceso.motivo }
      : {
          texto: `${suceso.texto === '' ? '' : `\`${suceso.texto}\`. `}${suceso.relato}`,
          piezas: suceso.piezas,
        },
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'el puntero de pila señala un sitio de la pila',
      seCumple: (estado) => cimaDe(estado) >= BASE && cimaDe(estado) <= TECHO,
    },
    {
      nombre: 'cada dirección de vuelta sigue siendo la que apiló su llamada',
      seCumple: estanIntactas,
      exigible: ({ sinRed }) => !sinRed,
    },
  ],
};

interface Acabado {
  readonly estado: Estado;
}
const codigoDe = ({ estado }: Acabado): number | null =>
  estado.maquina.final?.tipo === 'termina' ? estado.maquina.final.codigo : null;
/** Va en una frase: con la letra al doble, una dirección entera no cabe a lo ancho de un teléfono. */
const comoAcaba = ({ estado }: Acabado): string =>
  estado.maquina.final === null
    ? 'Sigue en marcha.'
    : deFinal(estado.maquina.final).replaceAll(/0x[\da-f]{9,}/gu, enPocoSitio);
const enRdi = ({ estado }: Acabado): bigint =>
  valorDe(estado.maquina, Array.from({ length: 16 }, (_, numero) => registro64(numero)).indexOf('rdi'));

const CUARENTA_Y_OCHO = 'A'.repeat(48);

export const mesaDeLaPila: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-pila-paso-a-paso',
    titulo: 'La pila, paso a paso',
    resumen: 'Ejecuta llamadas y vueltas en x86-64 y enseña cada byte de la pila y a qué llamada pertenece.',
    representa: [
      'La pila, el código y el canario están en la memoria, en bytes. `ret` vuelve a lo que haya en la cima, aunque alguien lo haya cambiado.',
      'Cada instrucción deja los registros y la memoria como lo hace un procesador de verdad. Se ha comprobado ejecutando en uno miles de instrucciones al azar.',
      'La pila se puede leer y escribir, y no se puede ejecutar.',
    ],
    omite: [
      'De la pila se enseñan 112 bytes, 56 a la vez. Por encima hay otros 4096 que no se ven, y en Linux puede crecer hasta 8 MiB.',
      'Las banderas y algunos registros están, porque el programa los usa, y no se dibujan.',
      'Las direcciones son las mismas en cada ejecución. En Linux cambian, y eso estorba a quien quiere escribir una dirección falsa.',
      'El canario también es siempre el mismo. En Ubuntu es un número al azar en cada proceso, y solo su primer byte es fijo, un cero.',
      'Cuando el canario está roto, Linux escribe un mensaje y aborta. Aquí el programa solo termina con el código 134, que es el que se ve en la terminal.',
    ],
    fuentes: [
      { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.2' },
      { recurso: 'cmu-15213-2015-07-machine-procedures', lugar: 'diapositiva 9' },
      { recurso: 'cmu-15213-2015-09-machine-advanced', lugar: 'diapositivas 14-19 y 30-33' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'apilar-y-recoger',
      titulo: 'Apilar y recoger',
      invitacion:
        'La función recibe un 10 y un 3, los apila y los recoge. Mira en qué registro acaba cada uno.',
      configuracion: { programa: RESTA, entrada: '', sinRed: false },
      horizonte: 20,
      fotogramas: [0, 3, 5, 7, 10],
      prediccion: {
        pregunta: '¿Qué devuelve la función, que después de recogerlos le resta `rsi` a `rdi`?',
        opciones: ['7', '−7', '0'],
        segun: 'esta-historia',
        correcta: ([final]) => {
          const devuelto = BigInt.asIntN(64, enRdi(final));
          if (devuelto === 7n) return 0;
          return devuelto === -7n ? 1 : 2;
        },
        explicacion: ([final]) =>
          `Devuelve ${legible(enRdi(final))}. Lo último que se apila es lo primero que se recoge, así que los dos valores han cambiado de registro.`,
      },
    },
    {
      id: 'entrar-y-volver',
      titulo: 'Entrar y volver',
      invitacion:
        '`main` llama a una función, que llama dos veces a otra. Sigue los marcos: aparecen al entrar y se sueltan al volver.',
      configuracion: { programa: CUADRADOS, entrada: '', sinRed: false },
      horizonte: 60,
      fotogramas: [0, 1, 5, 10, 14, 29],
      prediccion: {
        pregunta:
          '¿Qué queda, cuando el programa ha terminado, en el sitio donde estuvo la dirección de vuelta de `cuadrado`?',
        opciones: ['Un cero', 'La misma dirección', 'Un número sin sentido'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const valor = palabraEn(estado.maquina, estado.masHondo);
          if (valor === 0n) return 0;
          return lineaEn(estado.programa, valor) === null ? 2 : 1;
        },
        explicacion: ([{ estado }]) =>
          `Sigue ahí ${legible(palabraEn(estado.maquina, estado.masHondo))}. Volver solo mueve \`rsp\`. Los bytes se quedan donde estaban hasta que otra función escribe encima.`,
      },
    },
    {
      id: 'factorial',
      titulo: 'Una función que se llama a sí misma',
      invitacion:
        'Calcula `factorial(4)`. Cada llamada apila 8 bytes para volver y, si le toca seguir, otros 8 para guardar `rbx`.',
      configuracion: { programa: FACTORIAL, entrada: '', sinRed: false },
      horizonte: 60,
      fotogramas: [0, 2, 8, 20, 23, 36],
      prediccion: {
        pregunta: '¿Cuánta pila llega a ocupar `factorial(4)`?',
        opciones: ['16 bytes', '56 bytes', '64 bytes', '128 bytes'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => [16, 56, 64, 128].indexOf(PRINCIPIO - estado.masHondo),
        explicacion: ([{ estado }]) =>
          `Llega a ocupar ${PRINCIPIO - estado.masHondo} bytes. Hay cuatro llamadas a la vez, y la última, \`factorial(1)\`, no guarda ningún registro porque ya no llama a nadie.`,
      },
    },
    {
      id: 'un-nombre-largo',
      titulo: 'Un nombre demasiado largo',
      invitacion:
        '`nombre` tiene 16 bytes y le llegan 48 letras A. Mira qué hay encima del array antes y después de leer. Luego prueba con otros nombres.',
      configuracion: { programa: SALUDA, entrada: CUARENTA_Y_OCHO, sinRed: true },
      comparar: {
        rotulos: ['Sin canario', 'Con canario'],
        configuracion: { programa: SALUDA_CON_CANARIO, entrada: CUARENTA_Y_OCHO, sinRed: true },
      },
      horizonte: 60,
      fotogramas: [0, 9, 14, 16],
      prediccion: {
        pregunta: '¿Cómo acaba cada programa?',
        opciones: [
          'Los dos terminan bien',
          'El primero muere y el segundo se para solo',
          'El primero termina bien y el segundo se para solo',
          'Mueren los dos',
        ],
        segun: 'las-dos-historias',
        correcta: ([sin, con]) => {
          if (codigoDe(sin) === null) return codigoDe(con) === null ? 3 : 1;
          return codigoDe(con) === 134 ? 2 : 0;
        },
        explicacion: ([sin, con]) =>
          `Sin canario: ${comoAcaba(sin)} Con él: ${comoAcaba(con)} El segundo se da cuenta antes de ejecutar \`ret\`, y así no llega a usar la dirección cambiada.`,
      },
    },
  ],
};

export default registrar(mesaDeLaPila);
