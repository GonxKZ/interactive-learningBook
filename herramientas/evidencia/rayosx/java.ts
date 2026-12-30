/**
 * El bytecode de un archivo de Java, como lo escribe «javap -c», y de qué código sale cada instrucción.
 *
 * Se compila dos veces. Una, con lo que pide el autor: es lo que se enseña. Otra, con «-g» y «-Xjcov», la opción que
 * usan los medidores de cobertura, que apunta de cada sentencia y de cada condición dónde empieza, dónde acaba y qué
 * instrucciones le tocan. Dentro de una sentencia, `java-cotejo.ts` reparte las instrucciones entre sus expresiones
 * si no hay más que una manera de hacerlo.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { LineaDeCapa, Tramo } from '#dominio/evidencia/evidencia.ts';
import { enElTaller, NoSePuedeRadiografiar } from './compilar.ts';
import type { Taller } from './compilar.ts';
import { conSusHijos, leerArbolDeJava } from './java-arbol.ts';
import type { NodoDeJava } from './java-arbol.ts';
import { cotejar } from './java-cotejo.ts';
import { DECLARA, esMetodo, leerDetalle, leerInstruccion } from './java-listado.ts';
import type { InstruccionDeJava, MetodoDeJava, Rango } from './java-listado.ts';

type LineaDeJava = Pick<LineaDeCapa, 'texto' | 'origenes'>;
interface Trozo {
  readonly desde: number;
  readonly hasta: number;
}

const ARBOL = fileURLToPath(new URL('ArbolDeJava.java', import.meta.url));
const DE_CONDICION = 'flow-controller';
const SALTA = /^(?:goto|if)/u;

/** Los comienzos de cada línea, y cómo pasar de una posición a su línea y su columna. */
function situar(codigo: string): {
  readonly tramo: (trozo: Trozo) => Tramo;
  /** De la línea y la columna que dice javac, a la posición. */
  readonly posicion: (linea: number, columna: number) => number | null;
} {
  const comienzos = [0, ...[...codigo.matchAll(/\n/gu)].map(({ index }) => index + 1)];
  const enElMapa = (posicion: number): readonly [number, number] => {
    const linea = comienzos.findLastIndex((comienzo) => comienzo <= posicion);
    return [linea + 1, posicion - (comienzos[linea] ?? 0) + 1];
  };
  return {
    tramo: ({ desde, hasta }) => {
      const [linea, columna] = enElMapa(desde);
      const [lineaFinal, columnaFinal] = enElMapa(hasta);
      return { linea, columna, lineaFinal, columnaFinal };
    },
    posicion: (linea, columna) => {
      const [comienzo, siguiente] = [comienzos[linea - 1], comienzos[linea] ?? codigo.length + 1];
      return comienzo === undefined || comienzo + columna > siguiente ? null : comienzo + columna - 1;
    },
  };
}

const deCabecera = ({ desde, hasta, cabecera }: NodoDeJava): Trozo => ({ desde, hasta: cabecera ?? hasta });

const sinDestino = ({ nombre, operando, nota }: InstruccionDeJava): string =>
  SALTA.test(nombre) ? nombre : `${nombre} ${operando} ${nota}`;

/**
 * De cada instrucción de lo que se enseña, la que le corresponde de lo que lleva información.
 *
 * Con «-Xjcov», javac deja los saltos que llevan a la instrucción de al lado, que sin ella quita. Así que se juntan las
 * demás, y los saltos que hay entre dos de ellas valen si a los dos lados quedan los mismos.
 */
