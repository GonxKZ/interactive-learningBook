/**
 * Una línea en la que el compilador tiene que deducir algo: una llamada a una plantilla, una variable con
 * `auto` o con `decltype(auto)`, o un objeto de una plantilla de clase a la que no se le dan argumentos.
 */
import type { DeclaradorCompleto, Expresion, Sentencia } from './arbol.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';
import { juzgar } from './categorias.ts';
import type { Juicio } from './categorias.ts';
import { noSeLee } from './consejos.ts';
import { convertir, esClase } from './conversiones.ts';
import { conDecltypeAuto, deducir, leerArgumentoDado, siSeEstrecha } from './deduccion.ts';
import type { Argumento, Deduccion } from './deduccion.ts';
import { elegirMolde, esLaMisma } from './eleccion.ts';
import type { EleccionDeMolde } from './eleccion.ts';
import { desglosar } from './huecos.ts';
import type { Valor } from './huecos.ts';
import { conEscritos, esClaseSinArgumentos, guiasDe, moldeDe, moldeDeVariables } from './moldes.ts';
import type { Molde } from './moldes.ts';
import { marcadorDe } from './significado.ts';
import type { Declarado } from './significado.ts';
import { Taller } from './taller.ts';
import { escribirTipo, mismoTipo, sinCv } from './tipos.ts';
import type { Tipo } from './tipos.ts';
import { alLlegar, loQueImpide } from './uso.ts';
import type { Impide } from './uso.ts';

export interface FalloDeLinea {
  /** `error` si no compila; `limite` si aquí no se sabe leer. */
  readonly clase: 'error' | 'limite';
  readonly mensaje: string;
  readonly regla: string | null;
}

export type LineaEstudiada =
  | { readonly clase: 'fallo'; readonly fallo: FalloDeLinea }
  /** `decltype(auto) x = e;`: no hay molde. */
  | {
      readonly clase: 'copia';
      readonly nombre: string;
      readonly dado: string;
      readonly juicio: Juicio;
      readonly tipo: Tipo;
    }
  | {
      readonly clase: 'deduccion';
      /** Qué se deduce: los tipos de una llamada, los de unas variables o los argumentos de una clase. */
      readonly que: 'llamada' | 'variable' | 'clase';
      readonly nombre: string;
      readonly argumentos: readonly Argumento[];
      readonly candidatas: readonly Deduccion[];
      readonly eleccion: EleccionDeMolde;
      /** Con la clase ya decidida, si el objeto se puede construir. `null` si no se construye ninguno. */
      readonly construccion: Construccion | null;
      /** Por qué la que se ha elegido no se puede usar, o `null` si se puede. */
      readonly uso: Impide | null;
    };

/** Las guías solo dicen qué clase es. El objeto lo hace después uno de sus constructores ([over.match.class.deduct] ¶5). */
export type Construccion =
  | { readonly clase: 'sale'; readonly suya: Tipo; readonly con: Deduccion | null }
  | {
      readonly clase: 'error' | 'limite';
      readonly suya: Tipo;
      readonly mensaje: string;
      readonly regla: string | null;
    };

class NoSeSigue extends Error {
  readonly fallo: FalloDeLinea;
  constructor(clase: FalloDeLinea['clase'], mensaje: string, regla: string | null = null) {
    super(mensaje);
    this.name = 'NoSeSigue';
    this.fallo = { clase, mensaje, regla };
  }
}

const QUE_ESCRIBIR =
  'Aquí va una llamada a una plantilla, como `f(x);`, o una variable con `auto`, como `auto y = x;`.';

export function estudiarLinea(cabecera: string, linea: string): LineaEstudiada {
  try {
    return new Lector(cabecera, linea).leer();
  } catch (error) {
    if (error instanceof NoSeSigue) return { clase: 'fallo', fallo: error.fallo };
    throw error;
  }
}

class Lector {
  private readonly taller: Taller;
  private readonly desde: number;

  constructor(cabecera: string, linea: string) {
    this.taller = new Taller(`${cabecera}\n${linea}`);
    this.desde = cabecera.length;
  }

