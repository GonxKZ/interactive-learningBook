/** Todo lo que se puede señalar en la mesa `lab02/coherencia`, y qué contesta cada cosa. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Cita, IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { contar, enumerar } from '../comun/palabras.ts';
import { recordarPiezas } from '../comun/piezas.ts';
import { copiaDe, enMemoria, variablesDeLaLinea } from './protocolo.ts';
import type { Consulta } from './protocolo.ts';
import { AJENOS, PROPIOS, estadosDe, filaDe, sePuedeLeer } from './tabla.ts';
import type { CasillaAjena, CasillaPropia, Columna, EstadoDeCopia, Protocolo } from './tabla.ts';
import { enC, losNucleos } from './textos.ts';
import { BYTES_POR_DATO, BYTES_POR_LINEA } from './tipos.ts';
import type { Copia, Dato, Estado, LineaDeMemoria, Lugar, Mensaje, Operacion } from './tipos.ts';

const PRIMER = 'nagarajan-sorin-hill-wood-2020-primer-2ed';

export const NOMBRES_DE_PROTOCOLO: Readonly<Record<Protocolo, string>> = {
  msi: 'MSI',
  mesi: 'MESI',
  moesi: 'MOESI',
  directorio: 'MESI con directorio',
};

const TABLA_DEL_LIBRO: Readonly<Record<Protocolo, string>> = {
  msi: 'tabla 7.5, p. 114',
  mesi: 'tabla 7.11, p. 127',
  moesi: 'tablas 7.11 y 7.14, pp. 127 y 131',
  directorio: 'tabla 8.3, p. 165',
};

const NOMBRES_DE_ESTADO: Readonly<
  Record<EstadoDeCopia, { readonly nombre: string; readonly ingles: string }>
> = {
  M: { nombre: 'Modificada', ingles: 'modified' },
  O: { nombre: 'En propiedad', ingles: 'owned' },
  E: { nombre: 'Exclusiva', ingles: 'exclusive' },
  S: { nombre: 'Compartida', ingles: 'shared' },
  I: { nombre: 'Inválida', ingles: 'invalid' },
};

const QUE_PERMITE: Readonly<Record<EstadoDeCopia, string>> = {
  M: 'Es la única copia. Se puede leer y escribir en ella, y la memoria puede estar atrasada.',
  O: 'Se puede leer. Otras cachés pueden tenerla en S y la memoria puede estar atrasada, así que esta es la que contesta si alguien la pide.',
  E: 'Es la única copia y es igual que la de la memoria. Se puede leer, y también escribir: entonces pasa a M sin avisar.',
  S: 'Se puede leer. Puede que otras cachés también la tengan, y por eso no se puede escribir sin pedir permiso.',
  I: 'No se puede usar. Da igual que nunca haya estado aquí o que quede una copia caducada.',
};

const idDeFila = (estado: EstadoDeCopia): IdPieza => `tabla/${estado.toLowerCase()}`;
export const idDeCasilla = ({ estado, columna }: Consulta): IdPieza =>
  `${idDeFila(estado)}/${columna.toLowerCase()}`;

// ---------------------------------------------------------------------------------------------------
// Los datos de una línea

const datoEn = (datos: readonly Dato[] | null, sitio: number): string => {
  const dato = datos?.[sitio];
  return dato === undefined ? 'no se sabe' : numeroEscrito(dato.valor);
};

/** Los identificadores de lo que hay dentro de una línea: sus variables y el resto. */
function dentroDeLaLinea(
  { configuracion: { variables } }: Estado,
  id: IdPieza,
  linea: number,
): readonly IdPieza[] {
  const suyas = variablesDeLaLinea(variables, linea);
  return [
    ...suyas.map((variable) => `${id}/dato-${variable}`),
    ...(suyas.length * BYTES_POR_DATO < BYTES_POR_LINEA ? [`${id}/resto`] : []),
  ];
}

interface Trozo {
  readonly id: IdPieza;
  readonly padre: IdPieza;
  readonly linea: number;
  readonly datos: readonly Dato[] | null;
  /** Si lo que hay es lo último que se ha escrito. */
  readonly vale: boolean;
}