export function emparejar(
  limpias: readonly InstruccionDeJava[],
  informadas: readonly InstruccionDeJava[],
): readonly (number | null)[] | null {
  /** Las que no son saltos, con los saltos que lleva cada una delante. Al final, los que queden sueltos. */
  const porTrozos = (unas: readonly InstruccionDeJava[]): readonly (readonly number[])[] => {
    const trozos: number[][] = [[]];
    for (const [donde, { nombre }] of unas.entries()) {
      trozos.at(-1)?.push(donde);
      if (nombre !== 'goto') trozos.push([]);
    }
    return trozos;
  };
  const llevaALaDeAlLado = (donde: number): boolean =>
    informadas[donde]?.nombre === 'goto' &&
    Number(informadas[donde].operando) === informadas[donde + 1]?.lugar;
  const [aqui, alli] = [porTrozos(limpias), porTrozos(informadas)];
  if (aqui.length !== alli.length) return null;
  const parejas: (number | null)[] = [];
  for (const [indice, mias] of aqui.entries()) {
    const todas = alli[indice] ?? [];
    const suyas = todas.length === mias.length ? todas : todas.filter((donde) => !llevaALaDeAlLado(donde));
    const [mia, suya] = [limpias[mias.at(-1) ?? -1], informadas[todas.at(-1) ?? -1]];
    const sonSaltos = mia?.nombre === 'goto' || suya?.nombre === 'goto';
    if (!sonSaltos && mia !== undefined && (suya === undefined || sinDestino(mia) !== sinDestino(suya)))
      return null;
    for (const lugar of mias.keys())
      parejas.push(suyas.length === mias.length ? (suyas[lugar] ?? null) : null);
    // Aunque no se sepa de dónde sale un salto, la que va detrás de ellos sí tiene pareja.
    if (suyas.length !== mias.length && mia !== undefined && !sonSaltos)
      parejas[parejas.length - 1] = todas.at(-1) ?? null;
  }
  return parejas;
}

interface Archivo {
  readonly codigo: string;
  readonly nodos: readonly NodoDeJava[];
  readonly posicion: (linea: number, columna: number) => number | null;
}

interface RangoSituado {
  readonly instrucciones: Trozo;
  /** Lo que hay escrito ahí; `null` si no es nada entero, porque entonces el rango está mal. */
  readonly nodo: NodoDeJava | null;
  readonly condicion: boolean;
}

const deCondicion = ({ clases }: Rango): boolean => clases.includes(DE_CONDICION);
const delSalto = ({ clases }: Rango): boolean => clases.some((clase) => clase.startsWith('branch-'));

const SENTENCIA = /^(?:VARIABLE|EXPRESSION_STATEMENT|RETURN|THROW)$/u;
const NOMBRE = /^(?:IDENTIFIER|MEMBER_SELECT|ARRAY_ACCESS)$/u;

/**
 * Los rangos de un método, del que tiene más instrucciones al que menos. Los de un bloque entero no dicen nada, y hay
 * otros que empiezan mal: el de una sentencia con una lambda puede hacerlo varias líneas antes, aunque acabe bien.
 */
function situarRangos(rangos: readonly Rango[], { nodos, posicion }: Archivo): readonly RangoSituado[] {
  const mismoCodigo = (uno: Rango, otro: Rango): boolean => uno.codigo.join() === otro.codigo.join();
  const sentenciaQueAcaba = (acaba: number): NodoDeJava | null => {
    const [suya, otra] = nodos.filter(({ clase, hasta }) => SENTENCIA.test(clase) && hasta === acaba);
    return otra === undefined ? (suya ?? null) : null;
  };
  const buscar = (empieza: number, acaba: number): NodoDeJava | null =>
    nodos.find(({ desde, hasta }) => desde === empieza && hasta === acaba) ??
    // El valor de un campo empieza en su nombre, y su declaración, en «static» o en el tipo.
    sentenciaQueAcaba(acaba) ??
    // De un «try», de un «switch» o de un «assert», lo que no es de ninguna de sus sentencias.
    nodos.findLast(
      ({ clase, desde, hasta, cabecera }) =>
        (clase === 'ASSERT' || cabecera !== null) &&
        desde === empieza &&
        (cabecera ?? desde) <= acaba &&
        acaba <= hasta,
    ) ??
    // Lo que da un «case … -> valor;» no es una sentencia, aunque lleve el punto y coma.
    nodos.find(({ papel, desde, hasta }) => papel === 'cuerpo' && desde === empieza && hasta === acaba - 1) ??
    null;
  /** De «e -> cuenta += e», javac dice que todo sale de «cuenta»: es de la asignación entera. */
  const conLoQueSeAsigna = (nodo: NodoDeJava | null): NodoDeJava | null =>
    nodos.find(({ clase, hijos: [donde] }) => clase.endsWith('ASSIGNMENT') && donde === nodo) ?? nodo;
  const situados = rangos.flatMap((rango): readonly RangoSituado[] => {
    if (rango.clases.includes('block')) return [];
    // La condición y el salto que depende de ella van en dos rangos seguidos con el mismo código.
    if (delSalto(rango) && rangos.some((otro) => otro.hasta === rango.desde - 1 && mismoCodigo(rango, otro)))
      return [];
    const salto = rangos.find(
      (otro) => otro.desde === rango.hasta + 1 && mismoCodigo(rango, otro) && delSalto(otro),
    );
    const [linea, columna, lineaFinal, columnaFinal] = rango.codigo;
    const [empieza, acaba] = [posicion(linea, columna), posicion(lineaFinal, columnaFinal)];
    const nodo = empieza === null || acaba === null ? null : conLoQueSeAsigna(buscar(empieza, acaba));
    // Una condición es siempre de la sentencia en la que está: si su rango está mal, vale el de la sentencia.
    if (nodo === null && (deCondicion(rango) || delSalto(rango))) return [];
    // El salto que cierra un «case … -> { … }» es del «switch».
    if (nodo?.clase === 'BLOCK') return [];
    return [
      {
        instrucciones: { desde: rango.desde, hasta: salto?.hasta ?? rango.hasta },
        nodo,
        condicion: deCondicion(rango),
      },
    ];
  });
  const largo = ({ instrucciones: { desde, hasta } }: RangoSituado): number => hasta - desde;
  // Si dos tienen las mismas instrucciones, después la que esté dentro de la otra.
  const escrito = ({ nodo }: RangoSituado): number => (nodo === null ? Infinity : nodo.hasta - nodo.desde);
  return situados.toSorted(
    (uno, otro) => largo(otro) - largo(uno) || Math.sign(escrito(otro) - escrito(uno)) || 0,
  );
}

