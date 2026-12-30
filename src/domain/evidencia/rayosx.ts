/**
 * Defectos de unos rayos X que se ven sin generar nada: el manifiesto, el archivo y los trozos de
 * código que señalan las notas. Lo que depende de las capas generadas se mira al leer `capas.json`.
 */
import { esNombreEstable } from '../compartido/identificadores.ts';
import { ARQUITECTURAS } from './evidencia.ts';
import type { CapaGenerable, CapaGeneradaPedida, ManifiestoDeRayosX } from './evidencia.ts';
import { analizarRegiones } from './region.ts';
import { buscarTrozo, describirHallazgo } from './trozo.ts';

export interface CarpetaDeRayosX {
  /** El nombre de la carpeta: «rx-suma». */
  readonly id: string;
  readonly manifiesto: ManifiestoDeRayosX;
  /** Todos los archivos de la carpeta, con la ruta desde ella. */
  readonly presentes: readonly string[];
  /** El texto del archivo de la construcción; `null` si no está. */
  readonly codigo: string | null;
}

export interface LenguajeDeRayosX {
  readonly nombre: string;
  readonly extensiones: readonly string[];
  /** Lo que se puede pedir para ese lenguaje. */
  readonly capas: readonly CapaGenerable[];
  /** Si se puede elegir entre GCC y Clang. */
  readonly eligeCompilador: boolean;
}

const DE_C: readonly CapaGenerable[] = [
  'arbol-clang',
  'llvm-ir',
  'ensamblador',
  'codigo-maquina',
  'disposicion',
];

export const LENGUAJES_DE_RAYOSX: readonly LenguajeDeRayosX[] = [
  { nombre: 'C', extensiones: ['.c'], capas: DE_C, eligeCompilador: true },
  { nombre: 'C++', extensiones: ['.cpp', '.cc', '.cxx'], capas: DE_C, eligeCompilador: true },
  { nombre: 'CUDA', extensiones: ['.cu'], capas: ['ptx', 'sass'], eligeCompilador: false },
  {
    nombre: 'Rust',
    extensiones: ['.rs'],
    capas: ['llvm-ir', 'mir', 'ensamblador', 'codigo-maquina'],
    eligeCompilador: false,
  },
  { nombre: 'Java', extensiones: ['.java'], capas: ['bytecode-jvm'], eligeCompilador: false },
  { nombre: 'Python', extensiones: ['.py'], capas: ['bytecode-cpython'], eligeCompilador: false },
];

/** Lo que solo escribe Clang. */
const SOLO_CLANG: ReadonlySet<CapaGenerable> = new Set(['arbol-clang', 'llvm-ir', 'disposicion']);
/** Lo que cambia de una arquitectura a otra. */
const SEGUN_ARQUITECTURA: ReadonlySet<CapaGenerable> = new Set([
  'llvm-ir',
  'ensamblador',
  'codigo-maquina',
  'disposicion',
]);
/** Lo que se compila para una GPU. */
const DE_GPU: ReadonlySet<CapaGenerable> = new Set(['ptx', 'sass']);

/** Qué se genera y con cuánta depuración lo decide la clase de la capa. */
const LAS_PONE_LA_HERRAMIENTA =
  /^(?:-[cdSEo]|-g.*|-emit-llvm|--emit.*|(?:-C)?debuginfo=.*|-Xjcov|--target=.*|--target|-target|-fsyntax-only)$/u;
/** Lo mismo en nvcc: qué escribe, para qué GPU, con qué líneas y con cuánta depuración. */
const LAS_PONE_EN_CUDA =
  /^(?:--?(?:ptx|cubin|fatbin|lineinfo|li|arch|gencode|keep)(?:=.*)?|--(?:generate-line-info|gpu-architecture|gpu-code|generate-code|device-debug)(?:=.*)?|-G)$/u;

