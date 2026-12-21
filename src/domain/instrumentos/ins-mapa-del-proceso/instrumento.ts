/**
 * Instrumento «El mapa del proceso»: las regiones de memoria de un programa, desde que `execve` abandona
 * la memoria vieja hasta que `main` abre su primer archivo.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  Escenario,
  Finales,
  Invariante,
  Narracion,
  PiezaViva,
  RelacionViva,
} from '../../laboratorios/nucleo/motor.ts';
import type { Forma } from './archivos.ts';
import { PAGINA, hexadecimal } from './memoria.ts';
import type { Region } from './memoria.ts';
import { DUENOS, duenoDe, grupoDe, kib, nombreDe, pistaDe, porQueNo } from './nombres.ts';
import type { Dueno } from './nombres.ts';
import { cabecerasDe, darPaso, enBlanco, pasosDe, trasLosPasos } from './pasos.ts';
import { contarPaso, enCifras, tituloDe } from './textos.ts';
import type { PasoDado } from './textos.ts';

const ID = 'ins-mapa-del-proceso';

export interface Configuracion {
  readonly forma: Forma;
  /** 0 es con las direcciones fijas; de 1 en adelante, una ejecución de verdad con las suyas. */
  readonly lanzamiento: number;
  /** El mapa llega terminado y sin nombres, y el lector los pone. */
  readonly adivinar: boolean;
}

export interface Estado extends Configuracion {
  readonly hechos: number;
  /** De abajo arriba. */
  readonly regiones: readonly Region[];
  /** Los grupos de regiones que ya tienen nombre. Solo cuentan al adivinar. */
  readonly nombrados: readonly string[];
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'nombrar'; readonly region: string; readonly dueno: Dueno }
  | { readonly tipo: 'descubrir'; readonly region: string };

export type Suceso =
  | (PasoDado & {
      readonly tipo: 'paso';
      /** Lo que habría escrito `strace`; `null` mientras trabaja `execve`. */
      readonly llamada: string | null;
    })
  | {
      readonly tipo: 'acierta' | 'descubre';
      readonly region: Region;
      /** Todas las que se han nombrado a la vez. */
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'no-es'; readonly motivo: string }
  | {
      readonly tipo: 'ya-tiene-nombre' | 'todas-tienen-nombre' | 'no-existe' | 'completo';
    };

const iniciar = (configuracion: Configuracion): Estado => {
  const { forma, lanzamiento, adivinar } = configuracion;
  const hechos = adivinar ? pasosDe(forma).length : 0;
  return {
    forma,
    lanzamiento,
    adivinar,
    hechos,
    regiones: adivinar ? trasLosPasos(forma, lanzamiento, hechos) : enBlanco,
    nombrados: [],
  };
};

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const nada = (estado: Estado, suceso: Suceso): Hecho => ({ estado, sucesos: [suceso] });

function avanzar(estado: Estado): Hecho {
  const paso = pasosDe(estado.forma)[estado.hechos];
  if (paso === undefined) return nada(estado, { tipo: 'completo' });
  const { regiones, tocadas, llamada } = darPaso(estado, paso);
  const suceso: Suceso = {
    tipo: 'paso',
    paso: paso.id,
    forma: estado.forma,
    llamada,
    regiones: tocadas.flatMap((id) =>
      [...regiones, ...estado.regiones].filter((region) => region.id === id).slice(0, 1),
    ),
  };
  return { estado: { ...estado, hechos: estado.hechos + 1, regiones }, sucesos: [suceso] };
}

const oculta = ({ adivinar, nombrados }: Estado, region: Region): boolean =>
  adivinar && !nombrados.includes(grupoDe(region));

/** Poner un nombre o pedir la pista. Si algo no procede, `suceso` dice qué. */
function nombrar(estado: Estado, id: string, dueno: Dueno | null): Hecho {
  if (!estado.adivinar) return nada(estado, { tipo: 'todas-tienen-nombre' });
  const region = estado.regiones.find((candidata) => candidata.id === id);
  if (region === undefined) return nada(estado, { tipo: 'no-existe' });
  if (!oculta(estado, region)) return nada(estado, { tipo: 'ya-tiene-nombre' });
  const motivo = dueno === null ? null : porQueNo(region, dueno, estado.forma);
  if (motivo !== null) return nada(estado, { tipo: 'no-es', motivo });
  const grupo = grupoDe(region);
  const piezas = estado.regiones.filter((otra) => grupoDe(otra) === grupo).map((otra) => otra.id);
  return {
    estado: { ...estado, nombrados: [...estado.nombrados, grupo] },
    sucesos: [{ tipo: dueno === null ? 'descubre' : 'acierta', region, piezas }],
  };
}

