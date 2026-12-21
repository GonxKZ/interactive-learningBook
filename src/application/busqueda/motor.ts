/**
 * El buscador de nombres: lo que contesta mientras el lector escribe.
 *
 * Cada cosa con nombre tiene varios campos: su título, sus otros nombres, los nombres de los términos que
 * explica y sus datos. La consulta se parte en palabras, y cada una busca en el vocabulario del libro las
 * que pueden ser ella: igual, con otra terminación, empezada, con una errata, abreviada, o partida en dos
 * («lockfree» por «lock-free»). Los resultados se ordenan con tres reglas, en este orden:
 *
 *   1. Lo que se llama así gana a lo que lo menciona. Un campo que la consulta cubre entero («TLB» para
 *      «tlb») va antes que uno que además dice otras cosas («La TLB por dentro»).
 *   2. Entre lo que se llama así, primero lo que lleva también las palabras pequeñas que se han escrito
 *      («el muro de memoria» es el capítulo que se titula así antes que el término «muro de memoria»), y
 *      después lo que enseña: el término, el capítulo y el apartado que lo explican, las láminas y lo
 *      demás. Así el capítulo que explica un término va antes que los que solo lo usan.
 *   3. En lo demás gana quien coincide mejor (igual antes que empezado o con errata, el título antes que
 *      los datos) y, a igualdad, quien lleva también las palabras pequeñas y quien tiene el nombre más corto.
 *
 * Las palabras pequeñas («de», «la», «the») no hacen falta para encontrar algo, pero cuentan para ordenar.
 * La última sí hace falta: puede ser el principio de otra («to» camino de «Tomasulo»), y quien acaba de
 * escribir «asignación de » va a escribir lo que sigue. Si todo empata decide el orden alfabético del
 * elemento: el mismo libro da siempre la misma lista.
 */
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento } from '#dominio/conexiones/conexiones.ts';
import type { Coincidencia, Consulta, Fragmento, Hallazgo } from './buscador.ts';
import { distanciaAlPrincipio, distanciaHasta } from './distancia.ts';
import type { Nombrado } from './nombrados.ts';
import { esPalabraVacia, palabrasDe, raizDe } from './texto.ts';

export interface Motor {
  /** De mejor a peor. Contesta en el acto: todo está ya en memoria. */
  readonly buscar: (consulta: Consulta) => readonly Hallazgo[];
}

type TipoDeCampo = Exclude<Coincidencia, 'texto'>;

/** Cuánto vale coincidir en cada campo. */
const PESO: Readonly<Record<TipoDeCampo, number>> = {
  titulo: 1,
  'otro-nombre': 0.95,
  explica: 0.9,
  datos: 0.7,
};

/** Campos que son un nombre: solo ellos permiten decir que algo «se llama así». */
const ES_NOMBRE: Readonly<Record<TipoDeCampo, boolean>> = {
  titulo: true,
  'otro-nombre': true,
  explica: true,
  datos: false,
};

/** Cuánto se parece una palabra del libro a una de la consulta. 1 es la misma. */
const PARECIDO = {
  igual: 1,
  /** «swiss table» y «SwissTable», «lockfree» y «lock-free». */
  junta: 0.95,
  /** «líneas» y «línea», «falso» y «false». */
  raiz: 0.9,
  /** «table» dentro de «SwissTable». */
  parte: 0.8,
  /** «virt» camino de «virtual»: de aquí a 0.9, según lo que falte por escribir. */
  empezada: 0.7,
  /** «vtable» por «virtual table». */
  abreviada: 0.6,
  /** «lamprot» por «lamport». */
  errata: 0.6,
  /** Solo en palabras largas: «compartcion» por «comparticion». */
  dosErratas: 0.45,
  /** Una errata en lo que todavía se está escribiendo: «virtaul» camino de «virtualización». */
  errataEmpezada: 0.5,
} as const;

/** Desde aquí, la palabra cuenta como el mismo nombre: igual, junta o con otra terminación. */
const COMO_IGUAL = PARECIDO.raiz;

