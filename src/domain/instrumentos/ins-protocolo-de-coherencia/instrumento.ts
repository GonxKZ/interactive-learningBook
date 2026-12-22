/**
 * La misma lista de lecturas y escrituras, atendida a la vez por MSI, MESI y MOESI.
 *
 * El modelo está en `protocolo.ts`. Aquí se le pone nombre a lo que ocurre, se reparte en piezas que se pueden señalar
 * y se preparan las escenas. El lector puede colar un acceso suyo en cualquier momento: la lista espera.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { BYTES_POR_LINEA, PROTOCOLOS, atender, empezar } from './protocolo.ts';
import type {
  Acceso,
  Copia,
  Estado as Letra,
  Hecho,
  Linea,
  Protocolo,
  Sistema,
  Variable,
} from './protocolo.ts';

export interface Configuracion {
  readonly nucleos: number;
  readonly variables: readonly Variable[];
  /** Lo que ocurre, por orden, si nadie interviene. */
  readonly lista: readonly Acceso[];
}

export interface Estado {
  /** Uno por protocolo, en el orden de `PROTOCOLOS`. */
  readonly sistemas: readonly Sistema[];
  readonly pendientes: readonly Acceso[];
}

export type Suceso =
  | {
      readonly tipo: 'atendido';
      readonly acceso: Acceso;
      readonly nombre: string;
      /** Los protocolos en los que ha pasado lo mismo. */
      readonly protocolos: readonly Protocolo[];
      readonly hecho: Hecho;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'no-existe'; readonly acceso: Acceso };

const SIGLAS: Readonly<Record<Protocolo, string>> = { msi: 'MSI', mesi: 'MESI', moesi: 'MOESI' };

const LETRAS: Readonly<Record<Letra, string>> = {
  M: 'Modificada: es la única copia buena, y este núcleo puede leerla y escribirla sin avisar.',
  O: 'En propiedad: la comparten varios, la memoria está atrasada y a este núcleo le toca contestar por ella.',
  E: 'Exclusiva: es la única copia y la memoria está al día. Para escribir pasa a M sin avisar.',
  S: 'Compartida: se puede leer. Para escribir hay que pedir permiso, porque puede tenerla otro.',
  I: 'Inválida: no hay copia, o la que hay ya no vale.',
};