function trozoDeLinea(
  { configuracion: { variables } }: Estado,
  trozo: Trozo,
  cual: string,
): PiezaViva | null {
  const { id, padre, linea, datos, vale } = trozo;
  const suyas = variablesDeLaLinea(variables, linea);
  if (cual === 'resto') {
    const sobran = BYTES_POR_LINEA - suyas.length * BYTES_POR_DATO;
    if (sobran === 0) return null;
    return {
      id,
      padre,
      nombre: 'El resto de la línea',
      valor: contar(sobran, 'byte'),
      explicacion:
        'Aquí no hay ninguna variable de las que se usan. Va y viene con las demás, porque la línea nunca se parte.',
      partes: [],
      relaciones: [],
    };
  }
  const variable = Number(cual.slice('dato-'.length));
  const sitio = suyas.indexOf(variable);
  const definida = variables[variable];
  if (sitio === -1 || definida === undefined || cual !== `dato-${variable}`) return null;
  const desde = definida.byte % BYTES_POR_LINEA;
  return {
    id,
    padre,
    nombre: `\`${definida.nombre}\``,
    valor: `${datoEn(datos, sitio)}${vale ? '' : ' (caducado)'}`,
    explicacion: `Ocupa los bytes ${desde} a ${desde + BYTES_POR_DATO - 1} de la línea ${linea}.${vale ? '' : ' Aquí se quedó con este valor cuando otro núcleo escribió en la línea, y ya no se puede usar.'}`,
    partes: [],
    relaciones: [],
  };
}

// ---------------------------------------------------------------------------------------------------
// Los núcleos

const idDeCopia = (nucleo: number, linea: number): IdPieza => `nucleo-${nucleo}/linea-${linea}`;
const idDeMensaje = ({ numero: cual }: Mensaje): IdPieza => `mensaje-${cual}`;

/**
 * De qué caché es la línea que lleva un mensaje: de la que la va a recibir o, si va solo a la memoria porque
 * la han echado, de la que la tenía. Así es la misma pieza antes de salir, por el camino y al llegar.
 */
function deQuienEs({ clase, datos, de, para }: Mensaje): number | null {
  if (datos === null) return null;
  const quien = clase === 'Datos' ? para.find((lugar) => lugar !== 'memoria') : de;
  return quien === undefined || quien === 'memoria' ? null : quien;
}

/** El mensaje en el que viaja ahora la copia de un núcleo, si está de camino. */
const deCamino = ({ sistema }: Estado, nucleo: number, linea: number): Mensaje | null =>
  sistema.mensajes.find((mensaje) => mensaje.linea === linea && deQuienEs(mensaje) === nucleo) ?? null;

function valorDeCopia({ estado, datos }: Copia): string {
  if (sePuedeLeer(estado)) return estado;
  return datos === null ? 'no la tiene' : 'I, copia caducada';
}

