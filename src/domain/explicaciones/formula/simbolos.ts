/**
 * Dónde está cada símbolo en el TeX de una fórmula. Se lee lo justo de TeX para no confundir la `t` de
 * `\text` con el tiempo, ni la `Q` de `Q_0` con otra carga, y para saber qué dos cosas van pegadas porque se
 * multiplican.
 */
type Clase = 'valor' | 'abre' | 'cierra' | 'funcion' | 'operador' | 'espacio';

interface Atomo {
  readonly clase: Clase;
  /** El TeX tal como se escribió, con los argumentos aparte para poder buscar dentro. */
  readonly base: readonly (string | Lista)[];
  readonly sub: Lista | null;
  readonly sup: Lista | null;
}
type Lista = readonly Atomo[];

const PIEZA = /\\[A-Za-z]+\*?|\\[\s\S]|[{}_^]|\d+(?:[.,]\d+)*|\s+|[\s\S]/gu;

/** Órdenes cuyo argumento no son matemáticas: dentro no se busca ningún símbolo. */
const OPACAS = new Set([
  '\\text',
  '\\textit',
  '\\textbf',
  '\\mathrm',
  '\\mathbf',
  '\\mathit',
  '\\operatorname',
]);
const CON_ARGUMENTOS: Readonly<Record<string, number>> = {
  '\\frac': 2,
  '\\dfrac': 2,
  '\\tfrac': 2,
  '\\binom': 2,
  '\\sqrt': 1,
  '\\overline': 1,
  '\\bar': 1,
  '\\hat': 1,
  '\\vec': 1,
};
const DELIMITADORES = /^\\(?:left|right|[bB]igg?[lr]?)$/u;
const ABREN = new Set(['(', '[', '\\{', '\\lceil', '\\lfloor', '\\langle']);
const CIERRAN = new Set([')', ']', '\\}', '\\rceil', '\\rfloor', '\\rangle', '!']);
const ESPACIOS = /^(?:\s+|~|\\[,;:! ]|\\q?quad)$/u;
const FUNCIONES = /^\\(?:log|ln|lg|exp|sin|cos|tan|max|min|sup|inf|lim|sum|prod|gcd|operatorname)$/u;
/** Letras griegas y otras que hacen de variable. */
const LETRAS = /^\\(?:(?:var)?[a-z]+|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)$/u;
const OPERADORES =
  /^\\(?:cdot|times|div|pm|mp|bmod|mod|oplus|otimes|wedge|vee|le|ge|leq|geq|lt|gt|ne|neq|approx|equiv|sim|to|in|ll|gg|cdots|ldots|dots|infty)$/u;

function claseDe(pieza: string): Clase {
  if (ESPACIOS.test(pieza)) return 'espacio';
  if (ABREN.has(pieza)) return 'abre';
  if (CIERRAN.has(pieza)) return 'cierra';
  if (FUNCIONES.test(pieza)) return 'funcion';
  if (/^[\p{L}\p{N}]/u.test(pieza) || Object.hasOwn(CON_ARGUMENTOS, pieza) || OPACAS.has(pieza))
    return 'valor';
  return LETRAS.test(pieza) && !OPERADORES.test(pieza) ? 'valor' : 'operador';
}