  leer(): LineaEstudiada {
    const { analisis, significado } = this.taller;
    const [error] = significado.errores;
    if (error !== undefined)
      throw new NoSeSigue(noSeLee(error) ? 'limite' : 'error', error.mensaje, error.regla);
    const escondido = this.taller.escondidoSinHueco();
    if (escondido !== null)
      throw new NoSeSigue(
        'limite',
        `\`${escondido}\` no es público, y aquí se nombra directamente. Esta mesa solo sabe contestar cuando se llega a él por el hueco.`,
      );
    const suyas = analisis.sentencias.filter(({ desde }) => desde > this.desde);
    const [sentencia, otra] = suyas;
    if (sentencia === undefined || otra !== undefined) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    if (sentencia.clase === 'expresion') return this.llamada(sentencia.expresion);
    if (sentencia.clase === 'declaracion') return this.declaracion(sentencia);
    throw new NoSeSigue('limite', QUE_ESCRIBIR);
  }

  private dado(expresion: Expresion): Argumento {
    const leido = leerArgumentoDado(expresion, this.taller);
    if (leido.ok) return leido.argumento;
    const { clase, mensaje, regla } = leido.fallo;
    throw new NoSeSigue(clase === 'limite' ? 'limite' : 'error', mensaje, regla);
  }

  private deducirTodas(
    moldes: readonly Molde[],
    argumentos: readonly Argumento[],
    escritos: readonly Valor[],
  ) {
    const candidatas = moldes.map((molde) => deducir(molde, { argumentos, escritos }, this.taller));
    const eleccion = elegirMolde(candidatas, argumentos, this.taller);
    const elegida = eleccion.clase === 'una' ? candidatas[eleccion.cual] : undefined;
    // Una guía solo dice qué clase es: lo que haga falta para construirla se mira al construir.
    const esGuia = elegida !== undefined && !['funcion', 'variable'].includes(elegida.molde.origen);
    const uso = elegida === undefined || esGuia ? null : loQueImpide(elegida, argumentos, this.taller);
    return { candidatas, eleccion, uso };
  }

  // ─── Llamadas ───────────────────────────────────────────────────────────────────────────────

  private llamada(expresion: Expresion): LineaEstudiada {
    if (expresion.clase !== 'llamada') throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const { funcion, argumentos } = expresion;
    const { nombre, declarados, objeto } =
      funcion.clase === 'acceso' ? this.metodo(funcion) : { ...this.funcion(funcion), objeto: null };
    const partes = desglosar(nombre);
    const escritos = (partes?.argumentos ?? []).map((texto) => {
      const valor = this.taller.leerArgumento(texto);
      if (valor === null) throw new NoSeSigue('limite', `Esta mesa no sabe qué es ${citarCodigo(texto)}.`);
      return valor;
    });
    const moldes: Molde[] = [];
    for (const uno of declarados) {
      const molde = moldeDe(uno, this.taller);
      // Declarar dos veces la misma no la convierte en dos.
      if (molde !== null && !moldes.some((otra) => esLaMisma(otra, molde, this.taller))) moldes.push(molde);
    }
    if (moldes.every(({ huecos }) => huecos.length === 0))
      throw new NoSeSigue('limite', `\`${nombre}\` no es una plantilla: no hay nada que deducir.`);
    if (objeto !== null && moldes.some(({ conObjeto }) => !conObjeto))
      throw new NoSeSigue(
        'limite',
        'De los métodos, esta mesa solo mira los que reciben su objeto como un parámetro, escrito con `this`.',
      );
    const dados = [...(objeto === null ? [] : [objeto]), ...argumentos.map((uno) => this.dado(uno))];
    const suyas = this.deducirTodas(
      partes === null ? moldes : moldes.filter(({ huecos }) => huecos.length > 0),
      dados,
      escritos,
    );
    return {
      clase: 'deduccion',
      que: 'llamada',
      nombre: partes?.plantilla ?? nombre,
      argumentos: dados,
      ...suyas,
      construccion: null,
    };
  }

  private funcion(funcion: Expresion): { nombre: string; declarados: readonly Declarado[] } {
    let suya = funcion;
    while (suya.clase === 'parentesis') suya = suya.dentro;
    if (suya.clase !== 'nombre') throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const nombre = suya.nombre.replace(/^::/u, '');
    const base = desglosar(nombre)?.plantilla ?? nombre;
    const declarados = this.taller.significado.declarados.filter(
      (uno) => uno.que === 'funcion' && `${uno.ruta}${uno.nombre}` === base,
    );
    if (declarados.length === 0)
      throw new NoSeSigue(
        'limite',
        `\`${base}\` no es una plantilla de las de arriba: no hay nada que deducir.`,
      );
    return { nombre, declarados };
  }

