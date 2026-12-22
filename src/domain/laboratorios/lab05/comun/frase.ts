/**
 * Lo que dice una declaración, en español: «`p` es un puntero a un array de 3 `int`».
 *
 * La frase sigue el orden de las capas, del nombre hacia fuera, y por eso se puede escribir a la vez que el
 * analizador trabaja: cada trozo sabe qué nodo del árbol lo dice y en qué paso queda claro. Lo que se ve
 * de la frase en un paso es siempre el principio de la frase entera.
 */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Analisis, ClaseDePaso } from './analizador.ts';
import type { IdNodo } from './arbol.ts';
import type {
  Capa,
  CapaArray,
  CapaFuncion,
  ClaseDeDeclarado,
  Declarado,
  Lectura,
  ParametroLeido,
} from './significado.ts';
import { cvDe, escribirTipo, esVoid, seDecideAlEjecutar } from './tipos.ts';
import type { Cv, Tipo } from './tipos.ts';

export interface Fragmento {
  readonly texto: string;
  /** El nodo que lo dice, para encenderlos juntos. */
  readonly nodo: IdNodo;
  /** Paso del analizador en el que se escribe. */
  readonly paso: number;
  /** A qué parte de la declaración pertenece: 0 el nombre, 1 la capa pegada a él… y al final la base. */
  readonly orden: number;
}

/** Qué hay justo antes: manda en el artículo y en el plural. */
interface Hueco {
  readonly tras: 'verbo' | 'preposicion' | 'nada';
  readonly plural: boolean;
}

const TRAS_VERBO: Hueco = { tras: 'verbo', plural: false };
const TRAS_NADA: Hueco = { tras: 'nada', plural: false };

const ADJETIVOS: Readonly<Record<string, readonly [string, string]>> = {
  const: ['constante', 'constantes'],
  volatile: ['volátil', 'volátiles'],
  restrict: ['`restrict`', '`restrict`'],
  _Atomic: ['atómico', 'atómicos'],
};

/** Cada uno con un espacio delante: ` constante`, ` constante, volátil y `restrict``. */
function adjetivos(cv: Cv, plural: boolean): string {
  const todos = cv.map((cual) => ADJETIVOS[cual]?.[plural ? 1 : 0] ?? cual);
  const ultimo = todos.pop();
  if (ultimo === undefined) return '';
  return todos.length === 0 ? ` ${ultimo}` : ` ${todos.join(', ')} y ${ultimo}`;
}

/** En qué paso ocurre cada cosa sobre cada nodo. */
function indicePasos({ pasos }: Analisis): (clase: ClaseDePaso, nodo: IdNodo) => number {
  const indice = new Map<string, number>();
  pasos.forEach(({ clase, nodo }, posicion) => {
    const clave = `${clase} ${nodo ?? ''}`;
    if (!indice.has(clave)) indice.set(clave, posicion);
  });
  return (clase, nodo) => indice.get(`${clase} ${nodo}`) ?? pasos.length - 1;
}

const PASO_DE_CAPA = {
  puntero: 'aplica-prefijo',
  referencia: 'aplica-prefijo',
  miembro: 'aplica-prefijo',
  array: 'array',
  funcion: 'cierra-parametros',
} as const satisfies Record<Capa['clase'], ClaseDePaso>;

/** Lo que dice de un tipo lo lleva una frase con comas: hace falta otra para separarla de la siguiente. */
const llevaComas = ({ capas, base }: Lectura): boolean =>
  capas.some(({ clase }) => clase === 'funcion') ||
  base.alias?.clase === 'referencia' ||
  (capas.length === 0 && (base.alias?.clase === 'array' || base.alias?.clase === 'funcion'));

class Redactor {
  readonly fragmentos: Fragmento[] = [];
  private readonly pasoDe: (clase: ClaseDePaso, nodo: IdNodo) => number;
  private readonly analisis: Analisis;
  private orden = 0;
  /** Dentro de unos parámetros o de un retorno final, las capas no cuentan como partes de la declaración. */
  private hondura = 0;

  constructor(analisis: Analisis) {
    this.analisis = analisis;
    this.pasoDe = indicePasos(analisis);
  }

  decir(texto: string, nodo: IdNodo, clase: ClaseDePaso): void {
    if (texto === '') return;
    this.fragmentos.push({ texto, nodo, paso: this.pasoDe(clase, nodo), orden: this.orden });
  }

