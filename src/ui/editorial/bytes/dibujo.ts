/**
 * El HTML de `<Bytes>`, trozo a trozo. Lo escribe Astro al construir y lo vuelve a escribir el navegador
 * cuando el lector cambia un bit o el valor: así las dos versiones no pueden separarse.
 */
import type { TipoDeBytes } from '#dominio/explicaciones/bytes/formatos.ts';
import { esFlotante, TEXTOS, esTexto } from '#dominio/explicaciones/bytes/formatos.ts';
import {
  bienEscrito,
  enEspanol,
  enMemoria,
  mismaAnchura,
  mitadDe,
  nombreDeBit,
  notaAlGuardar,
  regla,
} from '#dominio/explicaciones/bytes/valores.ts';
import type { Lectura, OrdenDeBytes, Patron } from '#dominio/explicaciones/bytes/valores.ts';

export interface Estado {
  readonly tipo: TipoDeBytes;
  readonly patron: Patron;
  readonly orden: OrdenDeBytes;
  /** Lo que se escribió para llegar a estos bits, o `null` si se ha llegado cambiándolos a mano. */
  readonly escrito: string | null;
  readonly editable: boolean;
  /** Si la tira está doblada: entonces `tipo` y `patron` son los de la mitad que queda a la vista. */
  readonly doblada: boolean;
}