/** Entre cosas que se llaman igual, primero lo que enseña y al final lo que se cita. */
const ORDEN_DE_CLASES: Readonly<Record<ClaseDeElemento, number>> = {
  termino: 0,
  capitulo: 1,
  seccion: 2,
  lamina: 3,
  laboratorio: 4,
  instrumento: 5,
  diseccion: 6,
  ecuacion: 7,
  secuencia: 8,
  pieza: 9,
  rayosx: 10,
  ejemplo: 11,
  medicion: 12,
  prediccion: 13,
  ejercicio: 14,
  mito: 15,
  hito: 16,
  hiperarista: 17,
  ruta: 18,
  carpeta: 19,
  recurso: 20,
};

/** Hasta cuántas letras iniciales se reconocen en una abreviatura: «vtable», «rbtree». */
const MAS_INICIALES = 3;
/** Desde este largo, lo que se está escribiendo se busca también, con una errata, como principio de palabra. */
const LARGO_CON_ERRATA = 4;
/** Desde este largo se admiten dos erratas. */
const LARGO_CON_DOS_ERRATAS = 8;
/**
 * Con menos letras, lo que se está escribiendo solo busca nombres que empiezan así (y la palabra exacta,
 * esté donde esté). Una o dos letras empiezan miles de palabras: buscarlas dentro de todo es lento y casi
 * nunca es lo que se quiere.
 */
const LETRAS_PARA_BUSCAR_DENTRO = 3;
/** Cuántas palabras leídas se guardan entre una pulsación y la siguiente. */
const PALABRAS_EN_MEMORIA = 256;

/** Un texto analizado: sus palabras como números del vocabulario. */
interface Campo {
  readonly texto: string;
  readonly palabras: readonly number[];
  /** Trozos de las palabras escritas juntas con mayúsculas por dentro: posición y trozo. */
  readonly partes: readonly (readonly [number, number])[];
  /** Posiciones de las palabras con significado; todas si no hay ninguna («de», «the»). */
  readonly cuentan: readonly number[];
}

/** Un campo puesto al servicio de una cosa con nombre. Los términos prestan sus nombres a quien los explica. */
interface Uso {
  readonly nombrado: number;
  readonly tipo: TipoDeCampo;
  readonly campo: Campo;
}

/** Una palabra de la consulta y las del libro que pueden ser ella. */
interface Buscada {
  /** Si no lo es, puede faltar: «de», «la», «the». */
  readonly requerida: boolean;
  /** Está a medio escribir y tiene tan pocas letras que solo busca nombres que empiezan así. */
  readonly corta: boolean;
  readonly candidatas: ReadonlyMap<number, number>;
  /** La palabra puede ser dos del libro seguidas: «lockfree» → «lock», «free». */
  readonly partidas: readonly (readonly [number, number])[];
  /** La palabra puede ser unas iniciales y la palabra que las sigue: «vtable» → «v», «table». */
  readonly abreviaturas: readonly {
    readonly iniciales: string;
    readonly resto: ReadonlyMap<number, number>;
  }[];
}

/** Dos palabras seguidas de la consulta que en el libro van juntas: «swiss table» → «swisstable». */
interface Junta {
  readonly primera: number;
  readonly candidatas: ReadonlyMap<number, number>;
}

/** Cómo encaja la consulta en un campo. */
interface Encaje {
  /** Parecido de la mejor coincidencia de cada palabra buscada; 0 si no está. */
  readonly parecidos: readonly number[];
  /** Dónde empieza esa coincidencia en el campo; -1 si no está. */
  readonly posiciones: readonly number[];
  /** Dónde acaba. */
  readonly hastas: readonly number[];
  /** Alguna palabra de la consulta, requerida o no, está en el campo. */
  readonly alguna: boolean;
  /** La consulta lo cubre entero: no queda en el campo ninguna palabra con significado sin coincidir. */
  readonly entero: boolean;
  /** Parte de las palabras con significado del campo que cubre la consulta. */
  readonly cobertura: number;
}