  /** `s.yo()`: el objeto es el primer argumento. */
  private metodo({ objeto, operador, miembro }: Extract<Expresion, { clase: 'acceso' }>) {
    const dado = this.dado(objeto);
    const { operando } = dado;
    if (operando === null) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const { tipo } = operando;
    const suyo: Argumento =
      operador === '->' && tipo.clase === 'puntero'
        ? {
            ...dado,
            texto: `*${dado.texto}`,
            referencia: null,
            operando: { tipo: tipo.a, categoria: 'lvalue', nulo: false },
          }
        : dado;
    const suTipo = suyo.operando?.tipo ?? tipo;
    if (suTipo.clase !== 'nombrado' || !esClase(suTipo))
      throw new NoSeSigue(
        'error',
        `${citarCodigo(suyo.texto)} es de tipo ${enTexto(sinCv(suTipo))}, y eso no tiene métodos.`,
        '[expr.ref] ¶4',
      );
    const clase = suTipo.nombre;
    const conocida = this.taller.claseDe(suTipo);
    // De una clase de la biblioteca o de una que hereda no se sabe qué métodos tiene.
    if (conocida === undefined || conocida.bases.length > 0 || desglosar(clase) !== null)
      throw new NoSeSigue(
        'limite',
        `De los métodos, esta mesa solo mira los de una clase escrita aquí entera, sin plantillas ni herencia.`,
      );
    const nombre = desglosar(miembro)?.plantilla ?? miembro;
    const declarados = this.taller.significado.declarados.filter(
      (uno) => uno.que === 'metodo' && uno.ruta === `${clase}::` && uno.nombre === nombre,
    );
    if (declarados.length === 0)
      throw new NoSeSigue(
        'error',
        `\`${clase}\` no tiene ningún método \`${nombre}\`.`,
        '[basic.lookup.general] ¶1',
      );
    return { nombre: miembro, declarados, objeto: suyo };
  }

  // ─── Variables ──────────────────────────────────────────────────────────────────────────────

  private declaracion(sentencia: Extract<Sentencia, { clase: 'declaracion' }>): LineaEstudiada {
    const { declarados } = this.taller.significado;
    const variables = sentencia.declaradores.flatMap((completo) => {
      const declarado = declarados.find(({ nodo }) => nodo === completo.id);
      return declarado?.que === 'variable' ? [{ declarado, completo }] : [];
    });
    const [primera] = variables;
    if (primera === undefined) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const { tipo } = primera.declarado.lectura;
    const clase = esClaseSinArgumentos(tipo, this.taller);
    const esCopia = tipo !== null && marcadorDe(tipo) === 'decltype(auto)';
    // Todas tienen que dar el mismo tipo ([dcl.spec.auto.general] ¶7, [dcl.type.class.deduct] ¶1).
    if (variables.length > 1 && (clase !== null || esCopia))
      throw new NoSeSigue(
        'limite',
        `Con ${esCopia ? '`decltype(auto)`' : 'una plantilla de clase'}, esta mesa mira una sola variable en cada línea.`,
      );
    if (clase !== null) return this.objeto(clase, primera.completo);
    const conAuto = variables.filter(({ declarado }) => {
      const suyo = declarado.lectura.tipo;
      return suyo !== null && marcadorDe(suyo) !== null;
    });
    if (tipo === null || conAuto.length === 0) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    if (esCopia) return this.copia(primera);
    const datos = conAuto.map(({ declarado, completo }) => {
      const { valor, deLista } = elValor(completo, declarado.nombre);
      return { declarado, deLista, argumento: this.dado(valor) };
    });
    this.sonDeLoMismo(datos);
    const molde = moldeDeVariables(datos);
    const argumentos = datos.map(({ argumento }) => argumento);
    return {
      clase: 'deduccion',
      que: 'variable',
      nombre: molde.nombre,
      argumentos,
      ...this.deducirTodas([molde], argumentos, []),
      construccion: null,
    };
  }