function reducir(estado: Estado, accion: Accion): Hecho {
  if (accion.tipo === 'avanzar') return avanzar(estado);
  return nombrar(estado, accion.region, accion.tipo === 'nombrar' ? accion.dueno : null);
}

function siguiente(estado: Estado): Accion | null {
  if (!estado.adivinar) return estado.hechos < pasosDe(estado.forma).length ? { tipo: 'avanzar' } : null;
  const pendiente = estado.regiones.find((region) => oculta(estado, region));
  return pendiente === undefined ? null : { tipo: 'descubrir', region: pendiente.id };
}

const rotuloDe = (dueno: Dueno): string => DUENOS.find(({ id }) => id === dueno)?.rotulo ?? '';

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'avanzar') {
    const paso = pasosDe(estado.forma)[estado.hechos];
    return paso === undefined ? 'Nada, el mapa ya está completo' : tituloDe(paso.id, estado.forma);
  }
  const lugar = estado.regiones.findIndex(({ id }) => id === accion.region);
  const cual = lugar < 0 ? 'una región que no existe' : `la región ${lugar + 1}`;
  return accion.tipo === 'descubrir'
    ? `Pedir una pista de ${cual}`
    : `Decir que ${cual} es de «${rotuloDe(accion.dueno)}»`;
}

/** Además del texto, las piezas que se iluminan al leerlo. */
type NarracionConPiezas = Narracion & { readonly piezas?: readonly IdPieza[] };

function narrar(suceso: Suceso): NarracionConPiezas {
  switch (suceso.tipo) {
    case 'paso':
      return { texto: contarPaso(suceso), piezas: suceso.regiones.map(({ id }) => id) };
    case 'acierta':
      return { texto: `Sí. ${pistaDe(suceso.region)}`, piezas: suceso.piezas };
    case 'descubre':
      return {
        texto: `Es de «${rotuloDe(duenoDe(suceso.region.id))}». ${pistaDe(suceso.region)}`,
        piezas: suceso.piezas,
      };
    case 'no-es':
      return { texto: `No. ${suceso.motivo}` };
    case 'ya-tiene-nombre':
      return { texto: 'Esa región ya tiene nombre.' };
    case 'todas-tienen-nombre':
      return { texto: 'En esta escena las regiones ya tienen nombre.' };
    case 'no-existe':
      return { texto: 'No hay ninguna región que se llame así.' };
    case 'completo':
      return { texto: 'El mapa ya está completo. `main` está en marcha.' };
  }
}

const NOMBRES_DE_ARCHIVO = {
  programa: 'El ejecutable `mapa`',
  enlazador: 'El enlazador dinámico `ld-linux-x86-64.so.2`',
  biblioteca: 'La biblioteca `libc.so.6`',
} as const;
type Cargable = keyof typeof NOMBRES_DE_ARCHIVO;

const archivosDe = ({ forma }: Estado): readonly Cargable[] =>
  forma === 'estatico' ? ['programa'] : ['programa', 'enlazador', 'biblioteca'];

const ORDINALES = ['Primer', 'Segundo', 'Tercer', 'Cuarto'] as const;
const QUE_LLEVA = [
  'Lleva la cabecera ELF, los índices y las listas de símbolos.',
  'Lleva las instrucciones.',
  'Lleva las constantes y los textos entre comillas.',
  'Lleva las variables que empiezan con algún valor y las tablas de direcciones que se rellenan al cargar.',
] as const;

/** De `programa-3-cerrada`, el archivo y el número de segmento. La reserva no es de ninguno. */
const segmentoDe = (id: string): readonly string[] =>
  /^(programa|enlazador|biblioteca)-(\d)(?:-cerrada)?$/u.exec(id)?.slice(1) ?? [];

function examinarArchivo(estado: Estado, archivo: Cargable): PiezaViva {
  const { cargas } = cabecerasDe(archivo, estado.forma);
  return {
    id: `archivo-${archivo}`,
    padre: null,
    nombre: NOMBRES_DE_ARCHIVO[archivo],
    valor: `${cargas.length} segmentos LOAD`,
    explicacion: 'Está en el disco. De él solo se copian a la memoria las páginas que alguien toca.',
    partes: cargas.map((_, lugar) => `archivo-${archivo}/carga-${lugar}`),
    relaciones: [],
  };
}