function leer(tex: string): Lista {
  const piezas = [...tex.matchAll(PIEZA)].map(([pieza]) => pieza);
  let sitio = 0;

  /** Hasta la llave que cierra, incluida, sin mirar dentro. */
  const saltar = (): string => {
    let hondo = 0;
    let texto = '';
    do {
      const pieza = piezas[sitio] ?? '';
      sitio += 1;
      texto += pieza;
      if (pieza === '{') hondo += 1;
      if (pieza === '}') hondo -= 1;
    } while (hondo > 0 && sitio < piezas.length);
    return texto;
  };
  /** El `[3]` de `\\sqrt[3]{x}`. */
  const indiceDeRaiz = (): string => {
    const fin = piezas.indexOf(']', sitio);
    const texto = piezas.slice(sitio, fin + 1).join('');
    sitio = fin === -1 ? piezas.length : fin + 1;
    return texto;
  };
  const saltarEspacios = () => {
    while (/^\s+$/u.test(piezas[sitio] ?? '')) sitio += 1;
  };
  const argumento = (): Lista => {
    saltarEspacios();
    if (piezas[sitio] !== '{') return [atomo(false)];
    sitio += 1;
    const dentro = lista();
    sitio += 1;
    return dentro;
  };
  const atomo = (conIndices = true): Atomo => {
    const pieza = piezas[sitio] ?? '';
    const base: (string | Lista)[] = [pieza];
    let clase = claseDe(pieza);
    if (pieza === '{') {
      base.push(argumento(), '}');
      clase = 'valor';
    } else {
      sitio += 1;
      if (OPACAS.has(pieza)) {
        saltarEspacios();
        base.push(saltar());
      } else if (DELIMITADORES.test(pieza)) {
        saltarEspacios();
        const signo = piezas[sitio] ?? '';
        sitio += 1;
        base.push(signo);
        clase = pieza === '\\left' ? 'abre' : pieza === '\\right' ? 'cierra' : claseDe(signo);
      }
      for (let faltan = CON_ARGUMENTOS[pieza] ?? 0; faltan > 0; faltan -= 1) {
        if (piezas[sitio] === '[') base.push(indiceDeRaiz());
        base.push('{', argumento(), '}');
      }
    }
    let sub: Lista | null = null;
    let sup: Lista | null = null;
    while (conIndices && (piezas[sitio] === '_' || piezas[sitio] === '^')) {
      const cual = piezas[sitio];
      sitio += 1;
      if (cual === '_') sub = argumento();
      else sup = argumento();
    }
    return { clase, base, sub, sup };
  };
  function lista(): Lista {
    const atomos: Atomo[] = [];
    while (sitio < piezas.length && piezas[sitio] !== '}') atomos.push(atomo());
    return atomos;
  }
  return lista();
}

const grupo = (dentro: string): string => `{${dentro}}`;
/** Detrás de una orden como `\Delta` hace falta un espacio, o se comería la letra siguiente. */
const seguido = (tex: string): string => (/\\[A-Za-z]+$/u.test(tex) ? `${tex} ` : tex);
const significativos = (atomos: Lista): Lista => atomos.filter(({ clase }) => clase !== 'espacio');
/** Una forma única de escribir lo mismo: `t_i`, `t_{i}` y `t_{ i }` son el mismo símbolo. */
const texDe = (atomos: Lista): string =>
  significativos(atomos)
    .map((atomo) => seguido(sinExponente(atomo) + exponenteDe(atomo)))
    .join('');
const sinExponente = ({ base, sub }: Atomo): string =>
  base.map((parte) => (typeof parte === 'string' ? parte.replace(/\s+/gu, '') : texDe(parte))).join('') +
  (sub === null ? '' : `_${grupo(texDe(sub))}`);
const exponenteDe = ({ sup }: Atomo): string => (sup === null ? '' : `^${grupo(texDe(sup))}`);

export interface Marca {
  readonly id: string;
  readonly tex: string;
}

export interface Marcada {
  readonly tex: string;
  /** Los símbolos que no salen en la fórmula. */
  readonly faltan: readonly string[];
}

/** Al poner un número en lugar de una letra, lo que iba pegado porque se multiplica pide su signo. */
function sePegan(uno: Atomo, otro: Atomo): boolean {
  return (
    (uno.clase === 'valor' || uno.clase === 'cierra') &&
    (otro.clase === 'valor' || otro.clase === 'abre' || otro.clase === 'funcion')
  );
}

/**
 * Vuelve a escribir la fórmula con cada símbolo cambiado por lo que diga `poner`. El exponente se queda fuera,
 * porque no es parte del símbolo. Con `separar`, añade un punto donde dos cosas pegadas dejarían de entenderse:
 * `9n` con n = 2 no es 92.
 */
