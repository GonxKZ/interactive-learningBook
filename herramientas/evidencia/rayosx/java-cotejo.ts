/**
 * De qué expresión sale cada instrucción de una sentencia de Java.
 *
 * El compilador solo dice de qué sentencia sale cada instrucción. Pero el lenguaje fija en qué orden se evalúa cada
 * cosa, y la máquina virtual va dejando los resultados en una pila, así que hay una única manera de repartirlas. Aquí
 * se recorre el árbol en ese orden y a cada expresión se le asignan las instrucciones que le tocan. Vale si se acaban
 * a la vez las expresiones y las instrucciones; si no cuadra una sola, no se reparte ninguna.
 */
import { conSusHijos } from './java-arbol.ts';
import type { NodoDeJava } from './java-arbol.ts';
import type { InstruccionDeJava, VariableLocal } from './java-listado.ts';

const ARITMETICA: Readonly<Record<string, string>> = {
  PLUS: 'add',
  MINUS: 'sub',
  MULTIPLY: 'mul',
  DIVIDE: 'div',
  REMAINDER: 'rem',
  LEFT_SHIFT: 'shl',
  RIGHT_SHIFT: 'shr',
  UNSIGNED_RIGHT_SHIFT: 'ushr',
  AND: 'and',
  OR: 'or',
  XOR: 'xor',
};
/** Al comparar se salta si no se cumple, y también al revés: depende de qué hay detrás. */
const COMPARA: Readonly<Record<string, string>> = {
  LESS_THAN: '(?:lt|ge)',
  GREATER_THAN_EQUAL: '(?:lt|ge)',
  GREATER_THAN: '(?:gt|le)',
  LESS_THAN_EQUAL: '(?:gt|le)',
  EQUAL_TO: '(?:eq|ne)',
  NOT_EQUAL_TO: '(?:eq|ne)',
};
const esLiteral = ({ clase }: NodoDeJava): boolean => clase.endsWith('_LITERAL');
const CARGA_LOCAL = /^[ilfda]load(?:_\d)?$/u;
const CARGA_CONSTANTE = /^(?:[ilfda]const_\w+|[bs]ipush|ldc(?:2?_w)?)$/u;
/** Lo que javac puede calcular al compilar: si todo lo de dentro es así, puede dejar solo el resultado. */
const DE_CONSTANTES =
  /^(?:\w+_LITERAL|IDENTIFIER|MEMBER_SELECT|PARENTHESIZED|TYPE_CAST|PRIMITIVE_TYPE|UNARY_\w+|BITWISE_COMPLEMENT|PLUS|MINUS|MULTIPLY|DIVIDE|REMAINDER|\w+_SHIFT|AND|OR|XOR)$/u;
const CAMBIA_EN_UNO = /^(PREFIX|POSTFIX)_(INCREMENT|DECREMENT)$/u;

const NUMEROS: Readonly<Record<string, number>> = { m1: -1 };
/** El número que carga una instrucción, o `null` si no carga ninguno. */
function numeroDe({ nombre, operando, nota }: InstruccionDeJava): number | null {
  const [, cual] = /^[ilfd]const_(m?\d)$/u.exec(nombre) ?? [];
  if (cual !== undefined) return NUMEROS[cual] ?? Number(cual);
  if (nombre === 'bipush' || nombre === 'sipush') return Number(operando);
  const [, deLaTabla] = nombre.startsWith('ldc')
    ? (/^(?:int|long|float|double) (.+?)[lfd]?$/u.exec(nota) ?? [])
    : [];
  return deLaTabla === undefined ? null : Number(deLaTabla);
}

/** Lo que pone javac sin que nadie lo escriba para pasar un valor de un tipo a otro. */
const esCambioDeTipo = ({ nombre, nota }: InstruccionDeJava): boolean =>
  /^(?:[ilfd]2[ilfdbcs]|checkcast)$/u.test(nombre) ||
  (nombre === 'invokestatic' && /java\/lang\/(\w+)\.valueOf:\([IJFDZBCS]\)Ljava\/lang\/\1;$/u.test(nota)) ||
  (nombre === 'invokevirtual' && /java\/lang\/\w+\.(\w+)Value:\(\)[IJFDZBCS]$/u.test(nota));