function examinarSegmento(estado: Estado, archivo: Cargable, lugar: number): PiezaViva | null {
  const carga = cabecerasDe(archivo, estado.forma).cargas[lugar];
  if (carga === undefined) return null;
  const { permisos, enArchivo, enMemoria } = carga;
  const enElArchivo = `${enCifras(enArchivo)} bytes`;
  return {
    id: `archivo-${archivo}/carga-${lugar}`,
    padre: `archivo-${archivo}`,
    nombre: `${ORDINALES[lugar] ?? 'Otro'} segmento`,
    valor: `LOAD, ${permisos}, ${
      enArchivo === enMemoria
        ? enElArchivo
        : `${enElArchivo} en el archivo y ${enCifras(enMemoria)} en la memoria`
    }`,
    explicacion: QUE_LLEVA[lugar] ?? 'Un tramo del archivo que se proyecta de una pieza.',
    partes: [],
    relaciones: estado.regiones
      .filter((region) => {
        const [suArchivo, suLugar] = segmentoDe(region.id);
        return suArchivo === archivo && suLugar === String(lugar) && !oculta(estado, region);
      })
      .map(({ id, desde }) => ({
        tipo: 'alimenta',
        hacia: id,
        explicacion: `Sus bytes acaban en \`${hexadecimal(desde)}\`.`,
      })),
  };
}

function relacionesDe({ id, archivo, desplazamiento }: Region): readonly RelacionViva[] {
  if (archivo === null || archivo === 'cache') return [];
  const [, lugar] = segmentoDe(id);
  return [
    {
      tipo: 'copia',
      hacia: lugar === undefined ? `archivo-${archivo}` : `archivo-${archivo}/carga-${lugar}`,
      explicacion: `Sus bytes salen de aquí, desde la posición \`${desplazamiento.toString(16)}\` del archivo.`,
    },
  ];
}

function examinarRegion(estado: Estado, region: Region, lugar: number): PiezaViva {
  const { id, desde, hasta, permisos, archivo, desplazamiento } = region;
  const comunes = {
    id,
    padre: null,
    valor: `${hexadecimal(desde)}-${hexadecimal(hasta)}, ${permisos}, ${kib(region)}`,
    partes: [],
  };
  if (!oculta(estado, region)) return { ...comunes, ...nombreDe(id), relaciones: relacionesDe(region) };
  return {
    ...comunes,
    nombre: `Región ${lugar + 1}`,
    explicacion:
      archivo === null
        ? 'No sale de ningún archivo.'
        : `Sale de un archivo, desde la posición \`${desplazamiento.toString(16)}\`.`,
    relaciones: [],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const lugar = estado.regiones.findIndex((region) => region.id === id);
  const region = estado.regiones[lugar];
  if (region !== undefined) return examinarRegion(estado, region, lugar);
  const [, nombre, carga] = /^archivo-([a-z]+)(?:\/carga-(\d))?$/u.exec(id) ?? [];
  const archivo = archivosDe(estado).find((candidato) => candidato === nombre);
  if (archivo === undefined) return null;
  return carga === undefined
    ? examinarArchivo(estado, archivo)
    : examinarSegmento(estado, archivo, Number(carga));
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'dos regiones nunca se pisan',
    seCumple: ({ regiones }) =>
      regiones.every(({ desde }, lugar) => desde >= (regiones[lugar - 1]?.hasta ?? 0)),
  },
  {
    nombre: 'cada región empieza y acaba con una página',
    seCumple: ({ regiones }) =>
      regiones.every(({ desde, hasta }) => desde % PAGINA === 0 && hasta % PAGINA === 0 && desde < hasta),
  },
  {
    nombre: 'nada se puede escribir y ejecutar a la vez',
    seCumple: ({ regiones }) =>
      regiones.every(({ permisos }) => !(permisos.includes('w') && permisos.includes('x'))),
  },
];

const motor = {
  id: ID,
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas: (estado: Estado): readonly IdPieza[] => [
    ...archivosDe(estado).map((archivo) => `archivo-${archivo}`),
    ...estado.regiones.map(({ id }) => id),
  ],
  examinar,
  invariantes,
} as const;