export function cambiarSimbolos(
  tex: string,
  marcas: readonly Marca[],
  poner: (id: string, tex: string) => string,
  separar = false,
): Marcada {
  const buscados = marcas
    .map(({ id, tex: suyo }) => ({ id, atomos: significativos(leer(suyo)) }))
    .sort((uno, otro) => otro.atomos.length - uno.atomos.length);
  const vistos = new Set<string>();

  /** Qué símbolo empieza en este átomo, y cuántos ocupa. */
  const aqui = (atomos: Lista, lugar: number) =>
    buscados.find(({ atomos: suyos }) =>
      suyos.every((suyo, uno) => {
        const otro = atomos[lugar + uno];
        if (otro === undefined || sinExponente(suyo) !== sinExponente(otro)) return false;
        // El exponente del último puede ser de la fórmula: en `V^2`, el símbolo es la `V`.
        return exponenteDe(suyo) === exponenteDe(otro) || (uno === suyos.length - 1 && suyo.sup === null);
      }),
    );

  const escribir = (todos: Lista): string => {
    const atomos = significativos(todos);
    /** Los espacios que hay justo antes de un átomo, tal como se escribieron. */
    const espacios = (hasta: Atomo | undefined): string => {
      const fin = hasta === undefined ? todos.length : todos.indexOf(hasta);
      let inicio = fin;
      while (todos[inicio - 1]?.clase === 'espacio') inicio -= 1;
      return todos
        .slice(inicio, fin)
        .flatMap(({ base }) => base.filter((parte) => typeof parte === 'string'))
        .join('');
    };
    let texto = '';
    let anterior: { readonly atomo: Atomo; readonly esSimbolo: boolean } | null = null;
    for (let lugar = 0; lugar < atomos.length;) {
      const primero = atomos[lugar];
      if (primero === undefined) break;
      const hallado = aqui(atomos, lugar);
      const suyos = atomos.slice(lugar, lugar + (hallado?.atomos.length ?? 1));
      const ultimo = suyos.at(-1) ?? primero;
      const pegados = anterior !== null && sePegan(anterior.atomo, primero);
      const cambia = hallado !== undefined || anterior?.esSimbolo === true;
      texto += separar && pegados && cambia ? '\\cdot ' : espacios(primero);
      if (hallado === undefined) texto += escribirUno(primero);
      else {
        vistos.add(hallado.id);
        const conExponente = hallado.atomos.at(-1)?.sup !== null;
        texto += poner(
          hallado.id,
          texDe(conExponente ? suyos : [...suyos.slice(0, -1), { ...ultimo, sup: null }]),
        );
        if (!conExponente) texto += exponente(ultimo);
      }
      anterior = { atomo: ultimo, esSimbolo: hallado !== undefined };
      lugar += suyos.length;
    }
    return texto + espacios(undefined);
  };
  const exponente = ({ sup }: Atomo): string => (sup === null ? '' : `^${grupo(escribir(sup))}`);
  const escribirUno = (atomo: Atomo): string => {
    const base = atomo.base.map((parte) => (typeof parte === 'string' ? parte : escribir(parte))).join('');
    const indice = atomo.sub === null ? '' : `_${grupo(escribir(atomo.sub))}`;
    return seguido(base + indice + exponente(atomo));
  };

  const escrita = escribir(leer(tex));
  return { tex: escrita, faltan: marcas.map(({ id }) => id).filter((id) => !vistos.has(id)) };
}

export interface Sitio {
  /** El centro del símbolo, en emes desde el principio de la fórmula. */
  readonly x: number;
  /** Si por debajo, o por encima, no tiene nada de la fórmula. */
  readonly abajo: boolean;
  readonly arriba: boolean;
}