  private entrar(orden: number): void {
    if (this.hondura === 0) this.orden = orden;
  }

  private aparte(hacer: () => void): void {
    this.hondura += 1;
    hacer();
    this.hondura -= 1;
  }

  /** Lo que queda por decir de una lectura a partir de su capa número `desde`. */
  resto(lectura: Lectura, desde: number, hueco: Hueco, que: ClaseDeDeclarado | 'parametro' | 'tipo'): void {
    const capa = lectura.capas[desde];
    this.entrar(desde + 1);
    if (capa === undefined) {
      this.base(lectura, hueco, desde);
      if (que === 'parametro' && desde === 0) this.ajuste(lectura);
      return;
    }
    const { nodo } = capa;
    const paso = PASO_DE_CAPA[capa.clase];
    const plural = hueco.plural;
    const seguir = (tras: Hueco['tras'], suyo = plural) => {
      this.resto(lectura, desde + 1, { tras, plural: suyo }, que);
    };
    const un = (singular: string, enPlural: string, articulo = 'un') =>
      plural ? enPlural : hueco.tras === 'nada' ? singular : `${articulo} ${singular}`;
    switch (capa.clase) {
      case 'puntero':
        this.decir(`${un('puntero', 'punteros')}${adjetivos(capa.cv, plural)} a `, nodo, paso);
        seguir('preposicion');
        return;
      case 'referencia': {
        const clase = this.claseDeReferencia(capa.valor === 'rvalue', lectura, desde, que);
        this.decir(`${un('referencia', 'referencias', 'una')}${clase} a `, nodo, paso);
        seguir('preposicion');
        return;
      }
      case 'miembro': {
        const deFuncion = lectura.capas[desde + 1]?.clase === 'funcion';
        const que2 = deFuncion
          ? plural
            ? 'funciones miembro'
            : 'una función miembro'
          : plural
            ? 'miembros'
            : 'un miembro';
        const verbo = deFuncion ? '' : plural ? 'que son ' : 'que es ';
        this.decir(
          `${un('puntero', 'punteros')}${adjetivos(capa.cv, plural)} a ${que2} de \`${capa.de}\` ${verbo}`,
          nodo,
          paso,
        );
        seguir('verbo');
        return;
      }
      case 'array':
        if (que === 'parametro' && desde === 0) {
          this.decir(
            `un puntero${adjetivos(capa.cv, false)} (escrito \`${this.corchetes(capa)}\`) a `,
            nodo,
            paso,
          );
          seguir('preposicion', false);
          return;
        }
        this.decir(
          `${un('array', 'arrays')} ${cuantos(capa, desde === 0 && this.conValorInicial(lectura))}`,
          nodo,
          paso,
        );
        // «Un array de 1 puntero», y no «de 1 un puntero».
        seguir(capa.limite === 1 ? 'nada' : 'preposicion', capa.limite !== 1);
        return;
      case 'funcion':
        this.funcion(lectura, desde, capa, hueco, que);
        return;
    }
  }

  private conValorInicial({ nodo }: Lectura): boolean {
    const completo = this.analisis.nodos[nodo];
    return completo?.regla === 'declarador-completo' && completo.inicializador !== null;
  }

  /** Los corchetes de un parámetro, como se escribieron: `[static 3]`. */
  private corchetes({ nodo }: CapaArray): string {
    const { nodos, simbolos, texto } = this.analisis;
    const propios = nodos[nodo]?.simbolos ?? [];
    const [abre, cierra] = [propios[0], propios.at(-1)].map((indice) => simbolos[indice ?? -1]);
    return texto.slice(abre?.desde ?? 0, cierra?.hasta ?? 0);
  }

  private claseDeReferencia(
    aRvalue: boolean,
    lectura: Lectura,
    desde: number,
    que: ClaseDeDeclarado | 'parametro' | 'tipo',
  ): string {
    if (!aRvalue) return ' (`&`)';
    const { tipo } = lectura.base;
    const ultima = desde === lectura.capas.length - 1;
    // `T&&` solo reenvía si `T` se deduce en esa misma llamada, y `auto&&` siempre ([temp.deduct.call] ¶3).
    const deT = que === 'parametro' && tipo?.clase === 'parametro' && !tipo.deClase && tipo.cv.length === 0;
    const deAuto = tipo?.clase === 'marcador' && tipo.forma === 'auto' && tipo.cv.length === 0;
    return ultima && (deT || deAuto) ? ' de reenvío (`&&`)' : ' a rvalue (`&&`)';
  }