function elNucleo(estado: Estado, nucleo: number): PiezaViva | null {
  const programa = estado.configuracion.programas[nucleo];
  const copias = estado.sistema.copias[nucleo];
  if (programa === undefined || copias === undefined) return null;
  const { enCurso } = estado.sistema;
  const id: IdPieza = `nucleo-${nucleo}`;
  const espera = enCurso?.nucleo === nucleo;
  const leido = estado.leido[nucleo] ?? null;
  const hechas = estado.empezadas[nucleo] ?? 0;
  const quedan = programa.length - hechas;
  const situacion = quedan === 0 ? 'ha terminado' : 'listo';
  return {
    id,
    padre: null,
    nombre: `Núcleo ${nucleo}`,
    ingles: 'core',
    valor: espera ? 'esperando la línea' : situacion,
    explicacion: `Lee y escribe solo en su propia caché.${
      leido === null
        ? ''
        : ` Lo último que ha leído es \`${estado.configuracion.variables[leido.variable]?.nombre ?? '?'}\`, que valía ${numeroEscrito(leido.dato.valor)}.`
    }`,
    partes: [
      ...(programa.length === 0 ? [] : [`${id}/programa`]),
      ...copias.flatMap((_, linea) =>
        deCamino(estado, nucleo, linea) === null ? [idDeCopia(nucleo, linea)] : [],
      ),
    ],
    relaciones: [],
  };
}

const QUE_NECESITA: Readonly<Record<Operacion['tipo'], string>> = {
  leer: 'Lee la variable y la deja en un registro. Le vale cualquier copia que se pueda leer.',
  escribir:
    'Escribe sin mirar lo que había. Aun así necesita la línea para él solo, porque al lado puede haber otras variables.',
  sumar:
    'La variable es atómica: la lee, le suma 1 y la escribe sin que nadie pueda meterse en medio. Para eso necesita la línea para él solo.',
  echar: 'Le hace falta el sitio que ocupa esa línea. En un programa no se escribe: lo decide la caché.',
};

function elPrograma(estado: Estado, nucleo: number, paso: string | undefined): PiezaViva | null {
  const { configuracion, empezadas, sistema } = estado;
  const programa = configuracion.programas[nucleo];
  if (programa === undefined || programa.length === 0) return null;
  const id: IdPieza = `nucleo-${nucleo}/programa`;
  const hechas = empezadas[nucleo] ?? 0;
  if (paso === undefined) {
    return {
      id,
      padre: `nucleo-${nucleo}`,
      nombre: `Programa del núcleo ${nucleo}`,
      valor: `${hechas} de ${programa.length}`,
      explicacion: 'Lo que hace este núcleo, de arriba abajo.',
      partes: programa.map((_, indice) => `${id}/${indice}`),
      relaciones: [],
    };
  }
  const indice = Number(paso);
  const operacion = programa[indice];
  if (operacion === undefined || paso !== String(indice)) return null;
  const enMarcha = indice === hechas - 1 && sistema.enCurso?.nucleo === nucleo;
  const terminada = indice < hechas ? 'hecha' : 'pendiente';
  return {
    id: `${id}/${indice}`,
    padre: id,
    nombre: `\`${enC(configuracion, operacion)}\``,
    valor: enMarcha ? 'en marcha' : terminada,
    explicacion: QUE_NECESITA[operacion.tipo],
    partes: [],
    relaciones: [],
  };
}

function laCopia(estado: Estado, nucleo: number, linea: number): PiezaViva | null {
  if (estado.sistema.copias[nucleo]?.[linea] === undefined) return null;
  const id = idDeCopia(nucleo, linea);
  const mensaje = deCamino(estado, nucleo, linea);
  if (mensaje !== null) {
    return {
      id,
      padre: idDeMensaje(mensaje),
      nombre: `Línea ${linea}, de camino`,
      valor: 'de camino',
      explicacion: 'Va entera, con todas las variables que tiene dentro.',
      termino: 'linea-de-cache',
      partes: dentroDeLaLinea(estado, id, linea),
      relaciones: [],
    };
  }
  const copia = copiaDe(estado.sistema, nucleo, linea);
  const enUso: readonly RelacionViva[] = [
    ...(copia.datos === null
      ? []
      : [
          {
            tipo: 'copia' as const,
            hacia: `memoria/linea-${linea}`,
            explicacion: sePuedeLeer(copia.estado)
              ? 'Es una copia de esta línea de la memoria.'
              : 'Fue una copia de esta línea, y se ha quedado vieja.',
          },
        ]),
    {
      tipo: 'describe' as const,
      hacia: idDeFila(copia.estado),
      explicacion: 'Esta fila dice qué puede hacer con ella.',
    },
  ];
  return {
    id,
    padre: `nucleo-${nucleo}`,
    nombre: `Línea ${linea}, en la caché del núcleo ${nucleo}`,
    valor: valorDeCopia(copia),
    explicacion: QUE_PERMITE[copia.estado],
    termino: 'linea-de-cache',
    partes: copia.datos === null ? [] : dentroDeLaLinea(estado, id, linea),
    relaciones: enUso,
  };
}