const escapar = (texto: string) => texto.replace(/[&<>"]/gu, (signo) => `&#${String(signo.charCodeAt(0))};`);

/** Un número que no cabe en un renglón se parte entre dos grupos de cifras, y no en medio de uno. */
const conCortes = (html: string): string => html.replace(/\u202F/gu, '\u202F<wbr>');

/** El valor, grande, encima de la tira. */
export const valorGrande = (texto: string): string => conCortes(escapar(texto));

/**
 * Un texto con los exponentes en la letra del código. La de los rótulos solo trae «⁻¹²³», y en 10⁻¹⁷ el 7 saldría de otra
 * letra y a otra altura.
 */
export const conExponentes = (texto: string): string =>
  escapar(texto).replace(/[⁻⁰¹²³⁴-⁹]+/gu, '<span class="by-exponente">$&</span>');

export const hexadecimalDe = ({ bits, anchura }: Patron): string =>
  bits.toString(16).padStart(anchura / 4, '0');

/** Los bytes uno a uno, en el orden en el que se leen: «c0 ae». */
export const bytesSueltos = (patron: Patron): string => hexadecimalDe(patron).replace(/..(?=.)/gu, '$& ');

export const bitDe = ({ bits }: Patron, bit: number): 0 | 1 => ((bits >> BigInt(bit)) & 1n ? 1 : 0);

/** El valor como se escribe en el libro. El texto, tal cual. */
export const valorVisible = (tipo: TipoDeBytes, { valor }: Lectura): string =>
  esTexto(tipo) ? valor : enEspanol(valor);

/** El valor como lo escribiría el lector en la casilla: con las cifras juntas y con `e` para las potencias. */
export const valorEditable = (tipo: TipoDeBytes, { valor }: Lectura): string =>
  esTexto(tipo) ? valor : valor.replace('.', ',').replace('Infinity', 'infinito').replace('-', '−');

/** Cómo se llama el dibujo entero para quien no lo ve. Lo que no es texto se nombra por sus bytes. */
export function titulo({ tipo, patron, escrito }: Estado, lectura: Lectura): string {
  const roto = lectura.terminos.some(({ clase }) => clase === 'roto');
  const deNumero = escrito === null || esTexto(tipo) ? valorVisible(tipo, lectura) : bienEscrito(escrito);
  return `${roto ? bytesSueltos(patron) : deNumero} en ${tipo}, bit a bit`;
}

/** Lo que se dice del valor entero, debajo de la cuenta. */
export const nota = ({ tipo, patron, escrito }: Estado, lectura: Lectura): string =>
  notaAlGuardar(tipo, patron, escrito) ?? lectura.nota;

export function campoDe({ campos, relleno }: Lectura, bit: number): { clase: string; sobra: boolean } {
  const tiene = (mascara: bigint) => ((mascara >> BigInt(bit)) & 1n) === 1n;
  return { clase: campos.find(({ mascara }) => tiene(mascara))?.clase ?? '', sobra: tiene(relleno) };
}

/** La dirección en la que queda el byte que empieza en el bit `bajo`, o vacío si no hay más que uno. */
export function direccion({ tipo, patron, orden }: Estado, bajo: number): string {
  const cuantos = patron.anchura / 8;
  return cuantos > 1 ? `+${enMemoria(tipo, cuantos, orden, cuantos - 1 - bajo / 8)}` : '';
}

/**
 * La tira de papel cuadriculado: una casilla por bit, y debajo de cada cuatro, su cifra hexadecimal. Va en dos
 * mitades para poder doblarla. En un texto, los bytes de cada carácter van juntos y con él delante.
 */
export function tira(estado: Estado, lectura: Lectura): string {
  const { tipo, patron } = estado;
  const { anchura } = patron;
  const cuantos = anchura / 8;
  const cifras = hexadecimalDe(patron);
  const porUnidad = esTexto(tipo) ? 8 * TEXTOS[tipo] : anchura;
  const casilla = (bit: number) => {
    const { clase, sobra } = campoDe(lectura, bit);
    const valor = bitDe(patron, bit);
    return `<button type="button" class="by-bit" disabled data-pieza="bit-${bit}" data-bit="${bit}" data-v="${valor}" data-campo="${clase}"${sobra ? ' data-sobra' : ''} tabindex="${bit === anchura - 1 ? 0 : -1}" aria-label="${nombreDeBit(tipo, patron, bit)}: ${valor}"><span class="by-cero">0</span><span class="by-uno">1</span></button>`;
  };
  const byte = (lugar: number) => {
    const primero = anchura - 1 - 8 * lugar;
    const alto = primero % porUnidad;
    const hex = [0, 1].map((uno) => `<span class="by-hex">${cifras.charAt(2 * lugar + uno)}</span>`).join('');
    return `<div class="by-byte" data-bajo="${primero - 7}">${[0, 1, 2, 3, 4, 5, 6, 7].map((uno) => casilla(primero - uno)).join('')}<span class="by-pie">${hex}<span class="by-extremos" aria-hidden="true"><span>${alto}</span><span>${alto - 7}</span></span></span><span class="by-direccion" aria-hidden="true">${direccion(estado, primero - 7)}</span></div>`;
  };
  const bytes = Array.from({ length: cuantos }, (_, lugar) => lugar);
  if (esTexto(tipo))
    return lectura.terminos
      .map(({ clase, texto, nombre, detalle, mascara }) => {
        const suyos = bytes.filter((lugar) => (mascara >> BigInt(anchura - 1 - 8 * lugar)) & 1n);
        return `<div class="by-caracter" data-campo="${clase}" data-mascara="${mascara.toString(16)}"><span class="by-glifo"><span class="by-dibujo">${escapar(texto)}</span><span class="by-nombre">${nombre}</span><span class="by-detalle">${detalle}</span></span><div class="by-bytes">${suyos.map(byte).join('')}</div></div>`;
      })
      .join('');
  if (cuantos === 1) return `<div class="by-mitad"><div class="by-hoja">${byte(0)}</div></div>`;
  const mitad = (suyos: readonly number[], cual: string) =>
    `<div class="by-mitad" data-mitad="${cual}"><div class="by-hoja">${suyos.map(byte).join('')}</div></div>`;
  return mitad(bytes.slice(0, cuantos / 2), 'arriba') + mitad(bytes.slice(cuantos / 2), 'abajo');
}

/** El valor, dicho como la cuenta que sale de los bits. Vacío en un texto, que no se calcula. */
export function cuenta({ tipo }: Estado, lectura: Lectura): string {
  if (esTexto(tipo)) return '';
  const { terminos, union, exacto } = lectura;
  const partes = terminos.map(
    ({ clase, texto, nombre, detalle, mascara }, lugar) =>
      `<li class="by-termino" data-campo="${clase}" data-mascara="${mascara.toString(16)}">${lugar > 0 && union !== '' ? `<span class="by-union">${union}</span>` : ''}<span class="by-parte"><span class="by-texto">${escapar(texto)}</span><span class="by-nombre">${nombre}</span>${detalle === '' ? '' : `<span class="by-detalle">${detalle}</span>`}</span></li>`,
  );
  const total = enEspanol(exacto ?? lectura.valor);
  // Con un solo término que ya es el valor, el resultado lo repetiría.
  const resultado =
    terminos[0]?.texto === total
      ? ''
      : `<li class="by-total"><span class="by-union">=</span><span class="by-texto">${total}</span></li>`;
  return conCortes(`${partes.join('')}${resultado}`);
}

const NOMBRES_DE_MARCA = {
  siguiente: 'el siguiente',
  guardado: 'lo que se guarda',
  escrito: 'lo que has escrito',
  anterior: 'el anterior',
} as const;

/** El trozo de la recta de los números en el que cae este. Vacío si no tiene vecinos. */
export function vecinos({ tipo, patron, escrito, editable }: Estado): string {
  if (!esFlotante(tipo)) return '';
  const marcas = regla(tipo, patron, escrito);
  if (marcas.length === 0) return '';
  const centro = (fila: number) => ((fila + 0.5) / marcas.length) * 100;
  const [arriba, abajo] = [centro(0), centro(marcas.length - 1)];
  const enLaRecta = (altura: number) => arriba + (1 - altura) * (abajo - arriba);
  const guias = marcas
    .map(({ clase, altura }, fila) => {
      const y = enLaRecta(altura).toFixed(2);
      return `<path data-marca="${clase}" d="M0 ${y}C50 ${y} 50 ${centro(fila)} 100 ${centro(fila)}"/>`;
    })
    .join('');
  const puntos = marcas
    .map(
      ({ clase, altura }) =>
        `<span class="by-punto" data-marca="${clase}" style="top:${enLaRecta(altura).toFixed(2)}%"></span>`,
    )
    .join('');
  const filas = marcas
    .map(({ clase, texto }) => {
      const nombre =
        clase === 'escrito' && !editable ? 'el número que se quería guardar' : NOMBRES_DE_MARCA[clase];
      const dentro = `<span class="by-vecino-valor">${texto}</span> <span class="by-vecino-nombre">${nombre}</span>`;
      return editable && (clase === 'siguiente' || clase === 'anterior')
        ? `<li><button type="button" class="by-vecino" disabled data-ir="${clase}" data-marca="${clase}">${dentro}</button></li>`
        : `<li class="by-vecino" data-marca="${clase}">${dentro}</li>`;
    })
    .join('');
  return `<div class="by-recta" aria-hidden="true" style="--de:${arriba.toFixed(2)}%;--a:${abajo.toFixed(2)}%"><svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">${guias}</svg>${puntos}</div><ol>${filas}</ol>`;
}

/** Si el orden de los bytes cambia algo: con uno solo, o en UTF-8, no. */
export const tieneOrden = ({ tipo, patron }: Pick<Estado, 'tipo' | 'patron'>): boolean =>
  tipo !== 'utf8' && patron.anchura > 8;

/** Los bytes como quedan en la memoria, para quien no ve las direcciones. */
export function memoriaLeida({ tipo, patron, orden }: Estado): string {
  if (!tieneOrden({ tipo, patron })) return '';
  const cifras = hexadecimalDe(patron);
  const cuantos = patron.anchura / 8;
  const bytes = Array.from({ length: cuantos }, () => '');
  for (let byte = 0; byte < cuantos; byte += 1)
    bytes[enMemoria(tipo, cuantos, orden, byte)] = cifras.slice(2 * byte, 2 * byte + 2);
  return `Desde la dirección más baja: ${bytes.join(' ')}.`;
}

/** Una palabra del texto que se puede tocar. */
const palabra = (atributos: string, texto: string) =>
  `<button type="button" class="by-palabra" disabled data-pieza="palabra" ${atributos}>${texto}</button>`;

/** Lo que mide, en qué orden se guarda y en qué se queda si se dobla. */
export function pie(estado: Estado): string {
  const { tipo, patron, orden, doblada } = estado;
  const { anchura } = patron;
  const medida = `${anchura} bits, ${anchura === 8 ? '1 byte' : `${anchura / 8} bytes`}.`;
  const cada =
    tipo === 'utf16' ? 'En cada unidad de 16 bits va primero el byte' : 'En la memoria va primero el byte';
  const guardado = tieneOrden(estado)
    ? ` ${cada} de ${orden === 'little' ? 'menos' : 'más'} peso: ${palabra(`data-orden="${orden === 'little' ? 'big' : 'little'}"`, `${orden}-endian`)}.<span class="ed-oculto"> ${memoriaLeida(estado)}</span>`
    : '';
  const mitad = mitadDe(tipo);
  const pliegue = doblada
    ? ` Doblada por la mitad, es un ${tipo}: ${palabra('data-doblar="no"', 'desdóblala')}.`
    : mitad === null
      ? ''
      : ` <span class="by-pliegue">${palabra('data-doblar="si"', 'Doblada por la mitad')}, queda un ${mitad}.</span>`;
  return `${medida}${guardado}${pliegue}`;
}

/** Los tipos que miden lo mismo, en lengüetas que asoman por el borde de la tira. Se lee con la que está sacada. */
export function lenguetas({ tipo }: Pick<Estado, 'tipo'>): string {
  const otros = mismaAnchura(tipo);
  return (otros.length === 0 ? [tipo] : otros)
    .map(
      (otro) =>
        `<li><button type="button" class="by-lengueta" disabled data-pieza="tipo-${otro}" data-leer="${otro}" aria-pressed="${otro === tipo}">${otro}</button></li>`,
    )
    .join('');
}