  /**
   * Con `= {1, 2}`, `auto` es un `std::initializer_list` entero, y en las demás variables de la línea tiene que
   * serlo también ([dcl.spec.auto.general] ¶7).
   */
  private sonDeLoMismo(
    datos: readonly {
      readonly deLista: boolean;
      readonly declarado: Declarado;
      readonly argumento: Argumento;
    }[],
  ): void {
    const conLista = datos.find(({ deLista }) => deLista);
    const sinLista = datos.find(({ deLista }) => !deLista);
    if (conLista === undefined || sinLista === undefined) return;
    if (datos.some(({ argumento: { operando } }) => operando !== null && esUnaLista(operando.tipo)))
      throw new NoSeSigue(
        'limite',
        'Esta mesa no sabe si todas las variables de la línea son del mismo tipo.',
      );
    throw new NoSeSigue(
      'error',
      `\`auto\` tiene que ser lo mismo en toda la línea. En \`${conLista.declarado.nombre}\` es un \`std::initializer_list\`, y en \`${sinLista.declarado.nombre}\` no.`,
      '[dcl.spec.auto.general] ¶7',
    );
  }

  private copia({
    declarado,
    completo,
  }: {
    declarado: Declarado;
    completo: DeclaradorCompleto;
  }): LineaEstudiada {
    const { analisis, significado } = this.taller;
    const { valor } = elValor(completo, declarado.nombre);
    if (valor.clase === 'llaves')
      throw new NoSeSigue(
        'error',
        'Una lista entre llaves no es una expresión: no hay tipo que copiar.',
        '[dcl.type.decltype] ¶1',
      );
    const { juicios, fallo } = juzgar(valor, analisis, significado);
    const juicio = juicios.get(valor.id);
    if (juicio === undefined || fallo !== null)
      throw new NoSeSigue(
        fallo?.clase ?? 'error',
        fallo?.mensaje ?? 'Eso no es una expresión.',
        fallo?.regla ?? null,
      );
    const dado = analisis.texto.slice(valor.desde, valor.hasta).replace(/\s+/gu, ' ');
    const tipo = conDecltypeAuto(juicio);
    if (tipo.clase === 'array' || tipo.clase === 'funcion')
      throw new NoSeSigue(
        'error',
        tipo.clase === 'array'
          ? `\`${declarado.nombre}\` queda de tipo ${enTexto(tipo)}, y un array no se puede inicializar con otro.`
          : `\`${declarado.nombre}\` queda de tipo ${enTexto(tipo)}, y una variable no puede ser una función.`,
      );
    // Una `int&&` con nombre es un lvalue: se copia el tipo, y luego no se le puede ligar.
    if (tipo.clase === 'referencia' && convertir(juicio, tipo, () => []) === null)
      throw new NoSeSigue(
        'error',
        `\`${declarado.nombre}\` queda de tipo ${enTexto(tipo)}, y ${citarCodigo(dado)} es un ${juicio.categoria}: esa referencia no se le liga.`,
        '[dcl.init.ref] ¶5',
      );
    const operando = { ...juicio, tipo: this.taller.canonico(juicio.tipo) };
    const impide = alLlegar(
      { operando, lista: null, nodo: valor.id },
      this.taller.canonico(tipo),
      this.taller,
      true,
    );
    if (impide !== null) throw new NoSeSigue(impide.clase, impide.mensaje, impide.regla);
    return { clase: 'copia', nombre: declarado.nombre, dado, juicio, tipo };
  }