// ---------------------------------------------------------------------------------------------------
// El bus, los mensajes y la memoria

const QUE_ES: Readonly<Record<Mensaje['clase'], string>> = {
  GetS: 'Pide la línea para leerla. La S es de compartida, *shared*.',
  GetM: 'Pide la línea para escribir en ella. La M es de modificada, y quien la tenga se queda sin su copia.',
  PutM: 'Devuelve a la memoria una línea que estaba en M.',
  PutO: 'Devuelve a la memoria una línea que estaba en O. Puede quedar alguna copia en S.',
  PutE: 'Avisa de que ya no tiene una línea que estaba en E. No la manda, porque la memoria tiene lo mismo.',
  PutS: 'Avisa de que ya no tiene una línea que estaba en S, para que el directorio la borre de su lista.',
  'Fwd-GetS': 'El directorio reenvía la petición a quien responde de la línea, para que la comparta.',
  'Fwd-GetM': 'El directorio reenvía la petición a quien responde de la línea, para que la entregue.',
  Inv: 'El directorio le dice que tire su copia, porque otro núcleo va a escribir.',
  'Inv-Ack': 'Confirma que ha tirado su copia.',
  Datos: 'Lleva la línea entera, con todas sus variables.',
  'Put-Ack': 'El directorio confirma que lo ha apuntado.',
};

const desde = (lugar: Lugar): string => (lugar === 'memoria' ? 'de la memoria' : `del núcleo ${lugar}`);
const hasta = (lugares: readonly Lugar[]): string =>
  lugares.length > 2
    ? 'a todos'
    : enumerar(lugares.map((lugar) => (lugar === 'memoria' ? 'a la memoria' : `al núcleo ${lugar}`)));
const idDeLugar = (lugar: Lugar): IdPieza => (lugar === 'memoria' ? 'memoria' : `nucleo-${lugar}`);

const conDirectorio = ({ configuracion }: Estado): boolean => configuracion.protocolo === 'directorio';

function laRed(estado: Estado): PiezaViva {
  const { mensajes, cuentas } = estado.sistema;
  const directorio = conDirectorio(estado);
  return {
    id: 'red',
    padre: null,
    nombre: directorio ? 'Red' : 'Bus',
    ingles: directorio ? 'network' : 'bus',
    valor: mensajes.length === 0 ? 'sin mensajes' : contar(mensajes.length, 'mensaje'),
    explicacion: directorio
      ? 'Cada mensaje va solo a quien lo tiene que recibir. Los demás núcleos no se enteran.'
      : 'Lo que se dice aquí lo oyen todas las cachés y la memoria, y solo cabe una petición cada vez.',
    cifras: [
      { nombre: 'Peticiones', valor: numeroEscrito(cuentas.peticiones), categoria: 'ilustracion' },
      { nombre: 'Mensajes', valor: numeroEscrito(cuentas.mensajes), categoria: 'ilustracion' },
      {
        nombre: 'Búsquedas por encargo de otro núcleo',
        valor: numeroEscrito(cuentas.busquedas),
        categoria: 'ilustracion',
      },
      { nombre: 'Copias invalidadas', valor: numeroEscrito(cuentas.invalidadas), categoria: 'ilustracion' },
      {
        nombre: 'Copias pedidas otra vez por la variable de al lado',
        valor: numeroEscrito(cuentas.falsas),
        categoria: 'ilustracion',
      },
    ],
    partes: mensajes.map(idDeMensaje),
    relaciones: [],
    cita: { recurso: PRIMER, lugar: directorio ? '§8.1, p. 151' : '§7.1, p. 107' },
  };
}