const enLista = (nombres: readonly string[]): string =>
  nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1) ?? ''}`;

const mismaCosa = (una: unknown, otra: unknown): boolean => JSON.stringify(una) === JSON.stringify(otra);

const mismoAcceso = (uno: Acceso, otro: Acceso | undefined): boolean =>
  uno.nucleo === otro?.nucleo && uno.clase === otro.clase && uno.variable === otro.variable;

/** Las piezas de un sistema que un paso ha dejado distintas. */
function cambiadas(antes: Sistema, despues: Sistema): readonly string[] {
  const { protocolo } = despues;
  const deLineas = despues.lineas.flatMap((linea, l) => {
    const previa = antes.lineas[l];
    const copias = linea.copias.flatMap((copia, n) =>
      mismaCosa(copia, previa?.copias[n]) ? [] : [`${protocolo}/nucleo-${n}/linea-${l}`],
    );
    return mismaCosa(linea.memoria, previa?.memoria)
      ? copias
      : [...copias, `${protocolo}/memoria/linea-${l}`];
  });
  return mismaCosa(antes.totales, despues.totales) ? deLineas : [...deLineas, `${protocolo}/cuentas`];
}

function reducir(estado: Estado, acceso: Acceso): { estado: Estado; sucesos: readonly Suceso[] } {
  const pasos = estado.sistemas.map((antes) => ({ antes, ...atender(antes, acceso) }));
  const sucesos = pasos.reduce<readonly Suceso[]>((lista, { antes, sistema, hecho }) => {
    if (hecho === null) return lista;
    const piezas = cambiadas(antes, sistema);
    const igual = lista.findIndex((otro) => otro.tipo === 'atendido' && mismaCosa(otro.hecho, hecho));
    const previo = lista[igual];
    if (previo?.tipo === 'atendido')
      return lista.with(igual, {
        ...previo,
        protocolos: [...previo.protocolos, sistema.protocolo],
        piezas: [...previo.piezas, ...piezas],
      });
    const nombre = sistema.variables[acceso.variable]?.nombre ?? '';
    return [...lista, { tipo: 'atendido', acceso, nombre, protocolos: [sistema.protocolo], hecho, piezas }];
  }, []);
  if (sucesos.length === 0) return { estado, sucesos: [{ tipo: 'no-existe', acceso }] };
  const [primero, ...resto] = estado.pendientes;
  return {
    estado: {
      sistemas: pasos.map(({ sistema }) => sistema),
      pendientes: mismoAcceso(acceso, primero) ? resto : estado.pendientes,
    },
    sucesos,
  };
}

const quienDa = (da: Hecho['da']): string => (da === 'memoria' ? 'la memoria' : `el núcleo ${da ?? ''}`);

function contar({ peticion, motivo, da, invalidados, escribeMemoria, callado }: Hecho): string {
  if (callado) return 'pasa de E a M sin avisar a nadie';
  if (peticion === null) return 'acierta en su copia y no sale ningún mensaje';
  const frases = [`sale un ${peticion === 'leer' ? 'GetS' : 'GetM'}`];
  if (da !== null) frases.push(`contesta ${quienDa(da)}`);
  if (invalidados.length > 0) {
    const quienes = enLista(invalidados.map((n) => `${n}`));
    frases.push(
      invalidados.length === 1
        ? `el núcleo ${quienes} pierde su copia`
        : `los núcleos ${quienes} pierden su copia`,
    );
  }
  if (escribeMemoria) frases.push('la línea se escribe en la memoria');
  const texto = enLista(frases);
  return motivo === 'falsa' ? `${texto}, aunque el otro no había tocado ese dato` : texto;
}

const verbo = ({ clase }: Acceso): string => (clase === 'lee' ? 'lee' : 'escribe en');

const valoresDe = ({ variables }: Sistema, numero: number, valores: readonly number[]): string =>
  variables
    .flatMap(({ nombre, byte }, i) =>
      Math.floor(byte / BYTES_POR_LINEA) === numero ? [`${nombre} = ${valores[i] ?? 0}`] : [],
    )
    .join(', ');

const RELACIONES: Readonly<Record<Letra, Omit<RelacionViva, 'hacia'> | null>> = {
  M: { tipo: 'posee', explicacion: 'Tiene la única copia buena y puede cambiarla sin avisar.' },
  O: { tipo: 'posee', explicacion: 'Responde de ella: la copia de la memoria está atrasada.' },
  E: { tipo: 'copia', explicacion: 'Es igual que la de la memoria, y no la tiene nadie más.' },
  S: { tipo: 'copia', explicacion: 'Se trajo de allí o de otra caché, para leerla.' },
  I: null,
};

function examinarLinea(sistema: Sistema, copia: Copia, nucleo: number, numero: number): PiezaViva {
  const { protocolo } = sistema;
  const relacion = RELACIONES[copia.estado];
  const contenido = copia.valores === null ? 'vacía' : valoresDe(sistema, numero, copia.valores);
  return {
    id: `${protocolo}/nucleo-${nucleo}/linea-${numero}`,
    padre: `${protocolo}/nucleo-${nucleo}`,
    nombre: `Línea ${numero} en el núcleo ${nucleo}`,
    valor: `${copia.estado}, ${contenido}`,
    explicacion: LETRAS[copia.estado],
    termino: 'linea-de-cache',
    partes: [],
    relaciones: relacion === null ? [] : [{ ...relacion, hacia: `${protocolo}/memoria/linea-${numero}` }],
  };
}

function examinarMemoria(sistema: Sistema, linea: Linea, numero: number): PiezaViva {
  const atrasada = linea.copias.some(({ estado }) => estado === 'M' || estado === 'O');
  return {
    id: `${sistema.protocolo}/memoria/linea-${numero}`,
    padre: `${sistema.protocolo}/memoria`,
    nombre: `Línea ${numero} en la memoria`,
    valor: valoresDe(sistema, numero, linea.memoria),
    explicacion: atrasada
      ? 'Está atrasada: hay un núcleo que tiene una copia más nueva.'
      : 'Está al día: ningún núcleo tiene nada más nuevo.',
    partes: [],
    relaciones: [],
  };
}

function examinarCuentas({ protocolo, totales }: Sistema): PiezaViva {
  const cifra = (nombre: string, valor: number) => ({
    nombre,
    valor: `${valor}`,
    categoria: 'ilustracion' as const,
  });
  return {
    id: `${protocolo}/cuentas`,
    padre: protocolo,
    nombre: 'Las cuentas',
    valor: `${totales.peticiones} ${totales.peticiones === 1 ? 'petición' : 'peticiones'}`,
    explicacion: 'Lo que ha costado atender la lista hasta aquí.',
    cifras: [
      cifra('Copias invalidadas', totales.invalidaciones),
      cifra('Viajes de una caché a otra', totales.entreCaches),
      cifra('Escrituras en memoria', totales.escriturasEnMemoria),
      cifra('Peticiones por compartición verdadera', totales.verdaderas),
      cifra('Peticiones por compartición falsa', totales.falsas),
    ],
    partes: [],
    relaciones: [],
  };
}

const RESUMENES: Readonly<Record<Protocolo, string>> = {
  msi: 'Tres estados. Quien lee se queda la línea compartida, aunque no la tenga nadie más.',
  mesi: 'Añade el estado exclusivo, con el que se escribe sin pedir permiso si nadie más tiene la línea.',
  moesi:
    'Añade el estado en propiedad, con el que se comparte una línea modificada sin pasar por la memoria.',
};

function examinar({ sistemas }: Estado, id: string): PiezaViva | null {
  const [cual, donde, que, ...sobra] = id.split('/');
  const sistema = sistemas.find(({ protocolo }) => protocolo === cual);
  if (sistema === undefined || sobra.length > 0) return null;
  const { protocolo, lineas } = sistema;
  const nucleos = lineas[0]?.copias.length ?? 0;
  if (donde === undefined)
    return {
      id: protocolo,
      padre: null,
      nombre: SIGLAS[protocolo],
      valor: `${protocolo.length} estados`,
      explicacion: RESUMENES[protocolo],
      termino: protocolo === 'mesi' ? 'protocolo-mesi' : 'coherencia-de-cache',
      partes: [
        ...Array.from({ length: nucleos }, (_, n) => `${protocolo}/nucleo-${n}`),
        `${protocolo}/memoria`,
        `${protocolo}/cuentas`,
      ],
      relaciones: [],
    };
  if (donde === 'cuentas') return que === undefined ? examinarCuentas(sistema) : null;

  const nucleo = Number(/^nucleo-(\d)$/u.exec(donde)?.[1]);
  const esMemoria = donde === 'memoria';
  if (!esMemoria && !(nucleo < nucleos)) return null;
  if (que === undefined)
    return {
      id: `${protocolo}/${donde}`,
      padre: protocolo,
      nombre: esMemoria ? 'La memoria' : `Núcleo ${nucleo}`,
      valor: `${lineas.length} ${lineas.length === 1 ? 'línea' : 'líneas'}`,
      explicacion: esMemoria
        ? 'El sitio común. Aquí hace también de caché de todos, la L3.'
        : 'Un núcleo con su caché, que oye todas las peticiones de los otros.',
      partes: lineas.map((_, l) => `${protocolo}/${donde}/linea-${l}`),
      relaciones: [],
    };

  const numero = Number(/^linea-(\d)$/u.exec(que)?.[1]);
  const linea = lineas[numero];
  if (linea === undefined) return null;
  if (esMemoria) return examinarMemoria(sistema, linea, numero);
  const copia = linea.copias[nucleo];
  return copia === undefined ? null : examinarLinea(sistema, copia, nucleo, numero);
}

const cadaLinea = ({ sistemas }: Estado, cumple: (linea: Linea) => boolean): boolean =>
  sistemas.every(({ lineas }) => lineas.every(cumple));

/** Lo último que se ha escrito en cada variable de la línea, esté donde esté. */
const vigentes = ({ copias, memoria }: Linea): readonly number[] =>
  copias.find(({ estado }) => estado === 'M' || estado === 'O')?.valores ?? memoria;

const motor: Motor<Configuracion, Estado, Acceso, Suceso> = {
  id: 'ins-protocolo-de-coherencia',
  iniciar: ({ nucleos, variables, lista }) => ({
    sistemas: PROTOCOLOS.map((protocolo) => empezar(protocolo, nucleos, variables)),
    pendientes: lista,
  }),
  reducir,
  siguiente: ({ pendientes }) => pendientes[0] ?? null,
  describir: (acceso, { sistemas }) =>
    `El núcleo ${acceso.nucleo} ${verbo(acceso)} \`${sistemas[0]?.variables[acceso.variable]?.nombre ?? '?'}\``,
  narrar: (suceso) => {
    const { acceso } = suceso;
    if (suceso.tipo === 'no-existe')
      return { texto: `No hay ningún núcleo ${acceso.nucleo} con una variable número ${acceso.variable}.` };
    const quienes =
      suceso.protocolos.length === PROTOCOLOS.length
        ? 'los tres'
        : enLista(suceso.protocolos.map((protocolo) => SIGLAS[protocolo]));
    return {
      texto: `El núcleo ${acceso.nucleo} ${verbo(acceso)} \`${suceso.nombre}\`. En ${quienes}, ${contar(suceso.hecho)}.`,
      categoria: 'ilustracion',
      piezas: suceso.piezas,
    };
  },
  piezas: () => PROTOCOLOS,
  examinar,
  invariantes: [
    {
      nombre: 'cada línea tiene un solo núcleo que puede escribirla, o varios que solo pueden leerla',
      seCumple: (estado) =>
        cadaLinea(estado, ({ copias }) => {
          const validas = copias.filter(({ estado: letra }) => letra !== 'I');
          return validas.length < 2 || validas.every(({ estado: letra }) => letra === 'S' || letra === 'O');
        }),
    },
    {
      nombre: 'toda copia que se puede leer guarda lo último que se ha escrito',
      seCumple: (estado) =>
        cadaLinea(estado, (linea) =>
          linea.copias.every(
            ({ estado: letra, valores }) => letra === 'I' || mismaCosa(valores, vigentes(linea)),
          ),
        ),
    },
    {
      nombre: 'los tres protocolos calculan lo mismo',
      seCumple: ({ sistemas }) =>
        new Set(sistemas.map(({ lineas }) => JSON.stringify(lineas.map(vigentes)))).size <= 1,
    },
  ],
};

