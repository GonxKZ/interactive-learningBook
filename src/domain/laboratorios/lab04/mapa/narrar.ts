/** Las frases con las que la mesa `mapa` cuenta dónde cae cada cosa y por qué. */
import { cantidad, enumerar, numero, tamano } from '../comun/textos.ts';
import { FUERA, LITERAL, bytesDe, escribirObjeto, esAutomatico } from './codigo.ts';
import type { Objeto } from './codigo.ts';
import { SEGMENTOS, SIN_BYTES, literalDe, seccionDe } from './colocar.ts';
import type { Compilador, IdDeSegmento, Seccion } from './colocar.ts';
import type { EstadoDeMapa, MarcoVivo, Paso } from './motor.ts';

export const NOMBRE_DE_SECCION: Readonly<Record<Seccion, string>> = {
  text: '.text',
  rodata: '.rodata',
  tdata: '.tdata',
  tbss: '.tbss',
  'data-rel-ro': '.data.rel.ro',
  data: '.data',
  bss: '.bss',
};

export const NOMBRE_DE_SEGMENTO: Readonly<Record<IdDeSegmento, string>> = {
  cabeceras: 'las cabeceras',
  codigo: 'el código',
  constantes: 'las constantes',
  datos: 'los datos',
};

/** Lo que mide, en bytes sueltos si es poco y en KiB o MiB si es mucho. */
export const enBytes = (cuantos: number): string =>
  cuantos < 4096 ? cantidad(cuantos, 'byte', 'bytes') : tamano(cuantos);

/** Por qué cae ahí un objeto que vive tanto como el programa. */
export function porQueAhi(objeto: Objeto, compilador: Compilador): string {
  const { nombre, almacen, donde } = objeto;
  const seccion = seccionDe(objeto, compilador);
  const mide = enBytes(bytesDe(objeto));
  switch (seccion) {
    case null:
      return `\`${nombre}\` no tiene sitio en el ejecutable: lo tendrá en la pila cada vez que se llame a \`${donde}\`.`;
    case 'rodata':
      return `\`${nombre}\` es constante y va a \`.rodata\`, que después nadie puede escribir.`;
    case 'data-rel-ro':
      return `\`${nombre}\` es constante, pero vale una dirección que no se sabe hasta que se carga el programa. Va a \`.data.rel.ro\`: el enlazador dinámico escribe ahí la dirección y después le quita el permiso de escritura.`;
    case 'data':
      return `\`${nombre}\` empieza con un valor que hay que guardar, y va a \`.data\` con ${mide}.${donde === FUERA ? '' : ' Está dentro de una función, pero es `static`: solo hay uno y conserva su valor entre llamadas.'}`;
    case 'bss':
      return `\`${nombre}\` empieza a cero, y va a \`.bss\`. El archivo solo apunta cuánto mide: ${mide}.${donde === FUERA ? '' : ' Está dentro de una función, pero es `static`: solo hay uno y conserva su valor entre llamadas.'}`;
    case 'tdata':
      return `\`${nombre}\` es de cada hilo. En \`.tdata\` está el molde, con su valor inicial; cada hilo tendrá su copia.`;
    case 'tbss':
      return `\`${nombre}\` es de cada hilo y empieza a cero. En \`.tbss\` solo se apunta cuánto mide; cada hilo tendrá su copia.`;
    case 'text':
      return almacen === undefined ? 'Son instrucciones.' : '';
  }
}

const conLiteral = (objeto: Objeto): string =>
  literalDe(objeto) === null
    ? ''
    : ` El texto «${LITERAL}» va aparte, a \`.rodata\`: \`${objeto.nombre}\` solo guarda dónde está.`;

export function describirPaso(paso: Paso): string {
  switch (paso.tipo) {
    case 'colocar':
      return `Buscarle sitio a \`${paso.nombre}\``;
    case 'proyectar':
      return `Proyectar ${NOMBRE_DE_SEGMENTO[paso.segmento]} en la memoria`;
    case 'llamar':
      return `Llamar a \`${paso.funcion}\``;
    case 'volver':
      return 'Volver de la función';
    case 'hilo':
      return `Crear el hilo ${paso.nombre}`;
  }
}

/** Como lo escribe el ensamblador. */
export const enElMarco = (desde: number): string => `${desde}(%rbp)`;

function contarLlamada({ marcos, bloques }: EstadoDeMapa): string {
  const marco = marcos.at(-1);
  if (marco === undefined) return '';
  const quienLlama = marcos.at(-2);
  const { funcion, objetos, reserva } = marco;
  const sitios = objetos.map(({ nombre, desde }) => `\`${nombre}\` en \`${enElMarco(desde)}\``);
  const suyos = bloques.filter((bloque) => bloque.marco === marco.numero);
  return [
    `\`${funcion}\` estrena marco${quienLlama === undefined ? '' : ` debajo del de \`${quienLlama.funcion}\``}: la dirección de retorno, el \`%rbp\` de quien llama y ${cantidad(reserva, 'byte', 'bytes')} para lo suyo.`,
    sitios.length === 0 ? '' : `Quedan ${enumerar(sitios)}.`,
    ...suyos.map(
      ({ puntero, bytes }) =>
        `\`malloc\` da ${cantidad(bytes, 'byte', 'bytes')} del montón a \`${puntero}\`: el puntero está en la pila y el bloque, no.`,
    ),
  ]
    .filter((frase) => frase !== '')
    .join(' ');
}

