/**
 * Un paso contado en palabras: qué ha cambiado y de dónde ha salido. Es lo que se lee al pie de la lámina, lo
 * que oye quien no la ve y lo que queda en papel.
 *
 * Solo dice lo que hay en `Cambios`. Si no se sabe de dónde sale un valor, se cuenta el cambio y nada más.
 * Los nombres van entre comillas invertidas, para `Marcado`.
 */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { DatoEnMemoria } from '#dominio/evidencia/evidencia.ts';
import type { Cambios, Escritura, Historia } from './cambios.ts';
import type { Fuente } from './expresiones.ts';
import {
  destinoDe,
  esNulo,
  esPuntero,
  esRaizDeBloque,
  esTexto,
  estaLibre,
  estaVacio,
  hojas,
  nombrar,
  rutaDe,
} from './memoria.ts';
import type { Ficha, Memoria } from './memoria.ts';

/** A partir de aquí no se cuentan una a una: un bucle entero en una línea escribe muchas casillas. */
const CASILLAS_CONTADAS = 3;

export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1) ?? '';
  return partes.length < 2 ? ultima : `${partes.slice(0, -1).join(', ')} y ${ultima}`;
}

const enBytes = (cuantos: number): string => `${numeroEscrito(cuantos)} ${cuantos === 1 ? 'byte' : 'bytes'}`;
const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** «el bloque 2», «`main`»: con artículo si no es un nombre del programa. */
const conArticulo = (nombre: string): string =>
  nombre.replace(/(^| de )bloque/u, '$1el bloque').replace(' de el ', ' del ');
const aAlgo = (nombre: string): string => `a ${conArticulo(nombre)}`.replace(/^a el /u, 'al ');
const deAlgo = (nombre: string): string => `de ${conArticulo(nombre)}`.replace(/^de el /u, 'del ');

/** Lo que vale un dato que no es un puntero. GDB escribe un `char` con su número y su letra: se deja la letra. */
const valorDe = (dato: DatoEnMemoria): string => `\`${dato.valor.replace(/^-?\d+ ('.*')$/u, '$1')}\``;

/** «`cuenta`», «el bloque 2», «la casilla `[0]` del bloque 2». */
function sujeto(memoria: Memoria, id: string): string {
  const nombre = conArticulo(nombrar(memoria, id));
  return nombre.startsWith('`[') ? `la casilla ${nombre}` : nombre;
}

/** Lo que señala un puntero, si se sabe. */
function senalado(memoria: Memoria, dato: DatoEnMemoria): string | null {
  if (dato.apuntaA === null) return null;
  return destinoDe(memoria, dato.apuntaA) === null ? null : nombrar(memoria, dato.apuntaA);
}

/** «lo que ya tenía», «`v[2]`», «lo que ha devuelto la función»: los sitios de los que sale un valor. */
function procedencia(previa: Memoria, fuentes: readonly Fuente[], quien: string): readonly string[] {
  const partes = fuentes.flatMap((fuente) => {
    if (fuente.clase === 'devuelto') return ['lo que ha devuelto la función'];
    if (fuente.clase === 'literal' || fuente.camino) return [];
    return [fuente.id === quien ? 'lo que ya tenía' : conArticulo(nombrar(previa, fuente.id))];
  });
  return [...new Set(partes)];
}

/** «al bloque 1, que ya está libre». */
export const aDonde = (memoria: Memoria, apuntaA: string): string =>
  `${aAlgo(nombrar(memoria, apuntaA))}${estaLibre(memoria, apuntaA) ? ', que ya está libre' : ''}`;

/**
 * En Python y en Java una variable no guarda una dirección que se pueda ver: es un nombre que lleva a un objeto, y el
 * lenguaje no dice ni dónde está ni cuánto ocupa.
 */
const sinSitio = ({ bytes }: { readonly bytes: number | null }): boolean => bytes === null;

function contarPuntero(posterior: Memoria, { id, despues, origen }: Escritura): string {
  const quien = sujeto(posterior, id);
  if (sinSitio(despues) && despues.apuntaA !== null)
    return `${quien} apunta ${aDonde(posterior, despues.apuntaA)}.`;
  // Se acaba de decir qué bloque nace.
  if (origen.clase === 'reserva') return `${quien} guarda su dirección.`;
  if (origen.clase === 'direccion')
    return `${quien} guarda la dirección ${deAlgo(nombrar(posterior, origen.de))}.`;
  const destino = senalado(posterior, despues);
  // Un `uintptr_t` lleva una dirección, pero es un número: no apunta.
  if (destino !== null) {
    return /[*&]/u.test(despues.tipo)
      ? `${quien} apunta ${aDonde(posterior, despues.apuntaA ?? '')}.`
      : `${quien} guarda la dirección ${deAlgo(destino)}.`;
  }
  return esNulo(despues) ? `${quien} queda en nulo: no apunta a nada.` : `${quien} cambia de dirección.`;
}