  private funcion(
    lectura: Lectura,
    desde: number,
    capa: CapaFuncion,
    { tras, plural }: Hueco,
    que: ClaseDeDeclarado | 'parametro' | 'tipo',
  ): void {
    const { nodo, parametros, variadica } = capa;
    const abre = 'abre-parametros';
    const cierra = 'cierra-parametros';
    const verbo = (singular: string, enPlural: string) => (plural ? enPlural : singular);
    const deMiembro = lectura.capas[desde - 1]?.clase === 'miembro';
    if (que === 'destructor') {
      this.decir('el destructor', nodo, cierra);
      return;
    }
    let sujeto = plural ? 'funciones que ' : tras === 'nada' ? 'función que ' : 'una función que ';
    if (deMiembro) sujeto = 'que ';
    else if (que === 'constructor') sujeto = 'un constructor que ';
    else if (que === 'metodo' && desde === 0) sujeto = 'una función miembro que ';
    else if (que === 'parametro' && desde === 0)
      sujeto = 'un puntero (escrito como función) a una función que ';
    this.decir(sujeto, nodo, abre);

    const cuantosRecibe = parametros.length + (variadica ? 1 : 0);
    if (cuantosRecibe === 0) this.decir(verbo('no recibe nada', 'no reciben nada'), nodo, cierra);
    else {
      this.decir(verbo('recibe ', 'reciben '), nodo, abre);
      const conComas = parametros.map(({ lectura: suya }) => llevaComas(suya));
      parametros.forEach(({ lectura: suya, paquete, esObjeto, nodo: suyo }, posicion) => {
        if (posicion > 0) {
          const ultimo = posicion === cuantosRecibe - 1;
          const separa = ultimo ? (conComas[posicion - 1] === true ? ', y ' : ' y ') : ', ';
          this.decir(separa, nodo, cierra);
          this.adelantar(suyo);
        }
        this.aparte(() => {
          if (esObjeto) this.decir('su objeto como ', suyo, 'especificador');
          if (paquete) this.decir('un paquete de parámetros, cada uno ', suyo, 'especificador');
          if (esObjeto || paquete) this.adelantar(suyo);
          this.resto(suya, 0, TRAS_VERBO, 'parametro');
        });
      });
      if (variadica) {
        const antes = parametros.length === 0 ? '' : conComas.at(-1) === true ? ', y ' : ' y ';
        this.decir(`${antes}los argumentos que se quieran (\`...\`)`, nodo, cierra);
      }
    }

    const clausulas = clausulasDe(capa, plural);
    const enredada = cuantosRecibe > 1 || parametros.some(({ lectura: suya }) => llevaComas(suya));
    const acabaAqui = que === 'constructor' && desde === 0;
    for (const [posicion, clausula] of clausulas.entries()) {
      const ultima = acabaAqui && posicion === clausulas.length - 1;
      this.decir(`${!ultima ? ', ' : enredada ? ', y ' : ' y '}${clausula}`, nodo, cierra);
    }
    if (acabaAqui) return;

    const y = clausulas.length === 0 && enredada ? ', y ' : ' y ';
    const devuelve = capa.retornoFinal ?? lectura;
    const siguiente = capa.retornoFinal === null ? desde + 1 : 0;
    const nada =
      siguiente >= devuelve.capas.length &&
      devuelve.base.alias === null &&
      devuelve.base.tipo !== null &&
      esVoid(devuelve.base.tipo);
    if (nada) {
      this.entrar(lectura.capas.length + 1);
      this.decir(`${y}${verbo('no devuelve nada', 'no devuelven nada')}`, devuelve.nodo, 'fin-de-declarador');
      return;
    }
    this.decir(`${y}${verbo('devuelve ', 'devuelven ')}`, nodo, cierra);
    if (capa.retornoFinal === null) this.resto(lectura, desde + 1, TRAS_VERBO, 'tipo');
    else {
      const final = capa.retornoFinal;
      this.aparte(() => {
        this.resto(final, 0, TRAS_VERBO, 'tipo');
      });
    }
  }

