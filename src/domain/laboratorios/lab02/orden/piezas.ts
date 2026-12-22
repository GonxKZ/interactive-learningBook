/** Todo lo que se puede señalar en la mesa `lab02/orden`, y qué contesta cada cosa. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { copiaDe, enMemoria } from '../coherencia/protocolo.ts';
import { sePuedeLeer } from '../coherencia/tabla.ts';
import type { EstadoDeCopia } from '../coherencia/tabla.ts';
import { contar, enumerar } from '../comun/palabras.ts';
import { recordarPiezas } from '../comun/piezas.ts';
import {
  esperaAlBufer,
  finalesAlcanzables,
  finalesImaginables,
  mismoFinal,
  quienesNoLaVen,
  registrosDe,
} from './modelo.ts';
import { enCodigo, enCodigoElFinal, enCodigoLaEscritura, losQueTienenOtra } from './textos.ts';
import type { Escritura, Estado, Instruccion, Lectura, Valores } from './tipos.ts';

const INTEL = 'intel-2026-sdm-vol3a';
const SEWELL = 'sewell-2010-x86tso';

const idDeEscritura = ({ nucleo, instruccion }: Escritura): IdPieza => `escritura-${nucleo}-${instruccion}`;
const idDeFinal = (valores: Valores): IdPieza => `finales/${valores.join('-')}`;

/** Un entero escrito sin ceros delante, o `null`. */
const enteroDe = (texto: string | undefined): number | null =>
  texto !== undefined && /^(?:0|[1-9]\d*)$/u.test(texto) ? Number(texto) : null;

// ---------------------------------------------------------------------------------------------------
// Las escrituras, que son la misma pieza en el búfer y fuera de él

/** Dónde está ahora una escritura: en su búfer, en la caché de su núcleo o en la memoria. */
function dondeEsta(estado: Estado, escritura: Escritura): IdPieza | null {
  const { nucleo, variable } = escritura;
  const enEspera = estado.maquina.nucleos[nucleo]?.bufer ?? [];
  if (enEspera.some(({ instruccion }) => instruccion === escritura.instruccion))
    return `nucleo-${nucleo}/bufer`;
  const visible = estado.maquina.visibles[variable] ?? null;
  if (visible === null || idDeEscritura(visible) !== idDeEscritura(escritura)) return null;
  const nombre = estado.configuracion.variables[variable] ?? '';
  const enSuCache = estado.caches !== null && sePuedeLeer(copiaDe(estado.caches, nucleo, variable).estado);
  return enSuCache ? `nucleo-${nucleo}/cache/${nombre}` : `memoria/${nombre}`;
}

/** La última escritura que ha salido, si es en este sitio donde está ahora. */
const laQueEstaAqui = (estado: Estado, variable: number, sitio: IdPieza): readonly IdPieza[] => {
  const visible = estado.maquina.visibles[variable] ?? null;
  return visible !== null && dondeEsta(estado, visible) === sitio ? [idDeEscritura(visible)] : [];
};

function laEscritura(estado: Estado, nucleo: number, sitio: number): PiezaViva | null {
  const instruccion = estado.configuracion.programas[nucleo]?.[sitio];
  if (instruccion?.tipo !== 'escribir' && instruccion?.tipo !== 'intercambiar') return null;
  const { variable, valor } = instruccion;
  const escritura: Escritura = { nucleo, instruccion: sitio, variable, valor };
  const padre = dondeEsta(estado, escritura);
  if (padre === null) return null;
  const enEspera = padre.endsWith('/bufer');
  const bufer = estado.maquina.nucleos[nucleo]?.bufer ?? [];
  const puesto = bufer.findIndex((otra) => otra.instruccion === sitio) + 1;
  const ciegos = enEspera ? [] : quienesNoLaVen(estado.maquina, escritura);
  const nadie = ciegos.length === estado.maquina.nucleos.length;
  return {
    id: idDeEscritura(escritura),
    padre,
    nombre: `\`${enCodigoLaEscritura(estado.configuracion, escritura)}\``,
    valor: enEspera
      ? `espera, la ${puesto}.ª en salir`
      : nadie
        ? 'no la lee nadie todavía'
        : `la ven todos${ciegos.length === 0 ? '' : ` menos el ${enumerar(ciegos.map(String))}`}`,
    explicacion: enEspera
      ? `La ha hecho el núcleo ${nucleo}, y es el único que la ve. Las que entraron antes en el búfer salen antes.`
      : `La hizo el núcleo ${nucleo}. Es la última que ha llegado a esa variable${
          nadie
            ? '. Todavía no la lee nadie, porque cada núcleo tiene otra suya esperando.'
            : ciegos.length === 0
              ? ', y la que encuentra cualquiera que la lea.'
              : `, y la que encuentra cualquiera menos ${losQueTienenOtra(ciegos)}.`
        }`,
    partes: [],
    relaciones: [],
    cita: { recurso: SEWELL, lugar: '§3.1' },
  };
}