function elMensaje(estado: Estado, cual: string, trozo: string | undefined): PiezaViva | null {
  const mensaje = estado.sistema.mensajes.find((otro) => String(otro.numero) === cual);
  if (mensaje === undefined) return null;
  const { clase, de, para, linea, datos, acuses, exclusiva } = mensaje;
  const id = idDeMensaje(mensaje);
  const suya = deQuienEs(mensaje);
  if (trozo !== undefined) {
    if (datos === null || suya !== null) return null;
    return trozoDeLinea(estado, { id: `${id}/${trozo}`, padre: id, linea, datos, vale: true }, trozo);
  }
  const notas = [
    ...(exclusiva ? ['es la única copia'] : []),
    ...(acuses > 0 ? [`hay que esperar ${contar(acuses, 'acuse')}`] : []),
  ];
  return {
    id,
    padre: 'red',
    nombre: `Mensaje ${clase}`,
    valor: `línea ${linea}, ${desde(de)} ${hasta(para)}`,
    explicacion: `${QUE_ES[clase]}${notas.length === 0 ? '' : ` Lleva escrito que ${enumerar(notas)}.`}`,
    partes:
      datos === null ? [] : suya === null ? dentroDeLaLinea(estado, id, linea) : [idDeCopia(suya, linea)],
    relaciones: [
      ...para.map((lugar): RelacionViva => ({
        tipo: 'apunta',
        hacia: idDeLugar(lugar),
        explicacion: 'Va hacia aquí.',
      })),
      { tipo: 'describe', hacia: `memoria/linea-${linea}`, explicacion: 'Trata de esta línea.' },
    ],
  };
}

const APUNTES: Readonly<Record<LineaDeMemoria['apunte'], string>> = {
  nadie: 'no la tiene nadie',
  repartida: 'repartida para leer',
  'con-dueno': 'responde de ella una caché',
};

/** Lo que tiene apuntado, con nombres si es un directorio. */
function apunteCompleto({ apunte, dueno, lectores }: LineaDeMemoria): string {
  if (dueno !== null) return `responde ${losNucleos([dueno])}`;
  if (lectores.length === 0) return APUNTES[apunte];
  return lectores.length === 1
    ? `la tiene para leer ${losNucleos(lectores)}`
    : `la tienen para leer ${losNucleos(lectores)}`;
}

function laMemoria(estado: Estado): PiezaViva {
  const { memoria, cuentas } = estado.sistema;
  const directorio = conDirectorio(estado);
  return {
    id: 'memoria',
    padre: null,
    nombre: directorio ? 'Memoria y directorio' : 'Memoria',
    valor: contar(memoria.length, 'línea'),
    explicacion: directorio
      ? 'Guarda los datos y, al lado de cada línea, la lista de núcleos que la tienen.'
      : 'De cada línea sabe si está repartida o si responde de ella alguna caché, pero no cuál.',
    cifras: [
      {
        nombre: 'Líneas que ha mandado',
        valor: numeroEscrito(cuentas.deLaMemoria),
        categoria: 'ilustracion',
      },
      {
        nombre: 'Líneas que ha recibido, traigan algo nuevo o no',
        valor: numeroEscrito(cuentas.aLaMemoria),
        categoria: 'ilustracion',
      },
      {
        nombre: 'Líneas que han ido de una caché a otra',
        valor: numeroEscrito(cuentas.entreCaches),
        categoria: 'ilustracion',
      },
    ],
    partes: memoria.map((_, linea) => `memoria/linea-${linea}`),
    relaciones: [],
  };
}

/** Si lo que hay en la memoria es lo último que se ha escrito en esa línea. */
export function memoriaAlDia({ sistema, configuracion: { variables } }: Estado, linea: number): boolean {
  const { datos } = enMemoria(sistema, linea);
  return variablesDeLaLinea(variables, linea).every(
    (variable, sitio) => datos[sitio]?.version === sistema.vigente[variable]?.version,
  );
}