/** Un carácter de un texto. El que vale cero no es una letra: dice dónde acaba. */
function contarCaracter(posterior: Memoria, { id, despues, bytes }: Escritura): string | null {
  const [byte] = bytes;
  if (byte === undefined || bytes.length > 1) return null;
  const quien = conArticulo(nombrar(posterior, `${id}[${byte}]`));
  const codigo = Number.parseInt(despues.representacion?.slice(byte * 2, byte * 2 + 2) ?? '', 16);
  if (Number.isNaN(codigo)) return null;
  if (codigo === 0) return `${quien} recibe el cero que marca el final del texto.`;
  return codigo > 32 && codigo < 127 ? `${quien} recibe la letra \`${String.fromCodePoint(codigo)}\`.` : null;
}

function contarValor(previa: Memoria, posterior: Memoria, escritura: Escritura): string {
  const { id, antes, despues, origen } = escritura;
  const caracter = esTexto(despues) ? contarCaracter(posterior, escritura) : null;
  if (caracter !== null) return caracter;
  const quien = sujeto(posterior, id);
  const valor = valorDe(despues);
  if (sinSitio(despues)) {
    if (despues.tipo === 'type') return `Queda definida la clase ${valor}.`;
    if (despues.tipo === 'function') return `Queda definida la función ${valor}.`;
    if (antes !== null && antes.apuntaA !== null)
      return `${quien} apuntaba ${aDonde(previa, antes.apuntaA)} y ahora vale ${valor}.`;
  }
  const cambio =
    antes === null ? `${quien} empieza valiendo ${valor}` : `${quien} pasa de ${valorDe(antes)} a ${valor}`;
  if (origen.clase !== 'fuentes') return `${cambio}.`;
  const de = procedencia(previa, origen.fuentes, id);
  const [unica] = de;
  const soloUna = origen.fuentes.filter((fuente) => fuente.clase !== 'dato' || !fuente.camino).length === 1;
  // De un `i++` ya se ha dicho todo.
  if (unica === undefined || (de.length === 1 && unica === 'lo que ya tenía')) return `${cambio}.`;
  if (soloUna && unica.startsWith('lo que ha devuelto')) return `${quien} recibe ${unica}, ${valor}.`;
  if (soloUna) return `${quien} recibe una copia ${deAlgo(unica)}, ${valor}.`;
  return `${cambio}. Sale ${enumerar(de.map(deAlgo))}.`;
}

const sitioDe = (memoria: Memoria, escritura: Escritura | undefined): string | null =>
  memoria.fichas.get(escritura?.id ?? '')?.contenedor.id ?? null;

/** Las escrituras, en tandas de las que van seguidas al mismo sitio. */
function seguidasEn(memoria: Memoria, escrituras: readonly Escritura[]): readonly (readonly Escritura[])[] {
  const tandas: Escritura[][] = [];
  for (const escritura of escrituras) {
    const ultima = tandas.at(-1);
    if (ultima !== undefined && sitioDe(memoria, ultima[0]) === sitioDe(memoria, escritura))
      ultima.push(escritura);
    else tandas.push([escritura]);
  }
  return tandas;
}

/**
 * Dos o tres datos seguidos del mismo sitio, sin repetir de quién son: «En el bloque 1, `id` vale `7` y `v` vale `3`».
 * Si de alguno hay más que decir, se cuentan por separado.
 */
function contarJuntas(posterior: Memoria, escrituras: readonly Escritura[]): string | null {
  const sitio = sitioDe(posterior, escrituras[0]);
  if (escrituras.length < 2 || sitio === null || sitio === posterior.activo?.id) return null;
  const partes = escrituras.map(({ id, antes, despues, origen }) => {
    const nombre = `\`${rutaDe(posterior, id)}\``;
    if (esTexto(despues) || origen.clase === 'reserva' || origen.clase === 'direccion') return null;
    if (esPuntero(despues)) {
      if (esNulo(despues)) return `${nombre} queda en nulo`;
      const destino = senalado(posterior, despues);
      return destino === null ? null : `${nombre} apunta ${aDonde(posterior, despues.apuntaA ?? '')}`;
    }
    const deDatos = origen.clase === 'fuentes' && origen.fuentes.some(({ clase }) => clase !== 'literal');
    if (deDatos) return null;
    return antes === null
      ? `${nombre} vale ${valorDe(despues)}`
      : `${nombre} pasa de ${valorDe(antes)} a ${valorDe(despues)}`;
  });
  const dichas = partes.filter((parte) => parte !== null);
  if (dichas.length < partes.length) return null;
  return `En ${conArticulo(nombrar(posterior, sitio))}, ${enumerar(dichas)}.`;
}