// ---------------------------------------------------------------------------------------------------
// Los núcleos

const hayBuferes = ({ configuracion }: Estado): boolean => configuracion.modelo === 'tso';

function elNucleo(estado: Estado, nucleo: number): PiezaViva | null {
  const programa = estado.configuracion.programas[nucleo];
  const suyo = estado.maquina.nucleos[nucleo];
  if (programa === undefined || suyo === undefined) return null;
  const id: IdPieza = `nucleo-${nucleo}`;
  const siguiente = programa[suyo.hechas];
  const parado = siguiente !== undefined && suyo.bufer.length > 0 && esperaAlBufer(siguiente);
  const acabado = suyo.bufer.length === 0 ? 'ha terminado' : 'ha terminado, con el búfer sin vaciar';
  const enMarcha = parado ? 'espera a que se vacíe su búfer' : 'puede avanzar';
  return {
    id,
    padre: null,
    nombre: `Núcleo ${nucleo}`,
    ingles: 'core',
    valor: siguiente === undefined ? acabado : enMarcha,
    explicacion: hayBuferes(estado)
      ? 'Ejecuta su programa por orden. Cuando lee, mira primero en su búfer.'
      : 'Ejecuta su programa por orden, y cada acceso llega a la memoria en el acto.',
    partes: [
      ...(programa.length === 0 ? [] : [`${id}/programa`]),
      ...registrosDe(programa).map((registro) => `${id}/${registro}`),
      ...(hayBuferes(estado) ? [`${id}/bufer`] : []),
      ...(estado.caches === null ? [] : [`${id}/cache`]),
    ],
    relaciones: [],
  };
}

const QUE_HACE: Readonly<Record<Instruccion['tipo'], string>> = {
  escribir: 'Escribe en la variable. Si hay búfer, la escritura se queda en él hasta que le toque salir.',
  leer: 'Lee la variable y deja el valor en un registro. Si hay una escritura suya esperando, toma esa.',
  barrera: 'No escribe ni lee nada. No deja pasar a la instrucción siguiente hasta que el búfer está vacío.',
  intercambiar:
    'Escribe un valor y recoge el que había, todo de una vez. Espera a que el búfer esté vacío y va directa a la memoria.',
};

function elPrograma(estado: Estado, nucleo: number, paso: string | undefined): PiezaViva | null {
  const programa = estado.configuracion.programas[nucleo];
  const suyo = estado.maquina.nucleos[nucleo];
  if (programa === undefined || suyo === undefined || programa.length === 0) return null;
  const id: IdPieza = `nucleo-${nucleo}/programa`;
  if (paso === undefined) {
    return {
      id,
      padre: `nucleo-${nucleo}`,
      nombre: `Programa del núcleo ${nucleo}`,
      valor: `${suyo.hechas} de ${programa.length}`,
      explicacion: 'Lo que hace este núcleo, de arriba abajo.',
      partes: programa.map((_, sitio) => `${id}/${sitio}`),
      relaciones: [],
    };
  }
  const sitio = enteroDe(paso);
  const instruccion = sitio === null ? undefined : programa[sitio];
  if (sitio === null || instruccion === undefined) return null;
  const parada = suyo.bufer.length > 0 && esperaAlBufer(instruccion);
  const pendiente = sitio === suyo.hechas ? (parada ? 'espera al búfer' : 'la siguiente') : 'pendiente';
  return {
    id: `${id}/${sitio}`,
    padre: id,
    nombre: `\`${enCodigo(estado.configuracion, instruccion)}\``,
    valor: sitio < suyo.hechas ? 'hecha' : pendiente,
    explicacion: QUE_HACE[instruccion.tipo],
    partes: [],
    relaciones: [],
    ...(instruccion.tipo === 'barrera' || instruccion.tipo === 'intercambiar'
      ? { cita: { recurso: INTEL, lugar: '§11.2.5' } }
      : {}),
  };
}

function deDondeSalio({ caches }: Estado, { de, escritura }: Lectura): string {
  if (de === 'bufer') return 'Lo tomó de su propio búfer, cuando nadie más podía verlo.';
  const donde = caches === null ? 'en la memoria' : 'en su caché';
  return escritura === null
    ? `Lo leyó ${donde} antes de que llegara ninguna escritura.`
    : `Lo leyó ${donde}. Lo había escrito el núcleo ${escritura.nucleo}.`;
}