function laLineaEnMemoria(estado: Estado, linea: number, trozo: string | undefined): PiezaViva | null {
  const cual = estado.sistema.memoria[linea];
  if (cual === undefined) return null;
  const id: IdPieza = `memoria/linea-${linea}`;
  const { datos, dueno, lectores } = cual;
  if (trozo !== undefined) {
    const { variables } = estado.configuracion;
    const sitio = variablesDeLaLinea(variables, linea).findIndex((variable) => trozo === `dato-${variable}`);
    const variable = variablesDeLaLinea(variables, linea)[sitio];
    const vale =
      variable === undefined || datos[sitio]?.version === estado.sistema.vigente[variable]?.version;
    return trozoDeLinea(estado, { id: `${id}/${trozo}`, padre: id, linea, datos, vale }, trozo);
  }
  const alDia = memoriaAlDia(estado, linea);
  return {
    id,
    padre: 'memoria',
    nombre: `Línea ${linea}, en la memoria`,
    valor: `${apunteCompleto(cual)}${alDia ? '' : ', atrasada'}`,
    explicacion: alDia
      ? 'Tiene lo último que se ha escrito.'
      : 'Una caché ha escrito en su copia y todavía no la ha mandado aquí.',
    termino: 'linea-de-cache',
    partes: dentroDeLaLinea(estado, id, linea),
    relaciones: [...(dueno === null ? [] : [dueno]), ...lectores].map((nucleo): RelacionViva => ({
      tipo: 'apunta',
      hacia: idDeCopia(nucleo, linea),
      explicacion: 'El directorio tiene apuntado que hay una copia aquí.',
    })),
  };
}

// ---------------------------------------------------------------------------------------------------
// La tabla

const COLUMNAS: Readonly<Record<Columna, string>> = {
  leer: 'El núcleo lee',
  escribir: 'El núcleo escribe',
  echar: 'Hace falta el sitio',
  GetS: 'Otro la pide para leer',
  GetM: 'Otro la pide para escribir',
};

const esPropia = (columna: Columna): columna is (typeof PROPIOS)[number] =>
  PROPIOS.some((propia) => propia === columna);

function enPalabrasPropia(
  { mensaje, queda, siEstaSola, conLaLinea }: CasillaPropia,
  estado: EstadoDeCopia,
  columna: Columna,
): string {
  if (mensaje !== null) {
    const destino =
      siEstaSola === undefined ? queda : `${queda}, o a ${siEstaSola} si la memoria dice que es la única`;
    if (columna === 'echar') return `Manda ${mensaje}${conLaLinea ? ' con la línea' : ''}`;
    return `Pide ${mensaje} y pasa a ${destino}`;
  }
  if (columna === 'echar') return estado === 'I' ? 'Nada' : 'La tira';
  return estado === queda ? 'La usa' : `La usa y pasa a ${queda}`;
}

function enPalabrasAjena({ queda, manda }: CasillaAjena, estado: EstadoDeCopia): string {
  if (manda.length === 0) return estado === queda ? 'Nada' : `Pasa a ${queda}`;
  const lugares = manda.length === 2 ? 'a quien la pide y a la memoria' : 'a quien la pide';
  return `La manda ${lugares}${estado === queda ? '' : ` y pasa a ${queda}`}`;
}

export function enPalabras(protocolo: Protocolo, estado: EstadoDeCopia, columna: Columna): string {
  const fila = filaDe(protocolo, estado);
  return esPropia(columna)
    ? enPalabrasPropia(fila[columna], estado, columna)
    : enPalabrasAjena(fila[columna], estado);
}