  /** `Caja c(3);` ([over.match.class.deduct]). */
  private objeto(clase: string, { inicializador }: DeclaradorCompleto): LineaEstudiada {
    const { forma, valores } = inicializador ?? { forma: 'parentesis', valores: [] };
    const [primero] = valores;
    const elementos = primero?.clase === 'llaves' && forma !== 'parentesis' ? primero.elementos : valores;
    const argumentos = elementos.map((uno) => this.dado(uno));
    const deLlaves = primero?.clase === 'llaves' && forma !== 'parentesis';
    const suyas = guiasDe(clase, this.taller, forma === 'igual' && !deLlaves ? 0 : argumentos.length);
    if (suyas === null) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const { guias, propios, seReparte } = suyas;
    if (seReparte && !this.unoACadaUno(propios, argumentos))
      throw new NoSeSigue(
        'limite',
        `\`${clase}\` lleva dentro un array u otra clase, y esta mesa no reparte entre ellos los valores de la lista.`,
      );
    const recibeLista = guias.some(({ parametros }) => parametros.some(({ tipo }) => esUnaLista(tipo)));
    if (deLlaves && recibeLista)
      throw new NoSeSigue(
        'limite',
        'Con llaves y un `std::initializer_list` de por medio se elige en dos vueltas, y esta mesa solo da una.',
      );
    // Con `=`, un constructor `explicit` no cuenta ([over.match.funcs.general] ¶8).
    const valen = (unos: readonly Molde[]) =>
      forma === 'igual' ? unos.filter(({ explicito }) => !explicito) : unos;
    const moldes = valen(guias);
    const todas = this.deducirTodas(moldes, argumentos, []);
    const { candidatas, eleccion } = todas;
    const elegida = eleccion.clase === 'una' ? candidatas[eleccion.cual] : undefined;
    const suya = elegida?.tipo?.devuelve ?? null;
    return {
      clase: 'deduccion',
      que: 'clase',
      nombre: clase,
      argumentos,
      ...todas,
      construccion: suya === null ? null : this.construir(suya, valen(propios), argumentos, deLlaves),
    };
  }

  /** Lo mismo que una llamada, con los argumentos de la clase ya escritos. */
  private construir(
    suya: Tipo,
    propios: readonly Molde[],
    argumentos: readonly Argumento[],
    conLlaves: boolean,
  ): Construccion {
    const [primero, segundo] = argumentos;
    const dado = primero?.operando?.tipo;
    const suClase = suya.clase === 'nombrado' ? desglosar(suya.nombre)?.plantilla : undefined;
    if (
      primero !== undefined &&
      dado !== undefined &&
      segundo === undefined &&
      mismoTipo(sinCv(dado), sinCv(suya))
    ) {
      const impide = alLlegar(primero, sinCv(suya), this.taller, true);
      return impide === null
        ? { clase: 'sale', suya, con: null }
        : { ...impide, suya, mensaje: `La clase es ${enTexto(suya)}. ${impide.mensaje}` };
    }
    const deClase = propios[0]?.huecos.filter((hueco) => hueco.deClase) ?? [];
    const escritos = this.argumentosDe(suya, deClase.at(-1)?.paquete === true ? deClase.length - 1 : null);
    if (escritos === null)
      return { clase: 'limite', suya, mensaje: `Esta mesa no sabe leer ${enTexto(suya)}.`, regla: null };
    // `Caja(const Caja &)` también admite un `3`, haciendo antes una `Caja` con él. Eso siempre es peor que darle el
    // `3` al constructor con el que se haría.
    const sinCopiar = propios.filter(({ parametros: [uno, otro] }) => {
      const recibe = uno?.tipo.clase === 'referencia' ? uno.tipo.a : uno?.tipo;
      const esLaSuya = recibe?.clase === 'nombrado' && desglosar(recibe.nombre)?.plantilla === suClase;
      return !esLaSuya || otro !== undefined || segundo !== undefined;
    });
    const { candidatas } = this.deducirTodas(sinCopiar, argumentos, escritos);
    const yaEscrita = new Map(
      escritos.flatMap((valor, cual) => {
        const hueco = deClase[cual];
        return hueco === undefined ? [] : [[hueco.nombre, valor] as const];
      }),
    );
    const eleccion = elegirMolde(
      candidatas.map((una) => ({ ...una, molde: conEscritos(una.molde, yaEscrita, this.taller) })),
      argumentos,
      this.taller,
    );
    if (eleccion.clase === 'una') {
      const con = candidatas[eleccion.cual] ?? null;
      const uso = con === null ? null : loQueImpide(con, argumentos, this.taller);
      if (uso !== null) return { ...uso, suya, mensaje: `La clase es ${enTexto(suya)}. ${uso.mensaje}` };
      const pierde = conLlaves && con !== null ? this.loQuePierde(con, argumentos) : null;
      return pierde === null
        ? { clase: 'sale', suya, con }
        : {
            clase: pierde.clase === 'limite' ? 'limite' : 'error',
            suya,
            mensaje: `La clase es ${enTexto(suya)}. ${pierde.mensaje}`,
            regla: pierde.regla,
          };
    }
    if (eleccion.clase === 'limite') return { clase: 'limite', suya, mensaje: eleccion.mensaje, regla: null };
    if (eleccion.clase === 'ambigua')
      return {
        clase: 'error',
        suya,
        mensaje: `La clase es ${enTexto(suya)}, y ${eleccion.entre.length} de sus constructores valen igual de bien.`,
        regla: '[over.match.best.general] ¶3',
      };
    const [sola, otra] = candidatas;
    return {
      clase: 'error',
      suya,
      mensaje:
        `La clase es ${enTexto(suya)}, y no tiene ningún constructor que valga. ${otra === undefined ? (sola?.fallo?.mensaje ?? '') : ''}`.trim(),
      regla: '[dcl.init.general] ¶16.6',
    };
  }