const ficha = {
  id: ID,
  titulo: 'El mapa del proceso',
  resumen:
    'Cómo se llena de regiones la memoria de un programa, llamada a llamada, entre `execve` y la primera línea de `main`.',
  representa: [
    'Las cabeceras de los tres archivos, leídas con `readelf`, y las llamadas al sistema en el orden en que las hizo el programa.',
    'El sitio que elige `mmap`, el redondeo a páginas enteras y las regiones que se parten al cambiar una parte de ellas.',
    'Direcciones de ejecuciones de verdad. Con ellas el cálculo da el mismo mapa que imprimió el programa.',
  ],
  omite: [
    'El orden de lo que hace `execve` por dentro. Reserva la pila antes de proyectar nada, y aquí sale al final, ya escrita.',
    'La memoria física. Una región son direcciones a las que se puede ir, y la mayoría de sus páginas no están en la RAM hasta que alguien las toca.',
    'Las llamadas que no cambian el mapa, como `openat` o `read`, y cómo se buscan los símbolos.',
    'Todo lo que cambia de un sistema a otro. Es x86-64 con Linux 7.0 y glibc 2.43; con otras versiones habrá otras regiones y otros tamaños.',
  ],
  fuentes: [
    { recurso: '03-especificacion-1995-tis-elf-1.2', lugar: 'libro III, p. A-7 y A-8' },
    { recurso: '03-especificacion-2025-man-man2_mmap', lugar: '«Description», `MAP_FIXED`' },
    { recurso: '03-especificacion-2025-man-man5_proc_pid_maps', lugar: '«Description»' },
    { recurso: '03-especificacion-2011-drepper-dsohowto', lugar: '§1.5' },
  ],
} as const;

const FIJO: Configuracion = { forma: 'dinamico', lanzamiento: 0, adivinar: false };

const despuesDeExecve = (forma: Forma): number =>
  pasosDe(forma).filter(({ id, quien }) => quien !== 'execve' && !(forma !== 'estatico' && id === 'monton'))
    .length;

/** La otra mitad de una comparación, para ver las dos historias a la vez. */
type Escena = Escenario<Configuracion, Estado, Accion> & {
  readonly comparar?: {
    readonly rotulos: readonly [string, string];
    readonly configuracion: Configuracion;
  };
};

const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'hasta-main',
    titulo: 'Hasta main',
    invitacion:
      'La memoria del proceso acaba de quedarse vacía. Avanza y fíjate en quién pone cada región y en cuál se parte en dos.',
    configuracion: FIJO,
    horizonte: 20,
    fotogramas: [0, 7, 14, 20],
  },
  {
    id: 'estatico',
    titulo: 'Estático',
    invitacion: 'El mismo programa enlazado con `-static`. La biblioteca de C va dentro del ejecutable.',
    configuracion: { ...FIJO, forma: 'estatico' },
    horizonte: 9,
    fotogramas: [0, 6, 9],
    prediccion: {
      pregunta:
        '¿Cuántas veces cambia el mapa entre `execve` y `main` si el ejecutable lo lleva todo dentro?',
      opciones: ['Ninguna', 'Tres', 'Doce, las mismas que en uno dinámico'],
      segun: 'esta-historia',
      correcta: ([{ estado }]: Finales<Estado>) => [0, 3, 12].indexOf(despuesDeExecve(estado.forma)),
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Cambia ${despuesDeExecve(estado.forma)} veces. El código de arranque pide la memoria del hilo principal, llama a \`malloc\` y cierra sus tablas. En uno dinámico son ${despuesDeExecve('dinamico')}, casi todas para traer la biblioteca.`,
    },
  },
  {
    id: 'dos-ejecuciones',
    titulo: 'Dos ejecuciones seguidas',
    invitacion:
      'El mismo ejecutable, lanzado dos veces sin fijar las direcciones. Compara dónde cae cada región y cuánto mide.',
    configuracion: { ...FIJO, lanzamiento: 1 },
    comparar: {
      rotulos: ['Primera vez', 'Segunda vez'],
      configuracion: { ...FIJO, lanzamiento: 2 },
    },
    horizonte: 20,
    fotogramas: [0, 20],
  },
  {
    id: 'sin-nombres',
    titulo: 'Un mapa sin nombres',
    invitacion:
      'Es el mapa del principio, terminado y sin la última columna. Elige una región y di de quién es. Si no lo ves claro, avanza y te dará una pista.',
    configuracion: { ...FIJO, adivinar: true },
    horizonte: 11,
    fotogramas: [0, 11],
  },
  {
    id: 'libre',
    titulo: 'Como quieras',
    invitacion:
      'Cambia cómo se enlazó el programa y en qué ejecución estás. Busca la única región que no se mueve nunca.',
    configuracion: { ...FIJO, forma: 'sin-relro', lanzamiento: 3 },
    horizonte: 19,
    fotogramas: [0, 19],
  },
];

export const mapaDelProceso = { ficha, motor, escenarios } as const;

export default registrar<Configuracion, Estado, Accion, Suceso>(mapaDelProceso);