/** De qué código sale cada instrucción de un método compilado con información. */
export function origenesDelMetodo(
  { instrucciones, rangos, variables, lineas }: MetodoDeJava,
  archivo: Archivo,
): readonly (Trozo | null)[] {
  const { nodos, posicion } = archivo;
  const origenes: (Trozo | null)[] = instrucciones.map(() => null);
  const repartidas = new Set<number>();
  for (const { instrucciones: suyas, nodo, condicion } of situarRangos(rangos, archivo)) {
    const lugares = instrucciones.flatMap(({ lugar }, indice) =>
      lugar >= suyas.desde && lugar <= suyas.hasta ? [indice] : [],
    );
    // De mayor a menor: lo que ya se ha repartido entre expresiones no se vuelve a mirar.
    const libres = lugares.filter((lugar) => !repartidas.has(lugar));
    // «for (T x : v)» da vueltas con variables que no ha escrito nadie, y javac dice que todo sale de «v».
    const bucle =
      nodo?.papel === 'recorrido'
        ? nodos.find(({ clase, hijos }) => clase === 'ENHANCED_FOR_LOOP' && hijos.includes(nodo))
        : undefined;
    const trozo = nodo === null ? null : deCabecera(bucle ?? nodo);
    for (const lugar of libres) origenes[lugar] = trozo;
    const seReparte = nodo !== null && (nodo.cabecera === null || nodo.clase === 'NEW_CLASS');
    if (!seReparte || libres.length !== lugares.length) continue;
    const suCodigo = lugares.flatMap((lugar) => instrucciones[lugar] ?? []);
    const reparto =
      bucle !== undefined
        ? cotejar(nodo, suCodigo, variables, { modo: 'valor', sobran: true })
        : condicion
          ? (cotejar(nodo, suCodigo, variables, { modo: 'condicion' }) ??
            cotejar(nodo, suCodigo, variables, { modo: 'valor' }))
          : cotejar(nodo, suCodigo, variables, { modo: 'sentencia' });
    // De un nombre no salen más instrucciones que las de leerlo: si no cuadran, el rango está mal.
    if (reparto === null && bucle === undefined && NOMBRE.test(nodo.clase))
      for (const lugar of libres) origenes[lugar] = null;
    for (const [indice, suyo] of (reparto ?? []).entries()) {
      const lugar = lugares[indice];
      if (lugar === undefined) continue;
      origenes[lugar] = deCabecera(suyo);
      repartidas.add(lugar);
    }
  }
  // La otra tabla, la de las líneas, la hace javac por su cuenta: si no dicen lo mismo, no se sabe.
  return origenes.map((origen, indice) => {
    const lugar = instrucciones[indice]?.lugar ?? 0;
    const linea = lineas.findLast(({ desde }) => desde <= lugar)?.linea;
    const comienzo = linea === undefined ? null : posicion(linea, 1);
    const siguiente = linea === undefined ? null : posicion(linea + 1, 1);
    if (origen === null || comienzo === null) return origen;
    return origen.hasta > comienzo && origen.desde < (siguiente ?? Number.POSITIVE_INFINITY) ? origen : null;
  });
}