const A: Variable = { nombre: 'a', byte: 0 };
const B: Variable = { nombre: 'b', byte: 8 };
const lee = (nucleo: number, variable = 0): Acceso => ({ nucleo, clase: 'lee', variable });
const escribe = (nucleo: number, variable = 0): Acceso => ({ nucleo, clase: 'escribe', variable });
const repetir = (veces: number, accesos: readonly Acceso[]): readonly Acceso[] =>
  Array.from({ length: veces }, () => accesos).flat();

const VECES = 5;
const A_TURNOS = repetir(VECES, [escribe(0, 0), escribe(1, 1)]);
const CUATRO_LINEAS: readonly Variable[] = ['a', 'b', 'c', 'd'].map((nombre, i) => ({
  nombre,
  byte: i * BYTES_POR_LINEA,
}));

const totalesDe = ({ sistemas }: Estado, protocolo: Protocolo) =>
  sistemas.find((sistema) => sistema.protocolo === protocolo)?.totales;
const escrituras = (estado: Estado, protocolo: Protocolo): number =>
  totalesDe(estado, protocolo)?.escriturasEnMemoria ?? 0;
const peticiones = (estado: Estado, protocolo: Protocolo): number =>
  totalesDe(estado, protocolo)?.peticiones ?? 0;
const falsas = (estado: Estado): number => totalesDe(estado, 'mesi')?.falsas ?? 0;