interface Puntuacion {
  readonly nombrado: number;
  /** 3, se llama así; 2, se llama así pero está a medio escribir o con erratas; 1, contiene todo lo buscado; 0, parte. */
  readonly nivel: number;
  /** Cuántas de las palabras que pueden faltar («de», «the») están en el campo elegido. */
  readonly vacias: number;
  readonly calidad: number;
  readonly cobertura: number;
  /** 1 si las palabras aparecen en el mismo orden que en la consulta. */
  readonly orden: number;
  readonly uso: Uso;
  readonly encaje: Encaje;
}

const posicionesDe = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: hasta - desde + 1 }, (_, salto) => desde + salto);

const ordenAlfabetico = (una: string, otra: string): number => (una < otra ? -1 : una > otra ? 1 : 0);

/** Las posiciones del campo que cubre la consulta, para resaltarlas. */
function cubiertasDe({ posiciones, hastas }: Encaje): ReadonlySet<number> {
  return new Set(
    posiciones.flatMap((desde, cual) => (desde < 0 ? [] : posicionesDe(desde, hastas[cual] ?? desde))),
  );
}

/** Parte un texto en trozos que coinciden y trozos que no, para resaltarlo. */
function fragmentar(texto: string, cubiertas: ReadonlySet<number>): readonly Fragmento[] {
  const fragmentos: Fragmento[] = [];
  let desde = 0;
  palabrasDe(texto).forEach(({ inicio, fin }, posicion) => {
    if (!cubiertas.has(posicion)) return;
    if (inicio > desde) fragmentos.push({ texto: texto.slice(desde, inicio), coincide: false });
    fragmentos.push({ texto: texto.slice(inicio, fin), coincide: true });
    desde = fin;
  });
  if (desde < texto.length) fragmentos.push({ texto: texto.slice(desde), coincide: false });
  return fragmentos;
}