function contarVuelta({ marcos, bloques }: EstadoDeMapa): string {
  const quedan = marcos.at(-1);
  const sueltos = bloques.filter(({ marco }) => !marcos.some((uno) => uno.numero === marco));
  return [
    'El marco deja de valer. Sus bytes siguen ahí hasta que otra función los pise.',
    quedan === undefined
      ? 'No queda ninguna función en marcha.'
      : `Sigue \`${quedan.funcion}\`, con su \`%rbp\` recuperado.`,
    sueltos.length === 0
      ? ''
      : `En el montón ${sueltos.length === 1 ? 'queda un bloque' : `quedan ${numero(sueltos.length)} bloques`} que nadie ha liberado, y ya no hay puntero que lleve a ${sueltos.length === 1 ? 'él' : 'ellos'}.`,
  ]
    .filter((frase) => frase !== '')
    .join(' ');
}

function contarProyeccion(segmento: IdDeSegmento, { archivo, compilador }: EstadoDeMapa): string {
  const suyo = SEGMENTOS.find(({ id }) => id === segmento);
  const permisos = suyo?.permisos ?? '---';
  const secciones: readonly Seccion[] = suyo?.secciones ?? [];
  const ocupadas = secciones.filter((seccion) =>
    seccion === 'text'
      ? archivo.funciones.length > 0
      : archivo.objetos.some((uno) => seccionDe(uno, compilador) === seccion),
  );
  const sinBytes = ocupadas.filter((seccion) => SIN_BYTES.has(seccion));
  const lleva =
    segmento === 'cabeceras'
      ? 'Lleva la cabecera del ELF y las tablas que usa el enlazador dinámico.'
      : ocupadas.length === 0
        ? 'De este programa no lleva nada, solo lo que añade la biblioteca de C.'
        : `Lleva ${enumerar(ocupadas.map((seccion) => `\`${NOMBRE_DE_SECCION[seccion]}\``))}.`;
  const ceros =
    sinBytes.length === 0
      ? ''
      : ` De ${enumerar(sinBytes.map((seccion) => `\`${NOMBRE_DE_SECCION[seccion]}\``))} no hay nada que leer: son páginas a cero.`;
  const deHilo =
    segmento === 'datos' && archivo.objetos.some((uno) => seccionDe(uno, compilador) === 'tbss')
      ? ' `.tbss` se queda fuera: sus ceros van en la copia de cada hilo.'
      : '';
  return `El cargador proyecta ${NOMBRE_DE_SEGMENTO[segmento]} con permisos \`${permisos}\`. ${lleva}${ceros}${deHilo}`;
}

function contarHilo(nombre: string, { archivo, compilador }: EstadoDeMapa): string {
  const deHilo = archivo.objetos.filter((uno) => {
    const seccion = seccionDe(uno, compilador);
    return seccion === 'tdata' || seccion === 'tbss';
  });
  const copias =
    deHilo.length === 0
      ? 'Todo lo demás lo comparte con los otros hilos.'
      : `Y estrena su copia de ${enumerar(deHilo.map((uno) => `\`${uno.nombre}\``))}, con el valor del molde.`;
  return `El hilo ${nombre} recibe una pila propia, en la zona de las proyecciones. ${copias}`;
}

export function contarPaso(paso: Paso, estado: EstadoDeMapa): string {
  switch (paso.tipo) {
    case 'colocar': {
      const objeto = estado.archivo.objetos.find((uno) => uno.nombre === paso.nombre);
      return objeto === undefined
        ? `Las instrucciones de \`${paso.nombre}\` van a \`.text\`, que se puede leer y ejecutar, y no escribir.`
        : `${porQueAhi(objeto, estado.compilador)}${esAutomatico(objeto) ? '' : conLiteral(objeto)}`;
    }
    case 'proyectar':
      return contarProyeccion(paso.segmento, estado);
    case 'llamar':
      return contarLlamada(estado);
    case 'volver':
      return contarVuelta(estado);
    case 'hilo':
      return contarHilo(paso.nombre, estado);
  }
}

/** Dónde está, en pocas palabras. */
export function sitioDe(objeto: Objeto, compilador: Compilador): string {
  const seccion = seccionDe(objeto, compilador);
  return seccion === null ? 'la pila' : `\`${NOMBRE_DE_SECCION[seccion]}\``;
}

export function contarCambio(antes: Objeto, ahora: Objeto, compilador: Compilador): string {
  const [deAntes, deAhora] = [sitioDe(antes, compilador), sitioDe(ahora, compilador)];
  const mudanza = deAntes === deAhora ? `Sigue en ${deAhora}.` : `Pasa de ${deAntes} a ${deAhora}.`;
  return `Ahora dice \`${escribirObjeto(ahora)};\`. ${mudanza} ${porQueAhi(ahora, compilador)}${esAutomatico(ahora) ? '' : conLiteral(ahora)}`;
}

/** Dónde está un marco respecto al primero. */
export const alturaDe = ({ base }: MarcoVivo): string =>
  base === 0 ? 'Arriba del todo' : `${numero(-base)} bytes por debajo del primero`;