/** Por dónde parte KaTeX una fórmula que no cabe: detrás de cada operador que no esté entre `\left` y `\right`. */
function trozosDe(atomos: Lista): readonly Lista[] {
  const trozos: Atomo[][] = [[]];
  let hondo = 0;
  for (const atomo of atomos) {
    const trozo = trozos.at(-1);
    // Un menos al principio es un signo, y va con lo que tiene detrás.
    const esSigno = significativos(trozo ?? []).length === 0;
    trozo?.push(atomo);
    if (atomo.base[0] === '\\left') hondo += 1;
    if (atomo.base[0] === '\\right') hondo -= 1;
    if (hondo === 0 && atomo.clase === 'operador' && !esSigno) trozos.push([]);
  }
  return trozos;
}

/**
 * Lo que ocupará una fórmula en línea y dónde caerá cada símbolo, a ojo y en emes. Sirve para elegir su tamaño y
 * guardar el sitio de los nombres al construir, cuando todavía no hay un navegador que mida: tira a largo.
 */
export function medirAOjo(
  tex: string,
  marcas: readonly Marca[] = [],
): { readonly ancho: number; readonly pieza: number; readonly sitios: ReadonlyMap<string, Sitio> } {
  const sitios = new Map<string, Sitio>();
  const buscados = marcas.map(({ id, tex: suyo }) => ({ id, primero: significativos(leer(suyo))[0] }));

  const deLista = (atomos: Lista): number => atomos.reduce((suma, atomo) => suma + deAtomo(atomo), 0);
  const deBase = ({ clase, base }: Atomo): number => {
    const [pieza = '', ...argumentos] = base;
    const dentro = argumentos.filter((parte) => typeof parte !== 'string').map(deLista);
    if (dentro.length > 0) return Math.max(...dentro) + 0.4;
    if (clase === 'espacio') return 0.25;
    if (clase === 'operador') return 1.4;
    // De `\text{prep}` se cuentan las letras; de `\alpha`, una.
    const [primero] = argumentos;
    const texto =
      typeof primero === 'string' ? primero.replace(/[{}]/gu, '') : typeof pieza === 'string' ? pieza : '';
    const letras = texto.startsWith('\\') && clase !== 'funcion' ? 1 : texto.replace('\\', '').length;
    return 0.6 * letras;
  };
  const deAtomo = (atomo: Atomo): number => {
    const { sub, sup } = atomo;
    return deBase(atomo) + 0.75 * Math.max(sub === null ? 0 : deLista(sub), sup === null ? 0 : deLista(sup));
  };

  const situar = (atomos: Lista, desde: number, cuerpo: number, libre: Omit<Sitio, 'x'>): void => {
    let x = desde;
    for (const atomo of atomos) {
      const suyo = buscados.find(
        ({ primero }) => primero !== undefined && sinExponente(primero) === sinExponente(atomo),
      );
      const base = deBase(atomo) * cuerpo;
      if (suyo !== undefined) {
        const antes = sitios.get(suyo.id);
        const mejora =
          antes === undefined || (!antes.abajo && (libre.abajo || (!antes.arriba && libre.arriba)));
        if (mejora) sitios.set(suyo.id, { x: x + base / 2, ...libre });
      }
      const partes = atomo.base.filter((parte) => typeof parte !== 'string');
      partes.forEach((parte, lugar) => {
        const centrada = x + (base - deLista(parte) * cuerpo) / 2;
        situar(parte, centrada, cuerpo, {
          abajo: libre.abajo && lugar === partes.length - 1,
          arriba: libre.arriba && lugar === 0,
        });
      });
      if (atomo.sup !== null) situar(atomo.sup, x + base, cuerpo * 0.75, libre);
      x += deAtomo(atomo) * cuerpo;
    }
  };
  const atomos = leer(tex);
  situar(atomos, 0, 1, { abajo: true, arriba: true });
  return { ancho: deLista(atomos), pieza: Math.max(0, ...trozosDe(atomos).map(deLista)), sitios };
}