  /**
   * Las palabras que enlazan con un parámetro se escriben justo antes que él: su paso es el de lo primero
   * que ese parámetro va a decir, y no el del final de la lista.
   */
  private adelantar(parametro: IdNodo): void {
    const { momentos } = this.analisis;
    const abre = momentos[parametro]?.abre ?? 0;
    for (let i = this.fragmentos.length - 1; i >= 0; i -= 1) {
      const fragmento = this.fragmentos[i];
      if (fragmento === undefined || fragmento.paso <= abre) return;
      this.fragmentos[i] = { ...fragmento, paso: abre };
    }
  }

  /** Un alias de array o de función, como parámetro, es un puntero, y en lo escrito no se ve ([dcl.fct] ¶5). */
  private ajuste({ base, nodo }: Lectura): void {
    const { alias, tipo } = base;
    if (tipo === null || (alias?.clase !== 'array' && alias?.clase !== 'funcion')) return;
    const a = tipo.clase === 'array' ? `\`${this.escribir(tipo.de)}\`` : 'esa función';
    this.decir(`, que como parámetro pasa a ser un puntero a ${a}`, nodo, 'fin-de-declarador');
  }

  private escribir(tipo: Tipo): string {
    return escribirTipo(tipo, '', { lenguaje: this.analisis.lenguaje });
  }

  /** Lo que pasa cuando el alias ya era una referencia: dos se juntan en una, y un `const` no hace nada. */
  private sobreReferencia({ capas, base, nodo }: Lectura, desde: number): void {
    const { alias, tipo } = base;
    if (alias?.clase !== 'referencia' || tipo?.clase !== 'referencia') return;
    const [, puestos = '', nombre = ''] = /^((?:(?:const|volatile) )*)(.*)$/su.exec(base.escrito) ?? [];
    const capa = capas[desde - 1];
    const signo = (valor: string) => (valor === 'rvalue' ? '&&' : '&');
    if (capa?.clase === 'referencia') {
      const junta = capa.valor === 'rvalue' ? tipo.valor : 'lvalue';
      this.decir(
        `, y como \`${nombre}\` ya es una referencia (\`${signo(alias.valor)}\`), las dos se quedan en una: \`${this.escribir({ ...tipo, valor: junta })}\``,
        nodo,
        'fin-de-declarador',
      );
    } else if (puestos !== '') {
      this.decir(
        `, y ese \`${puestos.trim()}\` no hace nada, porque \`${nombre}\` es una referencia`,
        nodo,
        'fin-de-declarador',
      );
    }
  }

  private base(lectura: Lectura, { tras, plural }: Hueco, desde: number): void {
    const { base, nodo } = lectura;
    const paso = 'fin-de-declarador';
    if (base.tipo?.clase === 'marcador') {
      this.decir(`algo de tipo deducido (\`${base.escrito}\`)`, nodo, paso);
      return;
    }
    const articulo = tras === 'verbo' && !plural ? 'un ' : '';
    this.decir(`${articulo}\`${base.escrito}\``, nodo, paso);
    this.sobreReferencia(lectura, desde);
  }
}

/** Cuántos elementos tiene. `contado` dice si el tamaño ha salido de su valor inicial ([dcl.array] ¶7). */
function cuantos({ limite }: CapaArray, contado: boolean): string {
  if (limite === null) return `(${contado ? 'tan largo como su valor inicial' : 'sin decir de cuántos'}) de `;
  if (seDecideAlEjecutar(limite))
    return `de tamaño variable (\`${limite.variable === '*' ? '[*]' : limite.variable}\`) de `;
  return typeof limite === 'number' ? `de ${numeroEscrito(limite)} ` : `de \`${limite}\` `;
}

function clausulasDe({ cv, referencia, noLanza, noexcept }: CapaFuncion, plural: boolean): string[] {
  const clausulas: string[] = [];
  if (cv.includes('const')) clausulas.push(`no ${plural ? 'modifican' : 'modifica'} su objeto (\`const\`)`);
  if (cv.includes('volatile')) clausulas.push(`${plural ? 'admiten' : 'admite'} objetos \`volatile\``);
  if (referencia !== null) {
    const sobre = referencia === 'lvalue' ? 'un lvalue (`&`)' : 'un rvalue (`&&`)';
    clausulas.push(`solo se ${plural ? 'llaman' : 'llama'} sobre ${sobre}`);
  }
  if (noLanza === true)
    clausulas.push(`${plural ? 'prometen' : 'promete'} no lanzar excepciones (\`noexcept\`)`);
  if (noLanza === null)
    clausulas.push(`no ${plural ? 'lanzan' : 'lanza'} excepciones si se cumple su \`${noexcept}\``);
  return clausulas;
}