export function prepararMotor(nombrados: readonly Nombrado[]): Motor {
  const numeros = new Map<string, number>();
  const formas: string[] = [];
  const numeroDe = (forma: string): number => {
    const conocido = numeros.get(forma);
    if (conocido !== undefined) return conocido;
    formas.push(forma);
    numeros.set(forma, formas.length - 1);
    return formas.length - 1;
  };
  const formaDe = (numero: number): string => formas[numero] ?? '';

  const analizar = (texto: string): Campo => {
    const palabras = palabrasDe(texto);
    const conSignificado = palabras.flatMap(({ forma }, posicion) =>
      esPalabraVacia(forma) ? [] : [posicion],
    );
    return {
      texto,
      palabras: palabras.map(({ forma }) => numeroDe(forma)),
      partes: palabras.flatMap(({ partes }, posicion) =>
        partes.map((parte) => [posicion, numeroDe(parte)] as const),
      ),
      cuentan: conSignificado.length > 0 ? conSignificado : posicionesDe(0, palabras.length - 1),
    };
  };

  const usos: Uso[] = [];
  const nombresPropios = nombrados.map((nombrado, indice) => {
    const nombres = [analizar(nombrado.titulo), ...nombrado.alias.map(analizar)];
    nombres.forEach((campo, cual) => {
      usos.push({ nombrado: indice, tipo: cual === 0 ? 'titulo' : 'otro-nombre', campo });
    });
    for (const dato of nombrado.datos) usos.push({ nombrado: indice, tipo: 'datos', campo: analizar(dato) });
    return nombres;
  });
  const indiceDe = new Map(nombrados.map(({ elemento }, indice) => [elemento, indice]));
  nombrados.forEach(({ explica }, indice) => {
    for (const termino of explica) {
      const suyo = indiceDe.get(termino);
      const nombres = suyo === undefined ? [] : (nombresPropios[suyo] ?? []);
      for (const campo of nombres) usos.push({ nombrado: indice, tipo: 'explica', campo });
    }
  });

  /** Los campos de cada cosa con nombre. */
  const usosDe: number[][] = nombrados.map(() => []);
  usos.forEach(({ nombrado }, uso) => usosDe[nombrado]?.push(uso));
  /** En qué usos aparece cada palabra del vocabulario. */
  const apariciones: number[][] = formas.map(() => []);
  usos.forEach(({ campo }, uso) => {
    for (const numero of new Set([...campo.palabras, ...campo.partes.map(([, parte]) => parte)])) {
      apariciones[numero]?.push(uso);
    }
  });
  /** Qué nombres empiezan por cada palabra, contando o no la palabra vacía del principio («La TLB…»). */
  const inicios: number[][] = formas.map(() => []);
  usos.forEach(({ tipo, campo }, uso) => {
    if (!ES_NOMBRE[tipo]) return;
    const primeras = new Set([campo.palabras[0], campo.palabras[campo.cuentan[0] ?? 0]]);
    for (const numero of primeras) if (numero !== undefined) inicios[numero]?.push(uso);
  });
  const raices = new Map<string, number[]>();
  const porLargo: number[][] = [];
  const porInicial = new Map<string, number[]>();
  formas.forEach((forma, numero) => {
    const raiz = raizDe(forma);
    raices.set(raiz, [...(raices.get(raiz) ?? []), numero]);
    (porLargo[forma.length] ??= []).push(numero);
    const inicial = forma.charAt(0);
    porInicial.set(inicial, [...(porInicial.get(inicial) ?? []), numero]);
  });
  const ordenadas = formas.map((_, numero) => numero).sort((a, b) => ordenAlfabetico(formaDe(a), formaDe(b)));

  /** Palabras del vocabulario que empiezan por lo escrito, buscadas por bisección. */
  function empiezanPor(escrito: string): readonly number[] {
    let bajo = 0;
    let alto = ordenadas.length;
    while (bajo < alto) {
      const medio = (bajo + alto) >> 1;
      if (formaDe(ordenadas[medio] ?? 0) < escrito) bajo = medio + 1;
      else alto = medio;
    }
    const encontradas: number[] = [];
    for (let i = bajo; i < ordenadas.length; i += 1) {
      const numero = ordenadas[i] ?? 0;
      if (!formaDe(numero).startsWith(escrito)) break;
      encontradas.push(numero);
    }
    return encontradas;
  }

  /** Lo que puede ser una forma escrita sin contar erratas: igual, otra terminación o empezada. */
  function sinErratas(forma: string, abierta: boolean): Map<number, number> {
    const candidatas = new Map<number, number>();
    const anotar = (numero: number, parecido: number): void => {
      if (parecido > (candidatas.get(numero) ?? 0)) candidatas.set(numero, parecido);
    };
    const igual = numeros.get(forma);
    if (igual !== undefined) anotar(igual, PARECIDO.igual);
    for (const numero of raices.get(raizDe(forma)) ?? []) anotar(numero, PARECIDO.raiz);
    if (abierta) {
      for (const numero of empiezanPor(forma)) {
        anotar(numero, PARECIDO.empezada + (0.2 * forma.length) / formaDe(numero).length);
      }
    }
    return candidatas;
  }

  /**
   * Las erratas solo se buscan si lo escrito no es ninguna palabra del libro, ni otra forma de una, ni el
   * principio de ninguna: quien escribe una palabra que existe la ha escrito bien («pila» no es «fila»), y
   * buscar las erratas de cada palabra es lo que más cuesta.
   */
  function candidatasDe(forma: string, abierta: boolean): Map<number, number> {
    const candidatas = sinErratas(forma, abierta);
    if (candidatas.size > 0 || /\p{N}/u.test(forma) || forma.length < 3) return candidatas;
    const tope = forma.length >= LARGO_CON_DOS_ERRATAS ? 2 : 1;
    const anotar = (numero: number, parecido: number): void => {
      if (parecido > (candidatas.get(numero) ?? 0)) candidatas.set(numero, parecido);
    };
    for (let largo = forma.length - tope; largo <= forma.length + tope; largo += 1) {
      for (const numero of porLargo[largo] ?? []) {
        // Pasado el tope, la distancia solo dice «más de `tope`»: un 2 con tope 1 no son dos erratas.
        const erratas = distanciaHasta(forma, formaDe(numero), tope);
        if (erratas > tope) continue;
        if (erratas === 1) anotar(numero, PARECIDO.errata);
        else if (erratas === 2) anotar(numero, PARECIDO.dosErratas);
      }
    }
    if (abierta && forma.length >= LARGO_CON_ERRATA) {
      for (const numero of porInicial.get(forma.charAt(0)) ?? []) {
        if (formaDe(numero).length > forma.length && distanciaAlPrincipio(forma, formaDe(numero), 1) === 1) {
          anotar(numero, PARECIDO.errataEmpezada);
        }
      }
    }
    return candidatas;
  }

  /** Todo lo que una palabra escrita puede ser en el libro. No depende del resto de la consulta. */
  function leerPalabra(forma: string, abierta: boolean): Omit<Buscada, 'requerida'> {
    const partidas: (readonly [number, number])[] = [];
    for (let corte = 2; corte <= forma.length - 2; corte += 1) {
      const primera = numeros.get(forma.slice(0, corte));
      const segunda = numeros.get(forma.slice(corte));
      if (primera !== undefined && segunda !== undefined) partidas.push([primera, segunda]);
    }
    const abreviaturas = /\p{N}/u.test(forma)
      ? []
      : posicionesDe(1, MAS_INICIALES)
          .filter((iniciales) => forma.length - iniciales >= 3)
          .map((iniciales) => ({
            iniciales: forma.slice(0, iniciales),
            resto: sinErratas(forma.slice(iniciales), abierta),
          }))
          .filter(({ resto }) => resto.size > 0);
    return {
      corta: abierta && forma.length < LETRAS_PARA_BUSCAR_DENTRO,
      candidatas: candidatasDe(forma, abierta),
      partidas,
      abreviaturas,
    };
  }

  /**
   * Las palabras ya leídas, de la más reciente a la más antigua. Al escribir, cada pulsación repite todas
   * las palabras menos la última: así solo se lee de nuevo la que cambia.
   */
  const leidas = new Map<string, Omit<Buscada, 'requerida'>>();
  function leerConMemoria(forma: string, abierta: boolean): Omit<Buscada, 'requerida'> {
    const clave = `${abierta ? '…' : ''}${forma}`;
    const leida = leidas.get(clave) ?? leerPalabra(forma, abierta);
    leidas.delete(clave);
    leidas.set(clave, leida);
    for (const vieja of leidas.keys()) {
      if (leidas.size <= PALABRAS_EN_MEMORIA) break;
      leidas.delete(vieja);
    }
    return leida;
  }

  function interpretar(texto: string): { buscadas: readonly Buscada[]; juntas: readonly Junta[] } {
    const palabras = palabrasDe(texto);
    // La última palabra sigue abierta si no hay nada escrito detrás: quien escribe «memoria vir» no ha terminado.
    const abiertaEn = palabras.at(-1)?.fin === texto.length ? palabras.length - 1 : -1;
    const todasVacias = palabras.every(({ forma }) => esPalabraVacia(forma));
    // La última palabra hace falta aunque sea vacía. Sin ella, «algoritmo de to» o «asignación de »
    // volverían a encontrar lo que la letra anterior ya había quitado, y los resultados bailarían.
    const ultima = palabras.length - 1;
    const buscadas = palabras.map(({ forma }, posicion): Buscada => ({
      requerida: todasVacias || posicion === ultima || !esPalabraVacia(forma),
      ...leerConMemoria(forma, posicion === abiertaEn),
    }));
    // Dos palabras se juntan si las dos tienen significado: «swiss table», no «de c».
    const juntas = palabras.slice(1).flatMap(({ forma }, posicion): Junta[] => {
      const anterior = palabras[posicion]?.forma ?? '';
      if (esPalabraVacia(anterior) || esPalabraVacia(forma)) return [];
      const candidatas = sinErratas(`${anterior}${forma}`, posicion + 1 === abiertaEn);
      return candidatas.size > 0 ? [{ primera: posicion, candidatas }] : [];
    });
    return { buscadas, juntas };
  }

  /** Si las palabras desde `desde` empiezan, una a una, por las letras de `iniciales`: «virtual» y «v». */
  function empiezanComo(palabras: readonly number[], desde: number, iniciales: string): boolean {
    for (let salto = 0; salto < iniciales.length; salto += 1) {
      if (!formaDe(palabras[desde + salto] ?? -1).startsWith(iniciales.charAt(salto))) return false;
    }
    return true;
  }

  function encajar(campo: Campo, buscadas: readonly Buscada[], juntas: readonly Junta[]): Encaje {
    const parecidos = buscadas.map(() => 0);
    const posiciones = buscadas.map(() => -1);
    const hastas = buscadas.map(() => -1);
    // A igual parecido gana lo que cubre más palabras: «vtable» es «virtual table» entero antes que
    // «table» con una errata.
    const mejorar = (cual: number, parecido: number, desde: number, hasta: number): void => {
      const antes = parecidos[cual] ?? 0;
      const ancho = (hastas[cual] ?? -1) - (posiciones[cual] ?? -1);
      if (parecido < antes || (parecido === antes && hasta - desde <= ancho)) return;
      parecidos[cual] = parecido;
      posiciones[cual] = desde;
      hastas[cual] = hasta;
    };
    const { palabras, partes, cuentan } = campo;
    for (const [posicion, palabra] of palabras.entries()) {
      const siguiente = palabras[posicion + 1];
      for (const [cual, { candidatas, partidas, abreviaturas }] of buscadas.entries()) {
        const parecido = candidatas.get(palabra);
        if (parecido !== undefined) mejorar(cual, parecido, posicion, posicion);
        for (const [primera, segunda] of partidas) {
          if (palabra === primera && siguiente === segunda)
            mejorar(cual, PARECIDO.junta, posicion, posicion + 1);
        }
        for (const { iniciales, resto } of abreviaturas) {
          const desde = posicion - iniciales.length;
          if (resto.has(palabra) && desde >= 0 && empiezanComo(palabras, desde, iniciales)) {
            mejorar(cual, PARECIDO.abreviada, desde, posicion);
          }
        }
      }
      for (const { primera, candidatas } of juntas) {
        const parecido = candidatas.get(palabra);
        if (parecido === undefined) continue;
        mejorar(primera, Math.min(parecido, PARECIDO.junta), posicion, posicion);
        mejorar(primera + 1, Math.min(parecido, PARECIDO.junta), posicion, posicion);
      }
    }
    for (const [posicion, parte] of partes) {
      for (const [cual, { candidatas }] of buscadas.entries()) {
        const parecido = candidatas.get(parte);
        if (parecido !== undefined) mejorar(cual, Math.min(parecido, PARECIDO.parte), posicion, posicion);
      }
    }
    const cubierta = (posicion: number): boolean =>
      buscadas.some(
        ({ requerida }, cual) =>
          requerida && (posiciones[cual] ?? -1) <= posicion && posicion <= (hastas[cual] ?? -1),
      );
    const cubiertasQueCuentan = cuentan.filter(cubierta).length;
    return {
      parecidos,
      posiciones,
      hastas,
      alguna: parecidos.some((parecido) => parecido > 0),
      entero: cubiertasQueCuentan === cuentan.length,
      cobertura: cuentan.length === 0 ? 0 : cubiertasQueCuentan / cuentan.length,
    };
  }

  /** Rasgos fijos de cada cosa con nombre que deciden los empates. */
  const claseDeCada = nombrados.map(({ elemento }) => ORDEN_DE_CLASES[claseDe(elemento)]);

  function puntuar(
    nombrado: number,
    encajes: readonly (readonly [Uso, Encaje])[],
    buscadas: readonly Buscada[],
  ): Puntuacion {
    const requeridas = buscadas.flatMap(({ requerida }, cual) => (requerida ? [cual] : []));
    const opcionales = buscadas.flatMap(({ requerida }, cual) => (requerida ? [] : [cual]));
    /** Lo mejor que encuentra cada palabra buscada en cualquiera de los campos. */
    const mejores = requeridas.map((cual) =>
      Math.max(0, ...encajes.map(([uso, encaje]) => PESO[uso.tipo] * (encaje.parecidos[cual] ?? 0))),
    );
    const completo = mejores.every((mejor) => mejor > 0);
    const valorados = encajes.map(([uso, encaje]) => {
      const parecidos = requeridas.map((cual) => encaje.parecidos[cual] ?? 0);
      const estanTodas = parecidos.every((parecido) => parecido > 0);
      const comoIgual = parecidos.every((parecido) => parecido >= COMO_IGUAL);
      const vaciasDelUso = opcionales.filter((cual) => (encaje.parecidos[cual] ?? 0) > 0).length;
      const nivel =
        ES_NOMBRE[uso.tipo] && estanTodas && encaje.entero
          ? comoIgual
            ? 3
            : 2
          : estanTodas || completo
            ? 1
            : 0;
      const valor =
        (PESO[uso.tipo] * parecidos.reduce((suma, parecido) => suma + parecido, 0)) / parecidos.length;
      return { uso, encaje, nivel, valor, estanTodas, vacias: vaciasDelUso };
    });
    const elegido = valorados.reduce((mejor, otro) =>
      otro.nivel > mejor.nivel ||
      (otro.nivel === mejor.nivel &&
        (otro.valor > mejor.valor ||
          (otro.valor === mejor.valor && otro.encaje.cobertura > mejor.encaje.cobertura)))
        ? otro
        : mejor,
    );
    const posiciones = requeridas
      .map((cual) => elegido.encaje.posiciones[cual] ?? -1)
      .filter((donde) => donde >= 0);
    const enOrden = posiciones.every((donde, cual) => cual === 0 || donde >= (posiciones[cual - 1] ?? 0));
    return {
      nombrado,
      nivel: elegido.nivel,
      vacias: elegido.vacias,
      calidad: elegido.estanTodas
        ? elegido.valor
        : mejores.reduce((suma, mejor) => suma + mejor, 0) / mejores.length,
      cobertura: elegido.encaje.cobertura,
      orden: enOrden ? 1 : 0,
      uso: elegido.uso,
      encaje: elegido.encaje,
    };
  }

  function comparar(una: Puntuacion, otra: Puntuacion): number {
    const claseDeUna = claseDeCada[una.nombrado] ?? 0;
    const claseDeOtra = claseDeCada[otra.nombrado] ?? 0;
    return (
      otra.nivel - una.nivel ||
      (una.nivel === 3 ? otra.vacias - una.vacias || claseDeUna - claseDeOtra : 0) ||
      otra.calidad - una.calidad ||
      otra.cobertura - una.cobertura ||
      otra.orden - una.orden ||
      otra.vacias - una.vacias ||
      claseDeUna - claseDeOtra ||
      (nombrados[una.nombrado]?.titulo.length ?? 0) - (nombrados[otra.nombrado]?.titulo.length ?? 0) ||
      ordenAlfabetico(nombrados[una.nombrado]?.elemento ?? '', nombrados[otra.nombrado]?.elemento ?? '')
    );
  }

  /** Los usos donde puede estar cada palabra que se usa para buscar. */
  function usosPorPalabra(
    buscadas: readonly Buscada[],
    juntas: readonly Junta[],
  ): ReadonlyMap<number, Set<number>> {
    const porPalabra = new Map<number, Set<number>>();
    buscadas.forEach(({ requerida, corta }, cual) => {
      if (requerida && !corta) porPalabra.set(cual, new Set());
    });
    const anotar = (cual: number, numero: number): void => {
      const suyos = porPalabra.get(cual);
      if (suyos !== undefined) for (const uso of apariciones[numero] ?? []) suyos.add(uso);
    };
    buscadas.forEach(({ candidatas, partidas, abreviaturas }, cual) => {
      for (const numero of candidatas.keys()) anotar(cual, numero);
      for (const [primera] of partidas) anotar(cual, primera);
      for (const { resto } of abreviaturas) for (const numero of resto.keys()) anotar(cual, numero);
    });
    for (const { primera, candidatas } of juntas) {
      for (const numero of candidatas.keys()) {
        anotar(primera, numero);
        anotar(primera + 1, numero);
      }
    }
    return porPalabra;
  }

  /**
   * Los usos que vale la pena comparar con la consulta. Con palabras de letras bastantes, son todos los
   * campos de las cosas que las tienen todas, porque lo que falta puede estar en cualquiera de ellos
   * («lamport t»: el autor en los datos y el título a medio escribir); si ninguna las tiene todas, los de
   * cualquiera que tenga alguna. Con solo letras sueltas, los nombres que empiezan así y la palabra exacta
   * allí donde esté.
   */
  function candidatosDe(buscadas: readonly Buscada[], juntas: readonly Junta[]): ReadonlySet<number> {
    const porPalabra = [...usosPorPalabra(buscadas, juntas).values()].map(
      (suyos) => new Set([...suyos].map((uso) => usos[uso]?.nombrado ?? -1)),
    );
    if (porPalabra.length > 0) {
      const comunes = porPalabra.reduce(
        (comun, otros) => new Set([...comun].filter((nombrado) => otros.has(nombrado))),
      );
      const elegidos = comunes.size > 0 ? comunes : new Set(porPalabra.flatMap((suyos) => [...suyos]));
      return new Set([...elegidos].flatMap((nombrado) => usosDe[nombrado] ?? []));
    }
    const tocados = new Set<number>();
    for (const { requerida, candidatas } of buscadas) {
      if (!requerida) continue;
      for (const [numero, parecido] of candidatas) {
        const exacta = parecido >= COMO_IGUAL && !esPalabraVacia(formaDe(numero));
        for (const uso of (exacta ? apariciones : inicios)[numero] ?? []) tocados.add(uso);
      }
    }
    return tocados;
  }

  return {
    buscar({ texto, clases, maximo }) {
      const { buscadas, juntas } = interpretar(texto);
      if (buscadas.length === 0 || maximo <= 0) return [];
      const admitidas = new Set(clases);
      const tocados = candidatosDe(buscadas, juntas);

      const porNombrado = new Map<number, (readonly [Uso, Encaje])[]>();
      for (const indice of tocados) {
        const uso = usos[indice];
        const nombrado = uso === undefined ? undefined : nombrados[uso.nombrado];
        if (uso === undefined || nombrado === undefined) continue;
        if (admitidas.size > 0 && !admitidas.has(claseDe(nombrado.elemento))) continue;
        const encaje = encajar(uso.campo, buscadas, juntas);
        if (!encaje.alguna) continue;
        const suyos = porNombrado.get(uso.nombrado);
        if (suyos === undefined) porNombrado.set(uso.nombrado, [[uso, encaje]]);
        else suyos.push([uso, encaje]);
      }
      const puntuaciones = [...porNombrado].map(([nombrado, encajes]) =>
        puntuar(nombrado, encajes, buscadas),
      );
      const hayCompletos = puntuaciones.some(({ nivel }) => nivel > 0);
      return puntuaciones
        .filter(({ nivel }) => nivel > 0 || !hayCompletos)
        .sort(comparar)
        .slice(0, maximo)
        .flatMap(({ nombrado, uso, encaje }) => {
          const encontrado = nombrados[nombrado];
          if (encontrado === undefined) return [];
          return [
            {
              elemento: encontrado.elemento,
              titulo: encontrado.titulo,
              contexto: encontrado.contexto,
              coincidencia: uso.tipo,
              extracto: fragmentar(uso.campo.texto, cubiertasDe(encaje)),
            },
          ];
        });
    },
  };
}
