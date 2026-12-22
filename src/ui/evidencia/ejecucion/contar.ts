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
import { destinoDe, esNulo, esPuntero, esTexto, nombrar } from './memoria.ts';
import type { Memoria } from './memoria.ts';

/** A partir de aquí no se cuentan una a una: un bucle entero en una línea escribe muchas casillas. */
const CASILLAS_CONTADAS = 3;

export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1) ?? '';
  return partes.length < 2 ? ultima : `${partes.slice(0, -1).join(', ')} y ${ultima}`;
}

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

function contarPuntero(posterior: Memoria, { id, despues, origen }: Escritura): string {
  const quien = sujeto(posterior, id);
  // Se acaba de decir qué bloque nace.
  if (origen.clase === 'reserva') return `${quien} guarda su dirección.`;
  if (origen.clase === 'direccion')
    return `${quien} guarda la dirección ${deAlgo(nombrar(posterior, origen.de))}.`;
  const destino = senalado(posterior, despues);
  // Un `uintptr_t` lleva una dirección, pero es un número: no apunta.
  if (destino !== null) {
    return /[*&]/u.test(despues.tipo)
      ? `${quien} apunta ${aAlgo(destino)}.`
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

function contarEscrituras(
  historia: Historia,
  indice: number,
  escrituras: readonly Escritura[],
): readonly string[] {
  const [previa, posterior] = [historia.memoria(indice), historia.memoria(indice + 1)];
  if (escrituras.length <= CASILLAS_CONTADAS) {
    return escrituras.map((escritura) =>
      esPuntero(escritura.despues) && !esTexto(escritura.despues)
        ? contarPuntero(posterior, escritura)
        : contarValor(previa, posterior, escritura),
    );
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

/** «`n` vale 3», «`v` apunta a `numeros` de `main`»: un argumento con el que entra una llamada. */
function contarArgumento(posterior: Memoria, dato: DatoEnMemoria): string {
  const nombre = nombrar(posterior, dato.id);
  const destino = senalado(posterior, dato);
  if (destino !== null) return `${nombre} apunta ${aAlgo(destino)}`;
  if (dato.partes.length > 0) return `${nombre} es un \`${dato.tipo}\``;
  if (!esPuntero(dato)) return `${nombre} vale ${valorDe(dato)}`;
  return esNulo(dato) ? `${nombre} está en nulo` : `${nombre} es un puntero`;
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
        ? `la dirección ${deAlgo(nombrar(posterior, destino.id))}`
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
  const frases = [
    ...contarVueltas(historia, indice, cambios),
    ...cambios.bloquesNuevos.map((id) => {
      const contenedor = posterior.contenedores.get(id);
      const bytes = contenedor?.clase === 'bloque' ? contenedor.bloque.bytes : 0;
      return `Se reserva ${conArticulo(nombrar(posterior, id))}, de ${numeroEscrito(bytes)} ${bytes === 1 ? 'byte' : 'bytes'}.`;
    }),
    ...contarEscrituras(historia, indice, propias),
    ...cambios.bloquesLiberados.map((id) => `Se libera ${conArticulo(nombrar(posterior, id))}.`),
    // Lo que escribe la línea antes de llamar va antes: el `i++` de `for (…; i++) insertar(…)`.
    ...contarLlamadas(posterior, cambios),
    ...(texto === '' ? [] : [visible === '' ? 'Escribe un salto de línea.' : `Escribe \`${visible}\`.`]),
  ];
  if (frases.length > 0) return frases.map(mayuscula).join(' ');
  const siguiente = posterior.instante.hilos[0].linea;
  return siguiente === null
    ? 'No cambia nada en la memoria.'
    : `No cambia nada en la memoria. Sigue por la línea ${siguiente}.`;
}