/** El procesador de quien genera, que no es el de quien lee. */
const DE_ESTA_MAQUINA = /^-m(?:arch|tune|cpu)=native$/u;
/** Dice que las líneas que siguen son otras, y el compilador se lo cree. */
const CAMBIA_DE_LINEA = /^[ \t]*(?:#|%:)[ \t]*(?:line\b|\d)/mu;

/** Quién compila una capa de C o de C++. */
export const compiladorDe = ({ genera, compilador, arquitectura }: CapaGeneradaPedida): 'gcc' | 'clang' =>
  compilador ?? (SOLO_CLANG.has(genera) || (arquitectura ?? 'x86-64') !== 'x86-64' ? 'clang' : 'gcc');

export const ARCHIVOS_DE_RAYOSX = ['manifiesto.json', 'capas.json'] as const;
/** La capa que muestra el propio código. Siempre existe y nadie la pide. */
export const CAPA_DEL_CODIGO = 'fuente';

export function lenguajeDeRayosX(archivo: string): LenguajeDeRayosX | null {
  const punto = archivo.lastIndexOf('.');
  const extension = punto === -1 ? '' : archivo.slice(punto);
  return LENGUAJES_DE_RAYOSX.find(({ extensiones }) => extensiones.includes(extension)) ?? null;
}

const enumerar = (cosas: readonly string[], y: string): string =>
  cosas.length === 1 ? (cosas[0] ?? '') : `${cosas.slice(0, -1).join(', ')} ${y} ${cosas.at(-1) ?? ''}`;

function defectosDeLasCapas(manifiesto: ManifiestoDeRayosX, lenguaje: LenguajeDeRayosX | null): string[] {
  const defectos: string[] = [];
  const vistos = new Set<string>();
  const nombres = [...manifiesto.capas, ...(manifiesto.explicadas ?? [])].map(({ id }) => id);
  for (const id of nombres) {
    if (id === CAPA_DEL_CODIGO)
      defectos.push(`«${id}» es la capa del propio código: llama de otra forma a la tuya`);
    else if (!esNombreEstable(id))
      defectos.push(`«${id}» no vale como nombre de capa: minúsculas, cifras y guiones`);
    else if (vistos.has(id)) defectos.push(`hay dos capas que se llaman «${id}»`);
    vistos.add(id);
  }
  if (lenguaje === null) return defectos;
  for (const capa of manifiesto.capas) {
    if (!lenguaje.capas.includes(capa.genera)) {
      defectos.push(
        `la capa «${capa.id}» pide «${capa.genera}», que no existe en ${lenguaje.nombre}: se puede pedir ${enumerar(lenguaje.capas, 'o')}`,
      );
      continue;
    }
    if (capa.compilador !== undefined && !lenguaje.eligeCompilador) {
      defectos.push(
        `la capa «${capa.id}» elige compilador, pero en ${lenguaje.nombre} solo hay uno: quita «compilador»`,
      );
    } else if (capa.compilador === 'gcc' && SOLO_CLANG.has(capa.genera)) {
      defectos.push(
        `la capa «${capa.id}» pide «${capa.genera}» a GCC, pero solo lo da Clang: quita «compilador»`,
      );
    }
    if (capa.compilador === 'gcc' && (capa.arquitectura ?? 'x86-64') !== 'x86-64') {
      defectos.push(
        `la capa «${capa.id}» pide GCC para ${String(capa.arquitectura)}, y solo Clang sabe compilar para otra arquitectura: quita «compilador»`,
      );
    }
    const enGpu = DE_GPU.has(capa.genera);
    const propias = (capa.opciones ?? '')
      .split(/\s+/u)
      .filter((opcion) => LAS_PONE_LA_HERRAMIENTA.test(opcion) || (enGpu && LAS_PONE_EN_CUDA.test(opcion)));
    if (propias.length > 0) {
      defectos.push(
        `la capa «${capa.id}» pasa ${enumerar(propias, 'y')}, y eso lo decide la herramienta según la capa: quítalo de «opciones»`,
      );
    }
    const nativas = (capa.opciones ?? '').split(/\s+/u).filter((opcion) => DE_ESTA_MAQUINA.test(opcion));
    if (nativas.length > 0) {
      defectos.push(
        `la capa «${capa.id}» pasa ${enumerar(nativas, 'y')}, que compila para el procesador de esta máquina, y quien copie la orden verá otra cosa: di cuál, como «-march=x86-64-v4»`,
      );
    }
    if (capa.fichas !== undefined && capa.genera !== 'llvm-ir') {
      defectos.push(`la capa «${capa.id}» pide fichas, y solo las hay en el LLVM IR: quita «fichas»`);
    } else if (capa.fichas !== undefined && manifiesto.region !== undefined) {
      defectos.push(
        `la capa «${capa.id}» pide fichas, que no salen de ninguna línea del código, y con «region» no se verían: quita una de las dos`,
      );
    } else if (capa.fichas?.includes('dbg') === true) {
      defectos.push(
        `la capa «${capa.id}» pide las fichas «dbg», que son las de la depuración, y con tus opciones no están: quítala de «fichas»`,
      );
    }
    if (enGpu) {
      if (capa.arquitectura?.startsWith('sm_') !== true) {
        const dicha = capa.arquitectura === undefined ? 'no dice para cuál' : `dice «${capa.arquitectura}»`;
        defectos.push(
          `la capa «${capa.id}» pide «${capa.genera}», que cambia de una GPU a otra, y ${dicha}: pon en «arquitectura» una como «sm_89»`,
        );
      }
    } else if (capa.arquitectura !== undefined && !SEGUN_ARQUITECTURA.has(capa.genera)) {
      defectos.push(
        `la capa «${capa.id}» pide «${capa.genera}», que no depende de la arquitectura: quita «arquitectura»`,
      );
    } else if (capa.arquitectura?.startsWith('sm_') === true) {
      defectos.push(
        `la capa «${capa.id}» pide «${capa.genera}» para ${capa.arquitectura}, que es una GPU: elige ${enumerar(ARQUITECTURAS, 'o')}`,
      );
    }
  }
  return defectos;
}

function defectosDeLosTrozos(manifiesto: ManifiestoDeRayosX, codigo: string): string[] {
  const { archivo } = manifiesto;
  const defectos: string[] = [];
  const hallar = (trozo: string, prefijo: string): void => {
    const problema = describirHallazgo(trozo, archivo, buscarTrozo(codigo, trozo));
    if (problema !== null) defectos.push(`${prefijo}: ${problema}`);
  };
  const generadas = new Set([CAPA_DEL_CODIGO, ...manifiesto.capas.map(({ id }) => id)]);
  for (const nota of manifiesto.notas ?? []) {
    if (!generadas.has(nota.capa)) {
      defectos.push(
        `la nota de «${nota.contiene}» señala la capa «${nota.capa}», que no existe: tiene que ser una generada o «${CAPA_DEL_CODIGO}»`,
      );
      continue;
    }
    const prefijo = `la nota de «${nota.contiene}» en la capa «${nota.capa}»`;
    if (nota.de !== undefined) hallar(nota.de, prefijo);
    if (nota.capa === CAPA_DEL_CODIGO) hallar(nota.contiene, prefijo);
  }
  for (const capa of manifiesto.explicadas ?? []) {
    capa.lineas.forEach((linea, indice) => {
      if (linea.en !== undefined) hallar(linea.en, `la capa «${capa.id}», línea ${String(indice + 1)}`);
    });
  }
  return defectos;
}

function defectosDeLaRegion(archivo: string, codigo: string, nombre: string): string[] {
  const { regiones, errores } = analizarRegiones(codigo);
  if (errores.length > 0) return [`las marcas de región de ${archivo} están mal: ${errores.join('; ')}`];
  if (regiones.has(nombre)) return [];
  const otras = [...regiones.keys()];
  return [
    `${archivo} no marca ninguna región «${nombre}»${otras.length === 0 ? '' : `: las que hay son ${enumerar(otras, 'y')}`}`,
  ];
}

export function defectosDeRayosX(carpeta: CarpetaDeRayosX): readonly string[] {
  const { manifiesto, codigo } = carpeta;
  const { id, archivo } = manifiesto;
  const defectos: string[] = [];
  if (id !== carpeta.id)
    defectos.push(`el manifiesto dice «${id}», pero la carpeta se llama «${carpeta.id}»`);
  else if (!esNombreEstable(id.slice('rx-'.length))) {
    defectos.push(
      `«${id}» no vale como nombre: tiene que ser «rx-» y luego minúsculas, cifras y guiones, como «rx-suma-de-enteros»`,
    );
  }
  const lenguaje = lenguajeDeRayosX(archivo);
  if (!carpeta.presentes.includes(archivo))
    defectos.push(`falta «${archivo}», el archivo que declara el manifiesto`);
  else if (lenguaje === null) {
    const extensiones = LENGUAJES_DE_RAYOSX.flatMap(({ extensiones: suyas }) => suyas);
    defectos.push(`no sé en qué lenguaje está «${archivo}»: usa ${enumerar(extensiones, 'o')}`);
  }
  const permitidos = new Set<string>([...ARCHIVOS_DE_RAYOSX, archivo]);
  for (const sobrante of carpeta.presentes.filter((presente) => !permitidos.has(presente))) {
    defectos.push(
      `sobra «${sobrante}»: en la carpeta de unos rayos X solo van manifiesto.json, ${archivo} y capas.json`,
    );
  }
  defectos.push(...defectosDeLasCapas(manifiesto, lenguaje));
  if (codigo !== null) {
    const directiva = DE_C.some((capa) => lenguaje?.capas.includes(capa))
      ? CAMBIA_DE_LINEA.exec(codigo)
      : null;
    if (directiva !== null) {
      const linea = codigo.slice(0, directiva.index).split('\n').length;
      defectos.push(
        `${archivo} lleva una directiva #line (línea ${String(linea)}): con ella el compilador dice que el código sale de otras líneas, y los orígenes serían falsos. Quítala`,
      );
    }
    if (manifiesto.region !== undefined)
      defectos.push(...defectosDeLaRegion(archivo, codigo, manifiesto.region));
    defectos.push(...defectosDeLosTrozos(manifiesto, codigo));
  }
  return defectos;
}