/** ¿Se ha escrito `const` en la capa de fuera, o en la base si no hay capas? En un array, en sus elementos. */
function esConstante({ capas, base }: Lectura): boolean {
  const fuera = capas.find(({ clase }) => clase !== 'array');
  if (fuera === undefined) return base.tipo !== null && cvDe(base.tipo).includes('const');
  return 'cv' in fuera && fuera.cv.includes('const');
}

/** Un alias no es nada: solo nombra un tipo. */
const empezar = (redactor: Redactor, nombre: string, nodo: IdNodo, que: ClaseDeDeclarado): void => {
  redactor.decir(`\`${nombre}\` ${que === 'alias' ? 'nombra el tipo ' : 'es '}`, nodo, 'nombre');
};

/** La frase de un nombre declarado, en trozos. */
export function fraseDe(
  { nombre, que, lectura, sueltas, bits, nodo: propio }: Declarado,
  analisis: Analisis,
): readonly Fragmento[] {
  const redactor = new Redactor(analisis);
  const nodoDelNombre = Object.values(analisis.nodos).find(
    (nodo) =>
      nodo.regla === 'declarador' &&
      nodo.forma === 'nombre' &&
      nodo.nombre === nombre &&
      estaEn(analisis, nodo.id, lectura, que),
  );
  const nodo = nodoDelNombre?.id ?? lectura.nodo;
  empezar(redactor, nombre, nodo, que);
  redactor.resto(lectura, 0, que === 'alias' ? TRAS_NADA : TRAS_VERBO, que);
  if (bits !== null) {
    const cuantos = typeof bits === 'number' ? String(bits) : `\`${bits}\``;
    redactor.decir(` que ocupa ${cuantos} ${bits === 1 ? 'bit' : 'bits'}`, propio, 'bits');
  }
  const noBasta = lectura.capas.map((capa) => (capa.clase === 'array' ? capa.noBasta : null)).find(Boolean);
  if (noBasta !== undefined && noBasta !== null) {
    redactor.decir(
      `. \`${noBasta}\` es \`const\`, y para C eso no basta: el tamaño solo sería fijo con \`constexpr\``,
      lectura.nodo,
      'fin-de-declarador',
    );
  }
  // El `const` que pone `constexpr` no está escrito en ninguna capa.
  if (sueltas.includes('constexpr') && ['variable', 'miembro'].includes(que) && !esConstante(lectura)) {
    redactor.decir(`, y \`${nombre}\` es constante por ser \`constexpr\``, lectura.nodo, 'fin-de-declarador');
  }
  return redactor.fragmentos;
}

/** Lo que es un parámetro, con palabras: «un puntero a una función que recibe un `int`…». */
export function fraseDeParametro({ lectura, paquete }: ParametroLeido, analisis: Analisis): string {
  const redactor = new Redactor(analisis);
  if (paquete) redactor.decir('un paquete de parámetros, cada uno ', lectura.nodo, 'especificador');
  redactor.resto(lectura, 0, TRAS_VERBO, 'parametro');
  return textoDe(redactor.fragmentos);
}

/** ¿Es ese nombre el de esta declaración, y no otro igual en otro sitio? */
function estaEn(
  { padres, momentos }: Analisis,
  id: IdNodo,
  { nodo }: Lectura,
  que: ClaseDeDeclarado,
): boolean {
  // En `using X = tipo;` el nombre es hermano del tipo; en lo demás, cuelga del declarador completo.
  const tope = que === 'alias' && padres[id] === padres[nodo] ? id : nodo;
  for (
    let actual: IdNodo | null | undefined = id;
    actual !== null && actual !== undefined;
    actual = padres[actual]
  ) {
    if (actual === tope) return momentos[id] !== undefined;
  }
  return false;
}

export const textoDe = (fragmentos: readonly Fragmento[]): string =>
  fragmentos.map(({ texto }) => texto).join('');

/** Lo que se diría leyendo las capas en otro orden, como hacen las recetas que se equivocan. */
export function fraseEnOrden(
  { nombre, que, lectura }: Declarado,
  capas: readonly Capa[],
  analisis: Analisis,
): readonly Fragmento[] {
  const redactor = new Redactor(analisis);
  empezar(redactor, nombre, lectura.nodo, que);
  redactor.resto({ ...lectura, capas }, 0, que === 'alias' ? TRAS_NADA : TRAS_VERBO, que);
  return redactor.fragmentos;
}