export const mesaDeProtocolos: Mesa<Configuracion, Estado, Acceso, Suceso> = {
  ficha: {
    id: 'ins-protocolo-de-coherencia',
    titulo: 'La misma lista de accesos con tres protocolos',
    resumen: 'Dos núcleos leen y escriben, y MSI, MESI y MOESI llevan cada uno sus cuentas.',
    representa: [
      'Los estados estables de MSI, MESI y MOESI, con las cachés unidas por un bus.',
      'De cada petición, quién contesta, quién pierde su copia y si la línea pasa por la memoria.',
      'Una petición de una línea perdida es verdadera si lo que se busca ha cambiado desde entonces, y falsa si sigue igual.',
    ],
    omite: [
      'Los estados de paso: cada petición termina antes de que empiece la siguiente.',
      'La cola de escrituras de cada núcleo, que en una máquina de verdad junta muchas sumas en cada viaje.',
      'Los reemplazos: las cachés son tan grandes que nunca echan una línea, y por eso las cuentas de escrituras en memoria salen más bajas que en una máquina.',
      'El tiempo que tarda cada mensaje. Se cuentan, no se cronometran.',
      'Las molestias del vecino que no quitan la línea. Si lee su dato mientras este núcleo la tiene en M, la baja a S y obliga a pedir permiso otra vez. Esa petición sale apuntada como permiso y no como compartición falsa.',
    ],
    fuentes: [
      {
        recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed',
        lugar: '§6.4.1, tabla 7.5 y figuras 7.1, 7.4 y 7.6',
      },
      { recurso: '17-2023-cmu-15418-lec10-coherence', lugar: 'diapositivas 50 y 51' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'uno-escribe-y-otro-lee',
      titulo: 'Uno escribe y otro lee',
      invitacion:
        'El núcleo 0 escribe y el núcleo 1 lee lo que ha escrito, cinco veces. Mira en cada protocolo cuántas veces se escribe la línea en la memoria.',
      configuracion: { nucleos: 2, variables: [A], lista: repetir(VECES, [escribe(0), lee(1)]) },
      horizonte: 2 * VECES,
      fotogramas: [0, 1, 2, 3, 2 * VECES],
      prediccion: {
        pregunta: '¿Cuántas veces escribe MESI la línea en la memoria a lo largo de estos diez accesos?',
        opciones: ['Ninguna', 'Una', 'Cinco', 'Diez'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const cuantas = escrituras(estado, 'mesi');
          return [1, VECES, 2 * VECES].filter((tope) => cuantas >= tope).length;
        },
        explicacion: ([{ estado }]) =>
          `MSI y MESI la escriben ${escrituras(estado, 'mesi')} veces, una por cada lectura, porque en S la memoria tiene que estar al día. MOESI la escribe ${escrituras(estado, 'moesi')} veces: el núcleo 0 se queda en O y contesta él.`,
      },
    },
    {
      id: 'dos-contadores-a-turnos',
      titulo: 'Dos contadores en la misma línea o en dos',
      invitacion:
        'Cada núcleo suma solo en su contador. Compara lo que pasa cuando están pegados y cuando cada uno tiene su línea.',
      configuracion: { nucleos: 2, variables: [A, B], lista: A_TURNOS },
      comparar: {
        rotulos: ['`b` en el byte 8', '`b` en el byte 64'],
        configuracion: {
          nucleos: 2,
          variables: [A, { nombre: 'b', byte: BYTES_POR_LINEA }],
          lista: A_TURNOS,
        },
      },
      horizonte: 2 * VECES,
      fotogramas: [0, 1, 2, 3, 2 * VECES],
      prediccion: {
        pregunta: '¿En qué historia vuelve un núcleo a pedir la línea sin que nadie haya tocado su contador?',
        opciones: ['En ninguna', 'Solo con `b` en el byte 8', 'Solo con `b` en el byte 64', 'En las dos'],
        segun: 'las-dos-historias',
        correcta: ([juntos, separados]) =>
          (falsas(juntos.estado) > 0 ? 1 : 0) + (falsas(separados.estado) > 0 ? 2 : 0),
        explicacion: ([juntos, separados]) =>
          `Con los dos en la misma línea hay ${falsas(juntos.estado)} peticiones por compartición falsa. Con uno en cada línea hay ${falsas(separados.estado)}. Los contadores y las sumas son los mismos.`,
      },
    },
    {
      id: 'leer-y-escribir-a-solas',
      titulo: 'Un núcleo solo recorre cuatro líneas',
      invitacion:
        'El núcleo 0 lee un dato de cada línea y lo escribe. Nadie más toca nada. Mira qué hace MSI en cada escritura.',
      configuracion: {
        nucleos: 2,
        variables: CUATRO_LINEAS,
        lista: CUATRO_LINEAS.flatMap((_, i) => [lee(0, i), escribe(0, i)]),
      },
      horizonte: 2 * CUATRO_LINEAS.length,
      fotogramas: [0, 1, 2, 2 * CUATRO_LINEAS.length],
      prediccion: {
        pregunta: '¿Cuántas peticiones le ahorra a MESI el estado exclusivo?',
        opciones: ['Ninguna', 'Una por línea', 'Dos por línea'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) =>
          (peticiones(estado, 'msi') - peticiones(estado, 'mesi')) / CUATRO_LINEAS.length,
        explicacion: ([{ estado }]) =>
          `MSI hace ${peticiones(estado, 'msi')} peticiones, una para leer y otra para escribir en cada línea. MESI hace ${peticiones(estado, 'mesi')}, porque al leer sabe que nadie más tiene la línea.`,
      },
    },
    {
      id: 'cinco-accesos',
      titulo: 'Cinco accesos a una línea',
      invitacion:
        'Es la lista del ejercicio a lápiz. Apunta antes los estados de cada núcleo y comprueba después. También puedes añadir accesos tuyos.',
      configuracion: {
        nucleos: 2,
        variables: [A],
        lista: [lee(0), lee(1), escribe(0), lee(1), escribe(1)],
      },
      horizonte: 5,
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
  ],
};

export default registrar(mesaDeProtocolos);