function contarEscrituras(
  historia: Historia,
  indice: number,
  todas: readonly Escritura[],
): readonly string[] {
  const [previa, posterior] = [historia.memoria(indice), historia.memoria(indice + 1)];
  // De un objeto que nace vacío ya se ha dicho que aparece.
  const escrituras = todas.filter(({ despues }) => !estaVacio(despues));
  if (escrituras.length <= CASILLAS_CONTADAS) {
    const uno = (escritura: Escritura): string =>
      esPuntero(escritura.despues) && !esTexto(escritura.despues)
        ? contarPuntero(posterior, escritura)
        : contarValor(previa, posterior, escritura);
    return seguidasEn(posterior, escrituras).flatMap((seguidas) => {
      const juntas = contarJuntas(posterior, seguidas);
      return juntas === null ? seguidas.map(uno) : [juntas];
    });
  }
  const porSitio = new Map<string, number>();
  for (const { id } of escrituras) {
    const ficha = posterior.fichas.get(id);
    const sitio = nombrar(posterior, ficha?.padre?.id ?? ficha?.contenedor.id ?? id);
    porSitio.set(sitio, (porSitio.get(sitio) ?? 0) + 1);
  }
  const [unico, ...mas] = [...porSitio.keys()];
  if (unico !== undefined && mas.length === 0)
    return [`Cambian de una vez ${escrituras.length} casillas ${deAlgo(unico)}.`];
  const partes = [...porSitio].map(([sitio, cuantas]) => `${cuantas} ${deAlgo(sitio)}`);
  return [`Cambian de una vez ${escrituras.length} casillas: ${enumerar(partes)}.`];
}

/** Lo que deja de estar en Python o en Java: un elemento que sale de su lista, un nombre que se borra con `del`. */
function contarIdos(previa: Memoria, posterior: Memoria): readonly string[] {
  const idos = new Map<string, string[]>();
  for (const { dato, contenedor } of previa.fichas.values()) {
    const sigue = posterior.contenedores.get(contenedor.id);
    const suyo = sinSitio(dato) && dato.partes.length === 0 && !estaVacio(dato);
    if (!suyo || sigue === undefined || posterior.fichas.has(dato.id)) continue;
    if (sigue.clase === 'bloque' && sigue.bloque.estado === 'liberado') continue;
    idos.set(contenedor.id, [...(idos.get(contenedor.id) ?? []), dato.id]);
  }
  return [...idos].flatMap(([sitio, suyos]) => {
    const contenedor = posterior.contenedores.get(sitio);
    const raiz = contenedor?.clase === 'bloque' ? contenedor.bloque.contenido[0] : undefined;
    const donde = conArticulo(nombrar(posterior, sitio));
    if (raiz !== undefined && estaVacio(raiz)) return [`${donde} queda vacío.`];
    if (suyos.length > CASILLAS_CONTADAS)
      return [`Desaparecen ${numeroEscrito(suyos.length)} datos ${deAlgo(nombrar(posterior, sitio))}.`];
    return suyos.map((id) => `${sujeto(previa, id)} desaparece.`);
  });
}

/** «`n` vale 3», «`v` apunta a `numeros` de `main`»: un argumento con el que entra una llamada. */
function contarArgumento(posterior: Memoria, dato: DatoEnMemoria): string {
  const nombre = nombrar(posterior, dato.id);
  const destino = senalado(posterior, dato);
  if (destino !== null) return `${nombre} apunta ${aAlgo(destino)}`;
  if (dato.partes.length > 0) return `${nombre} es un \`${dato.tipo}\``;
  if (!esPuntero(dato)) return `${nombre} vale ${valorDe(dato)}`;
  return esNulo(dato) ? `${nombre} está en nulo` : `${nombre} es un puntero`;
}

function loDevuelto(memoria: Memoria, id: string): string {
  const contenedor = memoria.fichas.get(id)?.contenedor ?? memoria.contenedores.get(id);
  const nombre = nombrar(memoria, id);
  return contenedor?.clase === 'bloque' && sinSitio(contenedor.bloque)
    ? conArticulo(nombre)
    : `la dirección ${deAlgo(nombre)}`;
}