  /** El primer argumento que, entre llaves, perdería algo al convertirse. */
  private loQuePierde({ molde, tipo, llegadas }: Deduccion, argumentos: readonly Argumento[]) {
    const regla = molde.origen === 'agregado' ? '[dcl.init.aggr] ¶4.2' : '[dcl.init.list] ¶3.7';
    for (const [posicion, dado] of argumentos.entries()) {
      const hacia = tipo?.parametros[posicion]?.tipo;
      if (hacia === undefined || llegadas[posicion]?.rango !== 'conversion') continue;
      const directo = sinCv(hacia.clase === 'referencia' ? hacia.a : hacia);
      const suyo = siSeEstrecha(dado, directo, this.taller, [], regla);
      if (suyo !== null) return suyo;
    }
    return null;
  }

  /** ¿Le toca un valor a cada dato, sin tener que repartir nada? Entonces cada uno ya es del tipo que se pide. */
  private unoACadaUno(propios: readonly Molde[], argumentos: readonly Argumento[]): boolean {
    const agregado = propios.find(({ origen }) => origen === 'agregado');
    return (
      agregado?.parametros.every(({ tipo }, posicion) => {
        if (tipo.clase !== 'array' && tipo.clase !== 'nombrado') return true;
        const suyo = argumentos[posicion]?.operando?.tipo;
        return tipo.clase === 'nombrado' && suyo !== undefined && mismoTipo(sinCv(suyo), sinCv(tipo));
      }) ?? false
    );
  }

  /** Lo que hay entre los `<…>` de una clase. Lo que toca a un paquete va junto, detrás de los `fijos`. */
  private argumentosDe(suya: Tipo, fijos: number | null): readonly Valor[] | null {
    const partes = suya.clase === 'nombrado' ? desglosar(suya.nombre) : null;
    const leidos = (partes?.argumentos ?? []).map((texto) => this.taller.leerArgumento(texto));
    const valores = leidos.flatMap((uno) => (uno === null ? [] : [uno]));
    if (valores.length !== leidos.length) return null;
    return fijos === null
      ? valores
      : [...valores.slice(0, fijos), { clase: 'lista', valores: valores.slice(fijos) }];
  }
}

const enTexto = (tipo: Tipo): string => `\`${escribirTipo(tipo)}\``;

const esUnaLista = (tipo: Tipo): boolean =>
  tipo.clase === 'nombrado' && tipo.nombre.startsWith('std::initializer_list<');

/** Con qué se da valor a una variable con `auto` ([dcl.type.auto.deduct] ¶2.2). */
function elValor(
  { inicializador }: DeclaradorCompleto,
  nombre: string,
): { valor: Expresion; deLista: boolean } {
  const [primero, segundo] = inicializador?.valores ?? [];
  const uno = (valor: Expresion | undefined, otro: Expresion | undefined): Expresion => {
    if (valor !== undefined && otro === undefined) return valor;
    throw new NoSeSigue(
      'error',
      valor === undefined
        ? `De \`${nombre}\` no se dice cuánto vale, y sin eso no hay de dónde sacar su tipo.`
        : `Para deducir el tipo de \`${nombre}\` hace falta un valor, y aquí hay varios.`,
      '[dcl.type.auto.deduct] ¶2.2',
    );
  };
  if (inicializador?.forma === 'llaves' && primero?.clase === 'llaves')
    return { valor: uno(primero.elementos[0], primero.elementos[1]), deLista: false };
  const valor = uno(primero, segundo);
  return { valor, deLista: inicializador?.forma === 'igual' && valor.clase === 'llaves' };
}