/** «static int suma(int[], int)» recibe dos. */
const cuantosRecibe = (declara: string): number => {
  const dentro = /\((.*)\)/u.exec(sinGenericos(declara))?.[1] ?? '';
  return dentro === '' ? 0 : dentro.split(',').length;
};

const sinGenericos = (texto: string): string => {
  const menos = texto.replaceAll(/<(?!init>|clinit>)[^<>]*>/gu, '');
  return menos === texto ? texto : sinGenericos(menos);
};

interface ClaseDeJava {
  readonly nombre: string;
  readonly cuerpo: NodoDeJava | null;
  /** Lo que la declara: su cuerpo o, si no tiene nombre, el «new» que la crea. */
  readonly nodo: NodoDeJava | null;
}

/** De qué declaración es cada línea de «javap» que no es una instrucción. */
function declaraciones({ nodos, codigo, posicion }: Archivo): {
  readonly clase: (linea: string, metodos: readonly MetodoDeJava[]) => ClaseDeJava | null;
  readonly campo: (clase: ClaseDeJava, linea: string) => NodoDeJava | null;
  readonly metodo: (clase: ClaseDeJava, metodo: MetodoDeJava) => NodoDeJava | null;
} {
  const unico = (candidatos: readonly NodoDeJava[]): NodoDeJava | null =>
    candidatos.length === 1 ? (candidatos[0] ?? null) : null;
  const tipos = nodos.filter(({ clase }) => /^(?:CLASS|INTERFACE|ENUM|RECORD|ANNOTATION_TYPE)$/u.test(clase));
  /** Se mira dónde acaba el rango: el de una sentencia con una lambda puede empezar antes de donde debe. */
  const acabaEn =
    ({ desde, hasta }: Trozo) =>
    ({ codigo: [, , linea, columna] }: Rango): boolean => {
      const sitio = posicion(linea, columna);
      return sitio !== null && desde < sitio && sitio <= hasta;
    };
  return {
    clase: (linea, metodos) => {
      const [, entero = ''] =
        /^(?:[\w-]+ )*(?:class|interface|enum) ([\w.$]+)/u.exec(sinGenericos(linea)) ?? [];
      if (entero === '') return null;
      // javac numera las clases que se declaran dentro de un método, y las que no tienen nombre.
      const nombre = entero.replace(/^.*\./u, '').replaceAll(/\$\d+/gu, '$');
      const suyos = tipos.filter((uno) => uno.nombre === nombre);
      const rangos = metodos.flatMap((metodo) => metodo.rangos);
      // Dos clases sin nombre se distinguen por dónde está escrito lo que hacen.
      const cuerpo =
        unico(suyos) ??
        (rangos.length === 0 ? null : unico(suyos.filter((uno) => rangos.every(acabaEn(uno)))));
      // La que no tiene nombre se declara al crear su objeto: «new Iterator<T>() { … }». La de una constante de una
      // enumeración, «VERDE(2) { … }», no lleva «new».
      const crea = nodos.find(
        ({ clase, cabecera, hijos }) =>
          clase === 'NEW_CLASS' && cabecera !== null && cuerpo !== null && hijos.includes(cuerpo),
      );
      return { nombre, cuerpo, nodo: crea ?? cuerpo };
    },
    campo: ({ cuerpo }, linea) => {
      const nombre = /([\w$]+)(?: = .*)?;$/u.exec(linea)?.[1] ?? '';
      return unico(
        (cuerpo?.hijos ?? []).filter((hijo) => hijo.clase === 'VARIABLE' && hijo.nombre === nombre),
      );
    },
    metodo: ({ nombre: clase, cuerpo }, { declara, anadido, rangos, lineas: [primera] }) => {
      const nombre = /([\w$.]+)\(/u.exec(sinGenericos(declara))?.[1]?.replace(/^.*\./u, '') ?? '';
      if (nombre.startsWith('lambda$')) {
        const sitios = rangos.map(({ codigo: [linea, columna] }) => posicion(linea, columna));
        const suyas = nodos.filter(
          (uno) =>
            uno.clase === 'LAMBDA_EXPRESSION' &&
            sitios.every((sitio) => sitio !== null && uno.desde <= sitio && sitio < uno.hasta),
        );
        // Una lambda puede ir dentro de otra: la suya es la de más adentro.
        return sitios.length === 0 ? null : (suyas.at(-1) ?? null);
      }
      if (anadido) return null;
      const buscado = nombre.replace(/^.*\$/u, '') === clase.replace(/^.*\$/u, '') ? '<init>' : nombre;
      const candidatos = nodos.filter(
        (uno) =>
          uno.clase === 'METHOD' &&
          uno.nombre.startsWith(`${clase} ${buscado} `) &&
          (cuerpo === null || (cuerpo.desde <= uno.desde && uno.hasta <= cuerpo.hasta)),
      );
      const [empieza, acaba] =
        primera === undefined ? [null, null] : [posicion(primera.linea, 1), posicion(primera.linea + 1, 1)];
      const enSuLinea = candidatos.filter(
        ({ desde, hasta }) => empieza === null || (empieza < hasta && (acaba ?? codigo.length) > desde),
      );
      return (
        unico(enSuLinea) ??
        unico(enSuLinea.filter((uno) => uno.nombre.endsWith(` ${String(cuantosRecibe(declara))}`)))
      );
    },
  };
}

/** Une lo que escribe «javap -c -p» con lo que dice «javap -v -p» de las mismas clases, y en el mismo orden. */
export function unir(
  listado: string,
  detalle: string,
  arbol: readonly NodoDeJava[],
  codigo: string,
): readonly LineaDeJava[] {
  const { tramo, posicion } = situar(codigo);
  const archivo: Archivo = { codigo, nodos: arbol.flatMap(conSusHijos), posicion };
  const declara = declaraciones(archivo);
  const de = (trozo: Trozo | null | undefined): readonly Tramo[] => {
    if (!trozo) return [];
    if (trozo.hasta <= trozo.desde)
      throw new Error(
        `un trozo del código acaba antes de empezar: ${codigo.slice(trozo.hasta, trozo.desde)}`,
      );
    // En «int i = 0, j = n», para javac las dos empiezan en el tipo. La segunda empieza en su nombre, y la coma que
    // las separa no es de ninguna.
    const suyas = archivo.nodos.filter(({ clase, desde }) => clase === 'VARIABLE' && desde === trozo.desde);
    const anterior = suyas.some(({ hasta }) => hasta === trozo.hasta)
      ? suyas.findLast(({ hasta }) => hasta < trozo.hasta)
      : undefined;
    const desde =
      anterior === undefined ? trozo.desde : anterior.hasta + codigo.slice(anterior.hasta).search(/[^\s,]/u);
    return [tramo({ desde, hasta: codigo[trozo.hasta - 1] === ',' ? trozo.hasta - 1 : trozo.hasta })];
  };
  const deNodo = (nodo: NodoDeJava | null | undefined): readonly Tramo[] =>
    de(nodo ? deCabecera(nodo) : null);

  const lineas = listado.trimEnd().split('\n');
  const abreClase = (linea: string): boolean => /^\S.*\{$/u.test(linea);
  /** Las instrucciones de cada método, por orden. */
  const mostradas: InstruccionDeJava[][] = [];
  /** De cada clase, por orden, cuál es su primer método. */
  const primeros: number[] = [];
  for (const linea of lineas) {
    const instruccion = leerInstruccion(linea);
    if (abreClase(linea)) primeros.push(mostradas.length);
    if (DECLARA.test(linea) && esMetodo(linea)) mostradas.push([]);
    else if (instruccion !== null) mostradas.at(-1)?.push(instruccion);
  }
  const metodos = leerDetalle(detalle);
  const origenes = mostradas.map((instrucciones, indice) => {
    const metodo = metodos[indice];
    const parejas = metodo === undefined ? null : emparejar(instrucciones, metodo.instrucciones);
    if (metodo === undefined || parejas === null) {
      throw new NoSePuedeRadiografiar(
        `javac genera otro código al pedirle información de depuración (${metodo?.declara ?? 'falta un método'}), así que no se sabe de dónde sale cada línea`,
      );
    }
    const suyos = origenesDelMetodo(metodo, archivo);
    return parejas.map((pareja) => (pareja === null ? null : (suyos[pareja] ?? null)));
  });

  let clase: ClaseDeJava = { nombre: '', cuerpo: null, nodo: null };
  let [cual, metodo, instruccion] = [-1, -1, -1];
  return lineas.map((texto): LineaDeJava => {
    if (DECLARA.test(texto)) {
      if (!esMetodo(texto)) return { texto, origenes: deNodo(declara.campo(clase, texto)) };
      metodo += 1;
      instruccion = -1;
      const suyo = metodos[metodo];
      return { texto, origenes: deNodo(suyo === undefined ? null : declara.metodo(clase, suyo)) };
    }
    if (abreClase(texto)) {
      cual += 1;
      const suya = declara.clase(texto, metodos.slice(primeros[cual], primeros[cual + 1]));
      clase = suya ?? clase;
      if (suya !== null) return { texto, origenes: deNodo(suya.nodo) };
    }
    if (/^\s+Exception table:$/u.test(texto)) instruccion = Number.POSITIVE_INFINITY;
    const esInstruccion = leerInstruccion(texto) !== null;
    if (esInstruccion) instruccion += 1;
    // Las opciones de un «switch» van debajo de su instrucción.
    const esOpcion = /^\s+(?:-?\d+|default): \d+$|^\s+\}$/u.test(texto);
    return { texto, origenes: esInstruccion || esOpcion ? de(origenes[metodo]?.[instruccion]) : [] };
  });
}

/** Para lo que no se enseña: la máquina virtual tarda más en prepararse que en hacer algo tan corto. */
const DEPRISA = '-J-XX:TieredStopAtLevel=1 -J-XX:+UseSerialGC';

/** Lo que escribe «javap -c -p» de las clases del archivo, con el código del que sale cada línea. */
export function capaDeJava(
  taller: Taller,
  { javac, completa }: { readonly javac: string; readonly completa: string },
  archivo: string,
  codigo: string,
): Promise<readonly LineaDeJava[]> {
  return enElTaller(taller, async (ejecutar, ruta) => {
    await writeFile(ruta('ArbolDeJava.java'), await readFile(ARBOL));
    await ejecutar(
      [
        'mkdir $T/limpio $T/informado',
        `cp ${archivo} $T/limpio`,
        `cp ${archivo} $T/informado`,
        `cd $T/informado && ${javac} ${DEPRISA} -g -Xjcov ${archivo} > $T/aviso.txt 2>&1 || touch $T/no-informa.txt`,
        `cd $T/limpio && ${javac} ${archivo}`,
        'test ! -e $T/no-informa.txt || exit 0',
        // Primero la clase de fuera y luego las que lleva dentro.
        `ls | sed -n 's/[.]class$//p' | LC_ALL=C sort | sed 's/$/.class/' > $T/clases.txt`,
        `xargs -d '\\n' javap ${DEPRISA} -c -p < $T/clases.txt > $T/listado.txt`,
        `cd $T/informado && xargs -d '\\n' javap ${DEPRISA} -v -p < $T/clases.txt > $T/detalle.txt`,
        `java ${DEPRISA.replaceAll('-J', '')} $T/ArbolDeJava.java ${archivo} $T/arbol.txt`,
      ].join('\n'),
      `«${completa}»`,
    );
    const noInforma = await readFile(ruta('no-informa.txt'), 'utf8').catch(() => null);
    if (noInforma !== null) {
      const aviso = (await readFile(ruta('aviso.txt'), 'utf8')).trim().split('\n')[0] ?? '';
      throw new NoSePuedeRadiografiar(
        `javac compila este código, pero falla al pedirle de dónde sale cada instrucción con «-Xjcov»: ${aviso}`,
      );
    }
    const [listado, detalle, arbol] = await Promise.all(
      ['listado.txt', 'detalle.txt', 'arbol.txt'].map((nombre) => readFile(ruta(nombre), 'utf8')),
    );
    return unir(listado ?? '', detalle ?? '', leerArbolDeJava(arbol ?? ''), codigo);
  });
}