function contarVueltas(historia: Historia, indice: number, cambios: Cambios): readonly string[] {
  const [previa, posterior] = [historia.memoria(indice), historia.memoria(indice + 1)];
  return cambios.marcosIdos.map((id) => {
    const nombre = nombrar(previa, id);
    const { devuelto } = posterior.instante;
    if (devuelto?.marco !== id) return `${nombre} termina y su hoja desaparece.`;
    const destino = devuelto.apuntaA === null ? null : destinoDe(posterior, devuelto.apuntaA);
    const que =
      destino !== null
        ? loDevuelto(posterior, destino.id)
        : devuelto.valor.startsWith('‹')
          ? 'una dirección'
          : `\`${devuelto.valor}\``;
    return `${nombre} termina y devuelve ${que}.`;
  });
}

function contarLlamadas(posterior: Memoria, { marcosNuevos }: Cambios): readonly string[] {
  return marcosNuevos.map((id) => {
    const contenedor = posterior.contenedores.get(id);
    const datos = contenedor?.clase === 'marco' ? contenedor.marco.datos : [];
    const argumentos = datos.filter(({ estado }) => estado !== 'sin-inicializar');
    const nombre = nombrar(posterior, id);
    if (argumentos.length === 0) return `Empieza ${nombre}.`;
    return `Empieza ${nombre}: ${enumerar(argumentos.map((dato) => contarArgumento(posterior, dato)))}.`;
  });
}

/** «la línea 14» o, si el programa tiene varios archivos, «la línea 14 de `circulo.c`». */
export function lineaDicha(historia: Historia, archivo: string, numero: number): string {
  return historia.archivos.length > 1 ? `la línea ${numero} de \`${archivo}\`` : `la línea ${numero}`;
}

function contarEnLibre(posterior: Memoria, { enLibres, escrituras }: Cambios): readonly string[] {
  return enLibres.map(({ bloque, valor }) => {
    const donde = `en ${conArticulo(nombrar(posterior, bloque))}, que ya está libre`;
    const nadaMas = escrituras.length === 0 ? ' Ninguna variable cambia.' : '';
    return `Escribe ${valor === null ? '' : `\`${valor}\` `}${donde}.${nadaMas}`;
  });
}

/** Lo que hace la línea que se ejecuta entre el instante `indice` y el siguiente. */
export function contarPaso(historia: Historia, indice: number): string {
  const cambios = historia.cambios(indice);
  const posterior = historia.memoria(indice + 1);
  const deLlamadas = new Set(cambios.marcosNuevos);
  const propias = cambios.escrituras.filter(
    ({ id }) => !deLlamadas.has(posterior.fichas.get(id)?.contenedor.id ?? ''),
  );
  const texto = cambios.impresion?.texto ?? '';
  const visible = texto.replace(/\n$/u, '').replaceAll('\n', '↵');
  const espera = cambios.enEspera?.trimEnd() ?? '';
  const frases = [
    ...contarVueltas(historia, indice, cambios),
    ...cambios.bloquesNuevos.map((id) => {
      const contenedor = posterior.contenedores.get(id);
      const nombre = conArticulo(nombrar(posterior, id));
      if (contenedor?.clase !== 'bloque') return `Aparece ${nombre}.`;
      const { bytes, contenido } = contenedor.bloque;
      if (bytes !== null) return `Se reserva ${nombre}, de ${enBytes(bytes)}.`;
      // En Python y en Java no hay ningún `malloc` a la vista, ni se sabe lo que ocupa: se dice qué es.
      const tipo = contenido[0]?.tipo ?? '';
      return tipo === '' ? `Aparece ${nombre}.` : `Aparece ${nombre}, de tipo \`${tipo}\`.`;
    }),
    ...contarEscrituras(historia, indice, propias),
    ...contarIdos(historia.memoria(indice), posterior),
    ...contarEnLibre(posterior, cambios),
    ...cambios.bloquesLiberados.map((id) => {
      const contenedor = posterior.contenedores.get(id);
      const destruido = contenedor?.clase === 'bloque' && sinSitio(contenedor.bloque);
      return `Se ${destruido ? 'destruye' : 'libera'} ${conArticulo(nombrar(posterior, id))}.`;
    }),
    // Lo que escribe la línea antes de llamar va antes: el `i++` de `for (…; i++) insertar(…)`.
    ...contarLlamadas(posterior, cambios),
    ...(texto === '' ? [] : [visible === '' ? 'Escribe un salto de línea.' : `Escribe \`${visible}\`.`]),
    ...(espera === '' ? [] : [`\`${espera}\` queda preparado: se verá con el próximo salto de línea.`]),
  ];
  if (frases.length > 0) return frases.map(mayuscula).join(' ');
  const { archivo, linea } = posterior.instante.hilos[0];
  if (indice + 1 >= historia.instantes.length - 1) return 'No cambia nada en la memoria, y aquí acaba.';
  return linea === null
    ? 'No cambia nada en la memoria.'
    : `No cambia nada en la memoria. Sigue por ${lineaDicha(historia, archivo, linea)}.`;
}