function laTabla(estado: Estado, trozos: readonly string[]): PiezaViva | null {
  const { protocolo } = estado.configuracion;
  const cita: Cita = { recurso: PRIMER, lugar: TABLA_DEL_LIBRO[protocolo] };
  const suyos = estadosDe(protocolo);
  const [letra, cual] = trozos;
  if (letra === undefined) {
    return {
      id: 'tabla',
      padre: null,
      nombre: `Tabla de ${NOMBRES_DE_PROTOCOLO[protocolo]}`,
      valor: contar(suyos.length, 'estado'),
      explicacion:
        'Todas las cachés siguen esta tabla, y con eso basta para que se pongan de acuerdo. Es la misma que usa la simulación.',
      termino: 'protocolo-de-espionaje',
      partes: suyos.map(idDeFila),
      relaciones: estado.casillas.map((casilla): RelacionViva => ({
        tipo: 'apunta',
        hacia: casilla,
        explicacion: 'Se ha usado en el último paso.',
      })),
      cita,
    };
  }
  const fila = suyos.find((otro) => otro.toLowerCase() === letra);
  if (fila === undefined) return null;
  const id = idDeFila(fila);
  if (cual === undefined) {
    const { nombre, ingles } = NOMBRES_DE_ESTADO[fila];
    return {
      id,
      padre: 'tabla',
      nombre: `${fila}: ${nombre.toLowerCase()}`,
      ingles,
      valor: fila,
      explicacion: QUE_PERMITE[fila],
      partes: [...PROPIOS, ...AJENOS].map((columna) => idDeCasilla({ estado: fila, columna })),
      relaciones: [],
      cita: { recurso: PRIMER, lugar: '§6.4.1, pp. 97-99' },
    };
  }
  const columna = [...PROPIOS, ...AJENOS].find((otra) => otra.toLowerCase() === cual);
  if (columna === undefined) return null;
  // En sus tablas, el libro junta con PutM las devoluciones de E y de O, y lo avisa. Aquí van separadas.
  const separada = columna === 'echar' && (fila === 'E' || fila === 'O');
  return {
    id: idDeCasilla({ estado: fila, columna }),
    padre: id,
    nombre: COLUMNAS[columna],
    valor: enPalabras(protocolo, fila, columna),
    explicacion: `Lo que hace una caché que tiene la línea en ${fila}. Vale para cualquier núcleo y cualquier línea.${
      separada ? ' El libro junta aquí esta devolución con PutM para que la tabla sea más corta.' : ''
    }`,
    partes: [],
    relaciones: [],
    cita: separada ? { recurso: PRIMER, lugar: 'tabla 6.4, p. 102' } : cita,
  };
}

// ---------------------------------------------------------------------------------------------------

export const piezas = ({ configuracion }: Estado): readonly IdPieza[] => [
  ...configuracion.programas.map((_, nucleo) => `nucleo-${nucleo}`),
  'red',
  'memoria',
  'tabla',
];

/** El número que sigue a una clase de pieza: el 2 de `linea-2`. `null` si no es así. */
function numeroDe(trozo: string | undefined, clase: string): number | null {
  const cifras = trozo?.startsWith(`${clase}-`) === true ? trozo.slice(clase.length + 1) : '';
  return /^(?:0|[1-9]\d*)$/u.test(cifras) ? Number(cifras) : null;
}

function buscar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [primero = '', segundo, tercero, ...sobra] = id.split('/');
  if (sobra.length > 0) return null;
  if (primero === 'tabla')
    return laTabla(
      estado,
      [segundo, tercero].filter((trozo) => trozo !== undefined),
    );
  const nucleo = numeroDe(primero, 'nucleo');
  if (nucleo !== null) {
    if (segundo === undefined) return elNucleo(estado, nucleo);
    if (segundo === 'programa') return elPrograma(estado, nucleo, tercero);
    const linea = numeroDe(segundo, 'linea');
    if (linea === null) return null;
    if (tercero === undefined) return laCopia(estado, nucleo, linea);
    const mensaje = deCamino(estado, nucleo, linea);
    const { datos, estado: suyo } =
      mensaje === null ? copiaDe(estado.sistema, nucleo, linea) : { ...mensaje, estado: 'S' as const };
    if (datos === null) return null;
    const padre = idDeCopia(nucleo, linea);
    return trozoDeLinea(estado, { id, padre, linea, datos, vale: sePuedeLeer(suyo) }, tercero);
  }
  if (primero === 'memoria') {
    if (segundo === undefined) return laMemoria(estado);
    const linea = numeroDe(segundo, 'linea');
    return linea === null ? null : laLineaEnMemoria(estado, linea, tercero);
  }
  if (tercero !== undefined) return null;
  if (primero === 'red') return segundo === undefined ? laRed(estado) : null;
  const mensaje = numeroDe(primero, 'mensaje');
  return mensaje === null ? null : elMensaje(estado, String(mensaje), segundo);
}

export const examinar = recordarPiezas(buscar);