function elRegistro(estado: Estado, nucleo: number, nombre: string): PiezaViva | null {
  const programa = estado.configuracion.programas[nucleo] ?? [];
  const sitio = registrosDe(programa).indexOf(nombre);
  if (sitio === -1) return null;
  const lectura = estado.maquina.nucleos[nucleo]?.registros[sitio] ?? null;
  const origen = lectura?.escritura ?? null;
  const sigueAhi = origen !== null && dondeEsta(estado, origen) !== null;
  return {
    id: `nucleo-${nucleo}/${nombre}`,
    padre: `nucleo-${nucleo}`,
    nombre: `\`${nombre}\``,
    ingles: 'register',
    valor: lectura === null ? 'sin leer' : numeroEscrito(lectura.valor),
    explicacion:
      lectura === null ? 'Su núcleo todavía no ha hecho la lectura.' : deDondeSalio(estado, lectura),
    partes: [],
    relaciones:
      origen !== null && sigueAhi
        ? [
            {
              tipo: 'copia',
              hacia: idDeEscritura(origen),
              explicacion: 'De esta escritura sale su valor.',
            },
          ]
        : [],
  };
}

function elBufer(estado: Estado, nucleo: number): PiezaViva | null {
  const suyo = estado.maquina.nucleos[nucleo];
  if (suyo === undefined || !hayBuferes(estado)) return null;
  const hacia = estado.caches === null ? 'memoria' : `nucleo-${nucleo}/cache`;
  return {
    id: `nucleo-${nucleo}/bufer`,
    padre: `nucleo-${nucleo}`,
    nombre: 'Búfer de almacenamiento',
    ingles: 'store buffer',
    valor: suyo.bufer.length === 0 ? 'vacío' : contar(suyo.bufer.length, 'escritura'),
    explicacion:
      'Aquí esperan las escrituras de este núcleo. Salen por orden, la más antigua primero, y cuándo sale cada una lo decides tú.',
    partes: suyo.bufer.map(idDeEscritura),
    relaciones: [
      {
        tipo: 'alimenta',
        hacia,
        explicacion: 'Las escrituras, de una en una y en el orden en que entraron.',
      },
    ],
    cita: { recurso: SEWELL, lugar: '§3.1' },
  };
}

// ---------------------------------------------------------------------------------------------------
// Las cachés y la memoria

const QUE_DICE: Readonly<Record<EstadoDeCopia, string>> = {
  M: 'Es la única copia, y la memoria está atrasada.',
  O: 'Responde de la línea, aunque otras cachés la tengan para leer.',
  E: 'Es la única copia, y es igual que la de la memoria.',
  S: 'Hay otras copias como esta, o puede haberlas. Todas dicen lo mismo.',
  I: 'No se puede usar.',
};

function laCache(estado: Estado, nucleo: number, nombre: string | undefined): PiezaViva | null {
  const { caches, configuracion } = estado;
  if (caches === null || configuracion.programas[nucleo] === undefined) return null;
  const id: IdPieza = `nucleo-${nucleo}/cache`;
  if (nombre === undefined) {
    const suyas = configuracion.variables.filter((_, linea) =>
      sePuedeLeer(copiaDe(caches, nucleo, linea).estado),
    );
    return {
      id,
      padre: `nucleo-${nucleo}`,
      nombre: `Caché del núcleo ${nucleo}`,
      ingles: 'cache',
      valor: suyas.length === 0 ? 'sin copias' : `con ${enumerar(suyas.map((suya) => `\`${suya}\``))}`,
      explicacion: 'De una escritura no sabe nada hasta que sale del búfer.',
      partes: configuracion.variables.map((variable) => `${id}/${variable}`),
      relaciones: [],
    };
  }
  const linea = configuracion.variables.indexOf(nombre);
  if (linea === -1) return null;
  const { estado: suyo, datos } = copiaDe(caches, nucleo, linea);
  const valor = datos?.[0]?.valor;
  const aqui: IdPieza = `${id}/${nombre}`;
  const enUso = `${suyo}, vale ${numeroEscrito(valor ?? 0)}`;
  const caducada = valor === undefined ? 'no la tiene' : `I, se quedó en ${numeroEscrito(valor)}`;
  return {
    id: aqui,
    padre: id,
    nombre: `La línea de \`${nombre}\`, en la caché del ${nucleo}`,
    valor: sePuedeLeer(suyo) ? enUso : caducada,
    explicacion: QUE_DICE[suyo],
    termino: 'linea-de-cache',
    partes: laQueEstaAqui(estado, linea, aqui),
    relaciones:
      valor === undefined
        ? []
        : [{ tipo: 'copia', hacia: `memoria/${nombre}`, explicacion: 'De aquí salió la línea.' }],
  };
}