/** Lo que se dice al tocar una casilla. */
export interface Explicacion {
  /** Qué tiene y qué es, con el marcado mínimo de los datos. */
  readonly que: string;
  /** El paso que lo dejó así, desde 0, y su línea; `null` si es de antes de lo que se ve. */
  readonly escrito: { readonly paso: number; readonly linea: string } | null;
}

/** Lo que guarda un dato, dicho entero: en una casilla estrecha no siempre cabe. */
function contarContenido(memoria: Memoria, ficha: Ficha): string {
  const { dato } = ficha;
  // La casilla está señalada en el dibujo: no hace falta decir de quién es.
  const quien = esRaizDeBloque(ficha)
    ? conArticulo(nombrar(memoria, dato.id))
    : `\`${rutaDe(memoria, dato.id)}\``;
  if (dato.estado === 'sin-inicializar') return `${quien} todavía no tiene valor`;
  if (dato.apuntaA !== null && senalado(memoria, dato) !== null)
    return `${quien} apunta ${aDonde(memoria, dato.apuntaA)}`;
  if (esPuntero(dato) && esNulo(dato)) return `${quien} está en nulo: no apunta a nada`;
  const letra = /^‹(?<letra>.+)›$/u.exec(dato.valor)?.groups?.['letra'];
  if (letra !== undefined) return `${quien} guarda la dirección ${letra}, que aquí no es de nadie`;
  if (estaVacio(dato)) return `${quien} no guarda nada que se vea`;
  if (dato.valor === '' && dato.partes.length > 0) {
    const partes = dato.partes.map(({ nombre }) => `\`${nombre}\``);
    const muchas = partes.length > CASILLAS_CONTADAS;
    return `${quien} guarda ${muchas ? `${numeroEscrito(partes.length)} datos` : enumerar(partes)}`;
  }
  if (dato.valor === '') return `${quien} guarda una dirección que aquí no es de nadie`;
  return `${quien} vale ${valorDe(dato)}`;
}

/** Qué hay en una casilla en un instante y qué línea lo dejó ahí. */
export function explicarDato(historia: Historia, indice: number, id: string): Explicacion | null {
  const memoria = historia.memoria(indice);
  const ficha = memoria.fichas.get(id);
  if (ficha === undefined) return null;
  const { dato } = ficha;
  const tipo = dato.tipo === '' ? '' : ` Es un \`${dato.tipo}\``;
  // Un puntero ocupa la fila entera, y todos miden lo mismo.
  const bytes =
    dato.bytes === null || dato.bytes === 0 || esPuntero(dato) ? '' : ` de ${enBytes(dato.bytes)}`;
  const que = `${mayuscula(contarContenido(memoria, ficha))}.${tipo === '' ? '' : `${tipo}${bytes}.`}`;
  if (dato.estado === 'sin-inicializar') return { que, escrito: null };
  const suyos = new Set([id, ...hojas(dato).map((hoja) => hoja.id)]);
  for (let paso = indice - 1; paso >= 0; paso--) {
    const { escrituras, linea } = historia.cambios(paso);
    if (!escrituras.some((una) => suyos.has(una.id))) continue;
    return {
      que,
      escrito: linea === null ? null : { paso, linea: lineaDicha(historia, linea.archivo, linea.numero) },
    };
  }
  return { que, escrito: null };
}

/** Lo que se dice de quién escribió una casilla, partido por donde va el enlace a su paso. */
export const quienEscribio = ({
  paso,
  linea,
}: NonNullable<Explicacion['escrito']>): readonly [string, string] => [
  'Lo escribió ',
  `${linea}, en el paso ${paso + 1}`,
];

/** La explicación entera, sin enlaces. */
export function dichaEntera({ que, escrito }: Explicacion): string {
  return escrito === null ? que : `${que} ${quienEscribio(escrito).join('')}.`;
}
