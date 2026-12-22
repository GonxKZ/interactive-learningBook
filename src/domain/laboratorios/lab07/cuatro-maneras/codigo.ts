/**
 * El programa escrito en cada lenguaje, línea a línea. Son líneas de verdad: el contraste de
 * `pruebas/lab07/cuatro-maneras/` las compila tal cual con las herramientas de cada lenguaje.
 */
import { ambitoTras, AMBITO_VACIO, declaraEn, declarada } from './ambito.ts';
import type { Ambito } from './ambito.ts';
import { TAMANO } from './tipos.ts';
import type { CampoDeClase, Instruccion, Lenguaje, Lugar, Vinculo } from './tipos.ts';

interface Contexto {
  readonly clase: readonly CampoDeClase[];
  readonly juntos: boolean;
  readonly ambito: Ambito;
  /** Variables a las que se asigna más de una vez: en Rust hay que declararlas con `mut`. */
  readonly cambian: ReadonlySet<string>;
}

type Crear = Extract<Instruccion, { readonly tipo: 'crear' }>;
type Asignar = Extract<Instruccion, { readonly tipo: 'asignar' }>;

const vinculoDe = ({ clase, ambito }: Contexto, { variable, campo }: Lugar): Vinculo | undefined =>
  campo === undefined
    ? declarada(ambito, variable)?.vinculo
    : clase.find(({ nombre }) => nombre === campo)?.vinculo;

/** `a->izq` en C y en C++; `a.izq` en los demás. */
const escribirLugar = (lenguaje: Lenguaje, { variable, campo }: Lugar): string =>
  campo === undefined
    ? variable
    : `${variable}${lenguaje === 'c' || lenguaje === 'cpp' ? '->' : '.'}${campo}`;

function nodo(lenguaje: Lenguaje, { objeto, tamano = TAMANO, archivo = false }: Crear): string {
  const normal = tamano === TAMANO;
  const argumentos = [
    `"${objeto}"`,
    ...(normal ? [] : [String(tamano)]),
    ...(archivo ? ['abrir()'] : []),
  ].join(', ');
  switch (lenguaje) {
    case 'c':
      return `${archivo ? 'nuevo_con_archivo' : normal ? 'nuevo' : 'nuevo_de'}(${argumentos})`;
    case 'cpp':
    case 'python':
      return `Nodo(${argumentos})`;
    case 'java':
      return `new Nodo(${argumentos})`;
    case 'rust':
      return `Nodo::${archivo ? 'con_archivo' : normal ? 'nuevo' : 'de_tamano'}(${argumentos})`;
  }
}

function crear(lenguaje: Lenguaje, contexto: Contexto, instruccion: Crear): string {
  const { variable, vinculo } = instruccion;
  const nueva = declaraEn(contexto.ambito, instruccion) !== null;
  const valor = nodo(lenguaje, instruccion);
  switch (lenguaje) {
    case 'c':
      return `${nueva ? 'struct Nodo *' : ''}${variable} = ${valor};`;
    case 'java':
      return `${nueva ? 'Nodo ' : ''}${variable} = ${valor};`;
    case 'python':
      return `${variable} = ${valor}`;
    case 'cpp': {
      const argumentos = valor.slice('Nodo'.length);
      const dueno =
        vinculo === 'unico'
          ? `std::make_unique<Nodo>${argumentos}`
          : contexto.juntos
            ? `std::make_shared<Nodo>${argumentos}`
            : `std::shared_ptr<Nodo>(new ${valor})`;
      return `${nueva ? 'auto ' : ''}${variable} = ${dueno};`;
    }
    case 'rust':
      return `${declararEnRust(contexto, variable, nueva)}${variable} = ${vinculo === 'unico' ? 'Box' : 'Rc'}::new(${valor});`;
  }
}

const declararEnRust = ({ cambian }: Contexto, variable: string, nueva: boolean): string =>
  nueva ? (cambian.has(variable) ? 'let mut ' : 'let ') : '';