function laMemoria(estado: Estado, nombre: string | undefined): PiezaViva | null {
  const { configuracion, caches, maquina } = estado;
  if (nombre === undefined) {
    return {
      id: 'memoria',
      padre: null,
      nombre: 'Memoria',
      ingles: 'memory',
      valor: contar(configuracion.variables.length, 'variable'),
      explicacion:
        caches === null
          ? 'Lo que hay aquí lo ven todos los núcleos.'
          : 'Las cachés la mantienen al día cuando hace falta. Los núcleos no miran aquí, miran en su caché.',
      partes: configuracion.variables.map((variable) => `memoria/${variable}`),
      relaciones: [],
    };
  }
  const variable = configuracion.variables.indexOf(nombre);
  if (variable === -1) return null;
  const visible = maquina.visibles[variable]?.valor ?? 0;
  const aqui: IdPieza = `memoria/${nombre}`;
  const valor = caches === null ? visible : (enMemoria(caches, variable).datos[0]?.valor ?? 0);
  return {
    id: aqui,
    padre: 'memoria',
    nombre: `\`${nombre}\``,
    valor: `${numeroEscrito(valor)}${valor === visible ? '' : ', atrasada'}`,
    explicacion:
      valor === visible
        ? 'Vale lo que dejó la última escritura que salió de un búfer, o 0 si todavía no ha salido ninguna.'
        : 'Hay un valor más nuevo en la caché que tiene la línea en M. Si alguien la pide, contesta ella.',
    partes: laQueEstaAqui(estado, variable, aqui),
    relaciones: [],
  };
}

// ---------------------------------------------------------------------------------------------------
// El tablero de finales

function losFinales(estado: Estado): PiezaViva {
  const { configuracion, conseguidos, ronda } = estado;
  const huecos = finalesImaginables(configuracion);
  const faltanPosibles = finalesAlcanzables(configuracion).length - conseguidos.length;
  const quedanHuecos = huecos.length > conseguidos.length;
  return {
    id: 'finales',
    padre: null,
    nombre: 'Finales',
    valor: `${conseguidos.length} de ${huecos.length}`,
    explicacion:
      faltanPosibles > 0
        ? 'Un hueco para cada final que se podría imaginar. Se rellenan los que consigues. Puede que alguno no salga nunca.'
        : quedanHuecos
          ? 'Tienes todos los que pueden salir. Los huecos que quedan en blanco no salen en ningún orden.'
          : 'Los has conseguido todos.',
    cifras: [{ nombre: 'Ronda', valor: numeroEscrito(ronda), categoria: 'ilustracion' }],
    partes: huecos.map(idDeFinal),
    relaciones: [],
  };
}

function elFinal({ configuracion, conseguidos }: Estado, clave: string): PiezaViva | null {
  const valores = finalesImaginables(configuracion).find((hueco) => hueco.join('-') === clave);
  if (valores === undefined) return null;
  const vez = conseguidos.findIndex((conseguido) => mismoFinal(conseguido, valores)) + 1;
  return {
    id: idDeFinal(valores),
    padre: 'finales',
    nombre: enCodigoElFinal(configuracion, valores),
    valor: vez === 0 ? 'en blanco' : 'conseguido',
    explicacion: vez === 0 ? 'Ninguna de tus rondas ha acabado así.' : `Es el ${vez}.º que has conseguido.`,
    partes: [],
    relaciones: [],
  };
}

// ---------------------------------------------------------------------------------------------------

export const piezas = ({ configuracion }: Estado): readonly IdPieza[] => [
  ...configuracion.programas.map((_, nucleo) => `nucleo-${nucleo}`),
  'memoria',
  'finales',
];

function delNucleo(estado: Estado, nucleo: number, resto: readonly string[]): PiezaViva | null {
  const [parte, dentro, ...sobra] = resto;
  if (sobra.length > 0) return null;
  if (parte === undefined) return elNucleo(estado, nucleo);
  if (parte === 'programa') return elPrograma(estado, nucleo, dentro);
  if (parte === 'cache') return laCache(estado, nucleo, dentro);
  if (dentro !== undefined) return null;
  return parte === 'bufer' ? elBufer(estado, nucleo) : elRegistro(estado, nucleo, parte);
}

function buscar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [primero = '', ...resto] = id.split('/');
  const [clase, ...numeros] = primero.split('-');
  if (clase === 'nucleo' && numeros.length === 1) {
    const nucleo = enteroDe(numeros[0]);
    return nucleo === null ? null : delNucleo(estado, nucleo, resto);
  }
  if (clase === 'escritura' && numeros.length === 2 && resto.length === 0) {
    const [nucleo, sitio] = [enteroDe(numeros[0]), enteroDe(numeros[1])];
    return nucleo === null || sitio === null ? null : laEscritura(estado, nucleo, sitio);
  }
  if (resto.length > 1) return null;
  if (primero === 'memoria') return laMemoria(estado, resto[0]);
  if (primero !== 'finales') return null;
  return resto[0] === undefined ? losFinales(estado) : elFinal(estado, resto[0]);
}

export const examinar = recordarPiezas(buscar);