/** El nombre de lo que usa una instrucción: «java/lang/System.out:Ljava/io/PrintStream;» es «out». */
const loQueUsa = (nota: string): string =>
  /^\w+ (?:#\d+:|[^:]*[./])?([^\s./:]+):/u.exec(nota.replaceAll('"', ''))?.[1] ?? '';

/** Cuántos valores recibe una llamada: los de «(Ljava/lang/String;I[J)V» son tres. */
const cuantosRecibe = (nota: string): number =>
  /\((.*)\)/u.exec(nota)?.[1]?.match(/\[*(?:L[^;]+;|[A-Z])/gu)?.length ?? 0;

/** Una llamada tiene `argumento`, y lo que no lo es dice a qué se llama. */
const conPapel = ({ hijos }: NodoDeJava, papel: string): readonly NodoDeJava[] =>
  hijos.filter((hijo) => hijo.papel === papel);

const sinParentesis = (nodo: NodoDeJava): NodoDeJava => {
  const [dentro] = nodo.clase === 'PARENTHESIZED' ? nodo.hijos : [];
  return dentro === undefined ? nodo : sinParentesis(dentro);
};

type Modo = 'sentencia' | 'condicion' | 'valor';

interface ModoDeGuardar {
  /** Si antes de guardar hay que leer lo que había. */
  readonly lee: boolean;
  readonly calcula: () => boolean;
  readonly copia: 'antes' | 'despues' | null;
}

/**
 * De cada instrucción, por orden, la expresión de la que sale; `null` si no cuadra. Con `sobran`, basta con que el
 * valor sea lo primero que se calcula, y se reparten solo las suyas.
 */
export function cotejar(
  nodo: NodoDeJava,
  instrucciones: readonly InstruccionDeJava[],
  variables: readonly VariableLocal[],
  { modo, sobran = false }: { readonly modo: Modo; readonly sobran?: boolean },
): readonly NodoDeJava[] | null {
  const nodos: NodoDeJava[] = [];
  /** Lo que se va calculando: de lo último sale un cambio de tipo que nadie ha escrito. */
  const calculados: NodoDeJava[] = [];

  const siguiente = (): InstruccionDeJava | undefined => instrucciones[nodos.length];
  const intentar = (...pasos: readonly (() => boolean)[]): boolean => {
    const [cuantas, llevamos] = [nodos.length, calculados.length];
    if (pasos.every((paso) => paso())) return true;
    nodos.length = cuantas;
    calculados.length = llevamos;
    return false;
  };
  const alguna = (...caminos: readonly (() => boolean)[]): boolean =>
    caminos.some((camino) => intentar(camino));

  const tomar = (de: NodoDeJava, vale: (una: InstruccionDeJava) => boolean): boolean => {
    for (;;) {
      const una = siguiente();
      if (una === undefined) return false;
      if (vale(una)) {
        nodos.push(de);
        return true;
      }
      const ultimo = calculados.at(-1);
      if (ultimo === undefined || !esCambioDeTipo(una)) return false;
      nodos.push(ultimo);
    }
  };
  const llamada = (de: NodoDeJava, patron: RegExp): boolean => tomar(de, ({ nombre }) => patron.test(nombre));
  const quizas = (de: NodoDeJava, patron: RegExp): boolean => {
    const una = siguiente();
    if (una !== undefined && patron.test(una.nombre)) nodos.push(de);
    return true;
  };
  const usa = (de: NodoDeJava, patron: RegExp, cual: string): boolean =>
    tomar(de, ({ nombre, nota }) => patron.test(nombre) && loQueUsa(nota) === cual);

  /** Si una instrucción lee o guarda la variable local de ese nombre. */
  const local = (de: NodoDeJava, hace: 'load' | 'store' | 'iinc', cual: string): boolean => {
    const lugarDeDetras = (): number => instrucciones[nodos.length + 1]?.lugar ?? Number.POSITIVE_INFINITY;
    return tomar(de, ({ nombre, operando, lugar }) => {
      const [, corto] = new RegExp(`^[ilfda]${hace}(?:_(\\d))?$`, 'u').exec(nombre) ?? [];
      const suya =
        hace === 'iinc' ? nombre === 'iinc' : new RegExp(`^[ilfda]${hace}(?:_\\d)?$`, 'u').test(nombre);
      if (!suya) return false;
      const hueco = Number(corto ?? /^\d+/u.exec(operando)?.[0]);
      // Una variable empieza a existir detrás de la instrucción que le da su primer valor.
      return variables.some(
        (una) =>
          una.hueco === hueco &&
          una.nombre === cual &&
          lugar < una.hasta &&
          (una.desde <= lugar || (hace === 'store' && una.desde <= lugarDeDetras())),
      );
    });
  };
  /** El objeto en el que se está, o el de la clase de fuera, que las de dentro guardan en «this$0». */
  const esteObjeto = (de: NodoDeJava): boolean => {
    if (!local(de, 'load', 'this')) return false;
    for (
      let una = siguiente();
      una?.nombre === 'getfield' && /^this\$\d+$/u.test(loQueUsa(una.nota));
      una = siguiente()
    ) {
      nodos.push(de);
    }
    return true;
  };
  const cargaConstante = (de: NodoDeJava): boolean => llamada(de, CARGA_CONSTANTE);

  const constante = (de: NodoDeJava, literal: NodoDeJava, signo = 1): boolean =>
    tomar(de, (una) => {
      if (literal.clase === 'NULL_LITERAL') return una.nombre === 'aconst_null';
      if (literal.clase === 'STRING_LITERAL') {
        return una.nombre.startsWith('ldc') && una.nota.trimEnd() === `String ${literal.nombre}`.trimEnd();
      }
      return numeroDe(una) === signo * Number(literal.nombre);
    });

  const evaluado = (de: NodoDeJava, bien: boolean): boolean => {
    if (bien) calculados.push(de);
    return bien;
  };

  const conArgumentos = (de: NodoDeJava, llama: () => boolean): boolean => {
    const suyos = conPapel(de, 'argumento');
    return alguna(
      () => suyos.every(valor) && llama(),
      // «printf("%d", n)»: los que no tienen un sitio fijo van en una lista.
      ...[...suyos.keys(), suyos.length].map(
        (desde) => () => suyos.slice(0, desde).every(valor) && lista(de, suyos.slice(desde)) && llama(),
      ),
    );
  };
  const numero = (de: NodoDeJava, cual: number): boolean => tomar(de, (una) => numeroDe(una) === cual);
  const lista = (de: NodoDeJava, elementos: readonly NodoDeJava[]): boolean =>
    numero(de, elementos.length) &&
    llamada(de, /^a?newarray$/u) &&
    elementos.every(
      (elemento, indice) =>
        llamada(de, /^dup$/u) && numero(de, indice) && valor(elemento) && llamada(de, /^[ilfdabcs]astore$/u),
    );

  /** Lo que va delante del punto: un objeto, que hay que calcular, o el nombre de una clase, que no. */
  const delante = ({ hijos: [quien] }: NodoDeJava): boolean => quien === undefined || valor(quien);

  const invocar = (de: NodoDeJava): boolean => {
    const aQuien = de.hijos.find(
      ({ papel, clase }) => papel === '' && /^(?:MEMBER_SELECT|IDENTIFIER)$/u.test(clase),
    );
    if (aQuien === undefined) return false;
    if (/^(?:super|this)$/u.test(de.nombre)) {
      return esteObjeto(de) && conArgumentos(de, () => usa(de, /^invokespecial$/u, '<init>'));
    }
    const llama = (): boolean =>
      conArgumentos(de, () => usa(de, /^invoke(?:virtual|interface|special|static)$/u, de.nombre));
    const estatica = (): boolean => conArgumentos(de, () => usa(de, /^invokestatic$/u, de.nombre));
    if (aQuien.clase === 'MEMBER_SELECT') return alguna(() => delante(aQuien) && llama(), estatica);
    return alguna(() => esteObjeto(de) && llama(), estatica);
  };

  /** Un texto hecho de trozos: los que son constantes van dentro de la propia orden de juntarlos. */
  const juntar = (de: NodoDeJava): boolean => {
    const trozos: NodoDeJava[] = [];
    let queda: NodoDeJava = de;
    while (queda.clase === 'PLUS') {
      const [izquierda, derecha] = queda.hijos;
      if (izquierda === undefined || derecha === undefined) return false;
      trozos.unshift(derecha);
      queda = izquierda;
    }
    trozos.unshift(queda);
    let cuantos = 0;
    const trozo = (uno: NodoDeJava): boolean => {
      const suyo = sinParentesis(uno);
      if (esLiteral(suyo)) return true;
      if (intentar(() => valor(suyo))) {
        cuantos += 1;
        return true;
      }
      if (suyo.clase === 'PLUS') return suyo.hijos.every(trozo);
      return /^(?:IDENTIFIER|MEMBER_SELECT)$/u.test(suyo.clase);
    };
    /** La orden dice cuántos trozos recibe: si no son los que se han calculado, no es este reparto. */
    const losJunta = ({ nombre, nota }: InstruccionDeJava): boolean =>
      nombre === 'invokedynamic' &&
      loQueUsa(nota).startsWith('makeConcat') &&
      cuantosRecibe(nota) === cuantos;
    // «a + b + "x"» suma primero: hay que ver cuántos del principio son una cuenta y no un texto.
    const cuentas = [queda];
    for (let nivel = 1; nivel < trozos.length; nivel += 1) {
      const buscada = trozos[nivel];
      const suma = conSusHijos(de).find(({ clase, hijos }) => clase === 'PLUS' && hijos[1] === buscada);
      if (suma !== undefined && suma !== de) cuentas.push(suma);
    }
    return alguna(
      ...cuentas.map((cuenta, indice) => () => {
        cuantos = indice === 0 ? 0 : 1;
        return (
          (indice === 0 ? trozo(cuenta) : valor(cuenta)) &&
          trozos.slice(indice + 1).every(trozo) &&
          tomar(de, losJunta)
        );
      }),
    );
  };

  /** Dónde se guarda algo: primero se calcula el sitio, luego lo que va en él, y al final se guarda. */
  const guardar = (de: NodoDeJava, donde: NodoDeJava, { lee, calcula, copia }: ModoDeGuardar): boolean => {
    /** Si el valor se usa después, se deja una copia debajo: la del valor nuevo o, en «i++», la del que había. */
    const calculado = (patron: RegExp): boolean =>
      (copia !== 'antes' || llamada(de, patron)) && calcula() && (copia !== 'despues' || llamada(de, patron));
    /** Si lo que había no se lee, un cambio de tipo que venga ahora es de lo último que se ha calculado. */
    const leido = (): boolean => !lee || evaluado(donde, true);
    const [objeto, indice] = donde.hijos;
    const campo = (sitio: () => boolean): boolean =>
      sitio() &&
      (!lee || (llamada(de, /^dup$/u) && usa(donde, /^getfield$/u, donde.nombre))) &&
      leido() &&
      calculado(/^dup2?_x1$/u) &&
      usa(de, /^putfield$/u, donde.nombre);
    const estatico = (): boolean =>
      (!lee || usa(donde, /^getstatic$/u, donde.nombre)) &&
      leido() &&
      calculado(/^dup2?$/u) &&
      usa(de, /^putstatic$/u, donde.nombre);
    if (donde.clase === 'ARRAY_ACCESS') {
      if (objeto === undefined || indice === undefined) return false;
      return (
        valor(objeto) &&
        valor(indice) &&
        (!lee || (llamada(de, /^dup2$/u) && llamada(donde, /^[ilfdabcs]aload$/u))) &&
        leido() &&
        calculado(/^dup2?_x2$/u) &&
        llamada(de, /^[ilfdabcs]astore$/u)
      );
    }
    if (donde.clase === 'MEMBER_SELECT') return alguna(() => campo(() => delante(donde)), estatico);
    if (donde.clase !== 'IDENTIFIER') return false;
    return alguna(
      () =>
        (!lee || local(donde, 'load', donde.nombre)) &&
        leido() &&
        calculado(/^dup2?$/u) &&
        local(de, 'store', donde.nombre),
      () => campo(() => esteObjeto(donde)),
      estatico,
    );
  };

  const asignar = (de: NodoDeJava, comoValor: boolean): boolean => {
    const [donde, que] = de.hijos;
    if (donde === undefined) return false;
    const [, cuando, hacia] = CAMBIA_EN_UNO.exec(de.clase) ?? [];
    if (cuando !== undefined) {
      const suyo = sinParentesis(donde);
      const enElSitio = (): boolean => local(de, 'iinc', suyo.nombre);
      const leer = (): boolean => !comoValor || local(suyo, 'load', suyo.nombre);
      return alguna(
        () => (cuando === 'POSTFIX' ? leer() && enElSitio() : enElSitio() && leer()),
        () =>
          guardar(de, suyo, {
            lee: true,
            copia: !comoValor ? null : cuando === 'POSTFIX' ? 'antes' : 'despues',
            calcula: () =>
              llamada(de, /^[ilfd]const_1$/u) &&
              llamada(de, hacia === 'INCREMENT' ? /^[ilfd]add$/u : /^[ilfd]sub$/u) &&
              evaluado(de, true),
          }),
      );
    }
    if (que === undefined) return false;
    const copia = comoValor ? 'despues' : null;
    if (de.clase === 'ASSIGNMENT') {
      return guardar(de, donde, { lee: false, copia, calcula: () => valor(que) });
    }
    const operacion = ARITMETICA[de.clase.replace('_ASSIGNMENT', '')];
    if (operacion === undefined) return false;
    return alguna(
      // «i += 2» cabe en una sola instrucción si lo que se suma es un número pequeño.
      () => !comoValor && esLiteral(que) && local(de, 'iinc', donde.nombre),
      () =>
        guardar(de, donde, {
          lee: true,
          copia,
          calcula: () =>
            valor(que) && llamada(de, new RegExp(`^[ilfd]${operacion}$`, 'u')) && evaluado(de, true),
        }),
    );
  };

  const yaCalculada = (de: NodoDeJava): boolean =>
    conSusHijos(de).every(({ clase }) => DE_CONSTANTES.test(clase)) && cargaConstante(de);

  const calcular = (de: NodoDeJava): boolean => {
    const [uno, otro, tercero] = de.hijos;
    if (esLiteral(de)) return constante(de, de);
    if (de.clase.endsWith('ASSIGNMENT') || CAMBIA_EN_UNO.test(de.clase)) return asignar(de, true);
    if (de.clase in COMPARA || /^(?:CONDITIONAL_AND|CONDITIONAL_OR|LOGICAL_COMPLEMENT)$/u.test(de.clase)) {
      return (
        condicion(de) &&
        llamada(de, /^iconst_[01]$/u) &&
        llamada(de, /^goto$/u) &&
        llamada(de, /^iconst_[01]$/u)
      );
    }
    const operacion = ARITMETICA[de.clase];
    if (operacion !== undefined && uno !== undefined && otro !== undefined) {
      const cuenta = new RegExp(`^[ilfd]${operacion}$`, 'u');
      return alguna(
        () => valor(uno) && valor(otro) && llamada(de, cuenta),
        () => de.clase === 'PLUS' && juntar(de),
        () => yaCalculada(de),
      );
    }
    switch (de.clase) {
      case 'IDENTIFIER':
        if (de.nombre === 'super') return esteObjeto(de);
        return alguna(
          () => local(de, 'load', de.nombre),
          () => usa(de, /^getstatic$/u, de.nombre),
          () => esteObjeto(de) && usa(de, /^getfield$/u, de.nombre),
          // Una clase de dentro guarda en «val$x» la variable «x» del método en el que está.
          () => esteObjeto(de) && usa(de, /^getfield$/u, `val$${de.nombre}`),
          // javac pone el valor de una constante allí donde se use, en vez de leerla.
          () => cargaConstante(de),
        );
      case 'MEMBER_SELECT':
        if (de.nombre === 'this') return esteObjeto(de);
        return alguna(
          () => delante(de) && usa(de, /^getfield$/u, de.nombre),
          () => delante(de) && de.nombre === 'length' && llamada(de, /^arraylength$/u),
          () => usa(de, /^getstatic$/u, de.nombre),
          () => cargaConstante(de),
        );
      case 'ARRAY_ACCESS':
        return (
          uno !== undefined &&
          otro !== undefined &&
          valor(uno) &&
          valor(otro) &&
          llamada(de, /^[ilfdabcs]aload$/u)
        );
      case 'UNARY_PLUS':
        return uno !== undefined && valor(uno);
      case 'UNARY_MINUS':
        return (
          uno !== undefined &&
          alguna(
            () => esLiteral(uno) && constante(de, uno, -1),
            () => valor(uno) && llamada(de, /^[ilfd]neg$/u),
            () => yaCalculada(de),
          )
        );
      case 'BITWISE_COMPLEMENT':
        return uno !== undefined && valor(uno) && numero(de, -1) && llamada(de, /^[il]xor$/u);
      case 'CONDITIONAL_EXPRESSION':
        return (
          uno !== undefined &&
          otro !== undefined &&
          tercero !== undefined &&
          condicion(uno) &&
          valor(otro) &&
          llamada(de, /^goto$/u) &&
          valor(tercero)
        );
      case 'TYPE_CAST': {
        const [que] = conPapel(de, 'valor');
        return (
          que !== undefined &&
          alguna(
            () => valor(que),
            () => yaCalculada(de),
          )
        );
      }
      case 'INSTANCE_OF': {
        const [que] = conPapel(de, 'valor');
        return que !== undefined && valor(que) && llamada(de, /^instanceof$/u);
      }
      case 'METHOD_INVOCATION':
        return invocar(de);
      case 'NEW_CLASS': {
        const construye = (): boolean => {
          // Una clase sin nombre recibe además las variables que usa del método en el que está.
          while (de.cabecera !== null && CARGA_LOCAL.test(siguiente()?.nombre ?? '')) nodos.push(de);
          return usa(de, /^invokespecial$/u, '<init>');
        };
        return (
          llamada(de, /^new$/u) &&
          llamada(de, /^dup$/u) &&
          alguna(
            () => conArgumentos(de, construye),
            () => esteObjeto(de) && conArgumentos(de, construye),
          )
        );
      }
      case 'NEW_ARRAY': {
        const dimensiones = conPapel(de, 'dimension');
        if (dimensiones.length === 0) return lista(de, conPapel(de, 'elemento'));
        return (
          dimensiones.every(valor) &&
          llamada(de, dimensiones.length > 1 ? /^multianewarray$/u : /^a?newarray$/u)
        );
      }
      case 'LAMBDA_EXPRESSION': {
        // Lo que usa de fuera se lee antes de crearla, aunque esté escrito dentro.
        while (CARGA_LOCAL.test(siguiente()?.nombre ?? '')) nodos.push(de);
        return llamada(de, /^invokedynamic$/u);
      }
      case 'MEMBER_REFERENCE': {
        const crea = (): boolean => llamada(de, /^invokedynamic$/u);
        return alguna(
          crea,
          () =>
            delante(de) &&
            llamada(de, /^dup$/u) &&
            usa(de, /^invokestatic$/u, 'requireNonNull') &&
            llamada(de, /^pop$/u) &&
            crea(),
          () => delante(de) && crea(),
        );
      }
      default:
        return false;
    }
  };
  function valor(de: NodoDeJava): boolean {
    if (de.clase === 'PARENTHESIZED') return valor(sinParentesis(de));
    return evaluado(
      de,
      intentar(() => calcular(de)),
    );
  }

  function condicion(entera: NodoDeJava): boolean {
    const de = sinParentesis(entera);
    const [uno, otro] = de.hijos;
    if (uno !== undefined && de.clase === 'LOGICAL_COMPLEMENT') return condicion(uno);
    if (uno !== undefined && otro !== undefined) {
      if (/^CONDITIONAL_(?:AND|OR)$/u.test(de.clase)) return condicion(uno) && condicion(otro);
      const compara = COMPARA[de.clase];
      if (compara !== undefined) {
        const conCero = new RegExp(`^if${compara}$`, 'u');
        return (
          valor(uno) &&
          alguna(
            () => otro.clase === 'NULL_LITERAL' && llamada(de, /^if(?:non)?null$/u),
            () => /^(?:INT|CHAR)_LITERAL$/u.test(otro.clase) && otro.nombre === '0' && llamada(de, conCero),
            () => valor(otro) && llamada(de, new RegExp(`^if_[ia]cmp${compara}$`, 'u')),
            () => valor(otro) && llamada(de, /^(?:lcmp|[fd]cmp[lg])$/u) && llamada(de, conCero),
          )
        );
      }
    }
    return valor(de) && llamada(de, /^if(?:eq|ne)$/u);
  }

  /** Una expresión de la que nadie usa el valor. */
  const suelta = (de: NodoDeJava, entera: NodoDeJava): boolean => {
    const suya = sinParentesis(entera);
    const asigna = suya.clase.endsWith('ASSIGNMENT') || CAMBIA_EN_UNO.test(suya.clase);
    return asigna ? asignar(suya, false) : valor(suya) && quizas(de, /^pop2?$/u);
  };

  const sentencia = (de: NodoDeJava): boolean => {
    const [uno] = de.hijos;
    switch (de.clase) {
      case 'EXPRESSION_STATEMENT':
        return uno !== undefined && suelta(de, uno);
      case 'VARIABLE': {
        const [que] = conPapel(de, 'valor');
        if (que === undefined) return false;
        return alguna(
          () => valor(que) && local(de, 'store', de.nombre),
          () => valor(que) && usa(de, /^putstatic$/u, de.nombre),
          () => esteObjeto(de) && valor(que) && usa(de, /^putfield$/u, de.nombre),
        );
      }
      case 'RETURN':
        return (uno === undefined || valor(uno)) && llamada(de, /^[ilfda]?return$/u);
      case 'THROW':
        return uno !== undefined && valor(uno) && llamada(de, /^athrow$/u);
      default:
        // El cuerpo de una lambda que es una expresión: nadie ha escrito el «return».
        return alguna(
          () => valor(de) && llamada(de, /^[ilfda]return$/u),
          () => suelta(de, de) && quizas(de, /^return$/u),
          () => valor(de),
        );
    }
  };

  const bien = { sentencia, condicion, valor }[modo](nodo);
  if (!bien) return null;
  // Un cambio de tipo al final es de lo último que se ha calculado.
  for (let una = siguiente(); !sobran && una !== undefined; una = siguiente()) {
    const ultimo = calculados.at(-1);
    if (ultimo === undefined || !esCambioDeTipo(una)) return null;
    nodos.push(ultimo);
  }
  return nodos;
}