function asignar(lenguaje: Lenguaje, contexto: Contexto, instruccion: Asignar): string {
  const { hacia, de, paso } = instruccion;
  const nueva = declaraEn(contexto.ambito, instruccion) !== null;
  const lugar = escribirLugar(lenguaje, hacia);
  const origen = declarada(contexto.ambito, de)?.vinculo;
  const observa = paso === 'observar' && origen === 'compartido';
  switch (lenguaje) {
    case 'c':
      return `${nueva ? 'struct Nodo *' : ''}${lugar} = ${de};`;
    case 'java':
      return `${nueva ? (paso === 'observar' ? 'var ' : 'Nodo ') : ''}${lugar} = ${observa ? `new WeakReference<>(${de})` : de};`;
    case 'python':
      return `${lugar} = ${observa ? `weakref.ref(${de})` : de}`;
    case 'cpp': {
      const tipo = paso === 'prestar' ? 'Nodo *' : observa ? 'std::weak_ptr<Nodo> ' : 'auto ';
      const valor =
        paso === 'mover'
          ? `std::move(${de})`
          : paso === 'prestar' && origen !== 'prestado'
            ? `${de}.get()`
            : de;
      return `${nueva ? tipo : ''}${lugar} = ${valor};`;
    }
    case 'rust': {
      const valor =
        paso === 'compartir'
          ? `Rc::clone(&${de})`
          : paso === 'observar'
            ? `${observa ? 'Rc::downgrade' : 'Weak::clone'}(&${de})`
            : paso === 'prestar' && origen !== 'prestado'
              ? `&${de}`
              : de;
      if (hacia.campo !== undefined) {
        return `${lugar}.replace(${paso === 'observar' ? valor : `Some(${valor})`});`;
      }
      const tipo = nueva && paso === 'prestar' ? ': &Nodo' : '';
      return `${declararEnRust(contexto, hacia.variable, nueva)}${lugar}${tipo} = ${valor};`;
    }
  }
}

function soltar(lenguaje: Lenguaje, lugar: Lugar): string {
  const escrito = escribirLugar(lenguaje, lugar);
  switch (lenguaje) {
    case 'c':
      return `${escrito} = NULL;`;
    case 'cpp':
      return `${escrito}.reset();`;
    case 'java':
      return `${escrito} = null;`;
    case 'python':
      return `${escrito} = None`;
    case 'rust':
      return lugar.campo === undefined ? `drop(${escrito});` : `drop(${escrito}.take());`;
  }
}

function usar(lenguaje: Lenguaje, contexto: Contexto, lugar: Lugar): string {
  const escrito = escribirLugar(lenguaje, lugar);
  const vinculo = vinculoDe(contexto, lugar);
  switch (lenguaje) {
    case 'c':
    case 'java':
      return `usar(${escrito});`;
    case 'python':
      return `usar(${escrito})`;
    case 'cpp':
      return `usar(${escrito}${vinculo === 'prestado' ? '' : vinculo === 'debil' ? '.lock().get()' : '.get()'});`;
    case 'rust': {
      const { campo } = lugar;
      if (vinculo === 'debil') {
        return `if let Some(n) = ${escrito}${campo === undefined ? '' : '.borrow()'}.upgrade() { usar(&n); }`;
      }
      if (campo !== undefined) return `if let Some(n) = &*${escrito}.borrow() { usar(n); }`;
      return `usar(${vinculo === 'prestado' ? '' : '&'}${escrito});`;
    }
  }
}

function escribir(lenguaje: Lenguaje, contexto: Contexto, instruccion: Instruccion): string | null {
  switch (instruccion.tipo) {
    case 'abrir':
      return lenguaje === 'python' ? null : '{';
    case 'cerrar': {
      if (lenguaje !== 'python') return '}';
      const suyas = contexto.ambito.at(-1) ?? [];
      return suyas.length === 0 ? null : `del ${suyas.map(({ nombre }) => nombre).join(', ')}`;
    }
    case 'crear':
      return crear(lenguaje, contexto, instruccion);
    case 'asignar':
      return asignar(lenguaje, contexto, instruccion);
    case 'soltar':
      return soltar(lenguaje, instruccion.lugar);
    case 'usar':
      return usar(lenguaje, contexto, instruccion.lugar);
    case 'liberar':
      return lenguaje === 'c' ? `free(${escribirLugar(lenguaje, instruccion.lugar)});` : null;
    case 'recolectar':
      return lenguaje === 'java' ? 'System.gc();' : lenguaje === 'python' ? 'gc.collect()' : null;
  }
}

/** Una variable vuelve a declararse si su bloque se ha cerrado; mientras tanto, asignarle algo la cambia. */
function lasQueCambian(programa: readonly Instruccion[]): ReadonlySet<string> {
  const cambian = new Set<string>();
  let ambito = AMBITO_VACIO;
  for (const instruccion of programa) {
    if (declaraEn(ambito, instruccion) === null) {
      if (instruccion.tipo === 'crear') cambian.add(instruccion.variable);
      if (instruccion.tipo === 'asignar' && instruccion.hacia.campo === undefined)
        cambian.add(instruccion.hacia.variable);
    }
    ambito = ambitoTras(ambito, instruccion);
  }
  return cambian;
}

/** Una línea por instrucción, o `null` donde ese lenguaje no tiene nada que escribir. */
export function escribirPrograma(
  lenguaje: Lenguaje,
  { clase, juntos = true }: { readonly clase: readonly CampoDeClase[]; readonly juntos?: boolean },
  programa: readonly Instruccion[],
): readonly (string | null)[] {
  const cambian = lasQueCambian(programa);
  let ambito = AMBITO_VACIO;
  return programa.map((instruccion) => {
    const linea = escribir(lenguaje, { clase, juntos, ambito, cambian }, instruccion);
    ambito = ambitoTras(ambito, instruccion);
    return linea;
  });
}
