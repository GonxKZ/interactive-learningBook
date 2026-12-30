/**
 * El HTML de la mesa. Lo escribe igual el servidor, para la página impresa, y el navegador, al moverla: por eso
 * el primer fotograma y la página son el mismo dibujo.
 *
 * Aquí no hay ni un color ni un trazo: cada cosa lleva su sitio en variables (`--x` en bytes, `--y` en cuartos de
 * rem) y su clase, y `ejecucion.css` decide cómo se ve.
 */
import type { DatoEnMemoria } from '#dominio/evidencia/evidencia.ts';
import { aTextoPlano } from '#dominio/texto/marcado.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { escapar } from '../codigo/html.ts';
import type { Caja, Hoja, Impreso, Letrero } from './escena.ts';
import { aDonde, enumerar } from './contar.ts';
import { hebraDe } from './hebra.ts';
import type { Punto } from './hebra.ts';
import { destinoDe, esNulo, esPuntero } from './memoria.ts';
import type { Memoria } from './memoria.ts';
import { caracterDe } from './movimiento.ts';
import type { HiloEnEscena } from './movimiento.ts';

const redondo = (valor: number): number => Math.round(valor * 100) / 100;

export const cajaEn = ({ x, y, ancho, alto }: Caja): string =>
  `--x:${redondo(x)};--y:${redondo(y)};--an:${redondo(ancho)};--al:${redondo(alto)}`;

/** GDB escribe un `char` con su número y su letra. */
const sinNumero = (valor: string): string => valor.replace(/^-?\d+ ('.*')$/u, '$1');

/** Una dirección que no es la de ningún dato de la mesa. La grabación le pone letra: la misma, la misma dirección. */
const direccionDe = (valor: string): string | null =>
  /^‹(?<letra>.+)›$/u.exec(valor)?.groups?.['letra'] ?? null;

/** Un booleano es un byte con un uno o un cero. Escrito con letra no cabe en él, y cortado no se sabe lo que dice. */
const BOOLEANOS: ReadonlyMap<string, string> = new Map([
  ['true', '1'],
  ['false', '0'],
]);

/** En uno o dos bytes no caben las comillas de `'\\000'`, y sin ellas se entiende igual. */
const enPoco = (valor: string): string =>
  BOOLEANOS.get(valor) ?? valor.replace(/^'\\0+'$/u, '\\0').replace(/^'(\\.)'$/u, '$1');

/** Lo que se lee en la casilla de un dato: su valor o, en un puntero, si señala algo. */
export function valorVisible(dato: DatoEnMemoria): string {
  if (dato.estado === 'sin-inicializar') return '?';
  if (esPuntero(dato) && dato.apuntaA !== null) return '';
  if (esPuntero(dato) && esNulo(dato)) return 'nulo';
  const direccion = direccionDe(dato.valor);
  return direccion === null ? sinNumero(dato.valor) : `dirección ${direccion}`;
}

/** Lo que oye quien no ve la casilla: «total, int, vale 12». */
export function decirDato(memoria: Memoria, dato: DatoEnMemoria, nombre: string): string {
  const tipo = dato.tipo === '' ? '' : `, ${dato.tipo}`;
  if (dato.estado === 'sin-inicializar') return `${nombre}${tipo}, sin valor todavía`;
  if (dato.apuntaA !== null) {
    const hay = destinoDe(memoria, dato.apuntaA) !== null;
    const donde = hay ? aTextoPlano(aDonde(memoria, dato.apuntaA), (termino) => termino) : '';
    return `${nombre}${tipo}, ${hay ? `apunta ${donde}` : 'apunta a algo que ya no existe'}`;
  }
  if (esPuntero(dato) && esNulo(dato)) return `${nombre}${tipo}, en nulo`;
  const direccion = direccionDe(dato.valor);
  if (direccion === null) return `${nombre}${tipo}, vale ${sinNumero(dato.valor)}`;
  return `${nombre}${tipo}, guarda la dirección ${direccion}, que no es la de ningún dato de los que se ven`;
}

function casillaHtml(memoria: Memoria, impreso: Extract<Impreso, { clase: 'casilla' }>): string {
  const { dato, nombre, byte, caja } = impreso;
  // Un texto se reparte por filas: cada una enseña sus letras y la primera responde por todas.
  const { representacion } = dato;
  const trozo =
    representacion !== null && dato.partes.length === 0 && dato.tipo.endsWith(']')
      ? Array.from({ length: caja.ancho }, (_, i) =>
          caracterDe(Number.parseInt(representacion.slice((byte + i) * 2, (byte + i) * 2 + 2), 16)),
        )
      : null;
  const estrecha = caja.ancho < 3;
  const visible = byte === 0 || dato.estado === 'sin-inicializar' ? valorVisible(dato) : '';
  const valor =
    trozo === null
      ? `<span class="ej-valor">${escapar(estrecha ? enPoco(visible) : visible)}</span>`
      : `<span class="ej-letras">${trozo.map((letra) => `<span>${escapar(letra)}</span>`).join('')}</span>`;
  const clases = [
    'ej-casilla',
    ...(esPuntero(dato) ? ['es-puntero'] : []),
    ...(trozo === null ? [] : ['es-texto']),
    ...(trozo === null && estrecha ? ['es-estrecha'] : []),
  ];
  const atributos = `class="${clases.join(' ')}" data-dato="${escapar(dato.id)}" data-byte="${byte}" data-estado="${dato.estado}" style="${cajaEn(caja)}"`;
  if (byte > 0) return `<span ${atributos} aria-hidden="true">${valor}</span>`;
  const rotulo = trozo === null && !estrecha ? `<span class="ej-nombre">${escapar(nombre)}</span>` : '';
  return `<button type="button" tabindex="-1" ${atributos} aria-label="${escapar(decirDato(memoria, dato, nombre))}">${rotulo}${valor}</button>`;
}

export const plural = (cuantos: number, uno: string, varios: string): string =>
  `${numeroEscrito(cuantos)} ${cuantos === 1 ? uno : varios}`;

/** Los nombres que caben en un doblez. */
function nombresDe(datos: readonly DatoEnMemoria[]): string {
  const nombres = datos.map(({ nombre }) => nombre);
  if (nombres.length < 4) return enumerar(nombres);
  return `${nombres.slice(0, 2).join(', ')} y ${numeroEscrito(nombres.length - 2)} más`;
}

const DONDE_ESTA_EL_RESTO = { antes: 'arriba', entre: 'en medio', despues: 'abajo' } as const;

function impresoHtml(memoria: Memoria, impreso: Impreso): string {
  const suelto = (clase: string, texto: string): string =>
    `<span class="${clase}" style="${cajaEn(impreso.caja)}">${escapar(texto)}</span>`;
  switch (impreso.clase) {
    case 'casilla':
      return casillaHtml(memoria, impreso);
    case 'rotulo':
      return suelto(impreso.alReves ? 'ej-rotulo es-al-reves' : 'ej-rotulo', impreso.dato.nombre);
    case 'relleno':
      return `<span class="ej-relleno" style="${cajaEn(impreso.caja)}" aria-hidden="true"></span>`;
    case 'hueco':
      return suelto('ej-hueco', plural(impreso.bytes, 'byte sin nombre', 'bytes sin nombre'));
    case 'guardados':
      return suelto(
        'ej-guardados',
        impreso.vuelveA === null
          ? 'por dónde volver'
          : `vuelve a ${impreso.vuelveA.funcion}, línea ${impreso.vuelveA.linea}`,
      );
    case 'resto':
      return suelto(
        'ej-resto',
        `y ${numeroEscrito(impreso.cuantos)} más ${DONDE_ESTA_EL_RESTO[impreso.lugar]}`,
      );
    case 'doblez':
      return suelto('ej-resto ej-doblez', nombresDe(impreso.de));
  }
}

const loDevuelto = ({
  valor,
  apuntaA,
}: {
  readonly valor: string;
  readonly apuntaA: string | null;
}): string => (apuntaA === null && direccionDe(valor) === null ? sinNumero(valor) : 'una dirección');

/** Qué guarda cada sección, en lo que cabe en su pestaña. Entero lo oye quien no la ve. */
const EN_BREVE: Readonly<Record<string, string>> = {
  '.data': 'con valor inicial',
  '.bss': 'empieza a cero',
  '.rodata': 'constantes',
  '.data.rel.ro': 'direcciones fijas',
  '.tdata': 'de cada hilo',
};

/** Lo que ocupa un bloque. Si el lenguaje no lo dice, de qué tipo es lo que guarda. */
const loQueEs = ({ bytes, tipo }: { readonly bytes: number | null; readonly tipo: string }): string =>
  bytes === null ? tipo : plural(bytes, 'byte', 'bytes');

/** Lo que se lee en la pestaña de una hoja, y lo que la nombra para quien no la ve. */
function pestanaDe({ que }: Hoja): { readonly titulo: string; readonly nota: string; readonly dice: string } {
  switch (que.clase) {
    case 'marco':
      return {
        titulo: que.marco.funcion,
        nota: que.activo ? '' : `espera en la ${que.marco.linea}`,
        dice: `Función ${que.marco.funcion}${que.activo ? ', en curso' : `, espera en la línea ${que.marco.linea}`}`,
      };
    case 'bloque':
      return {
        titulo: `bloque ${que.numero}`,
        nota: que.libre ? (que.bytes === null ? 'destruido' : 'libre') : loQueEs(que),
        dice: `Bloque ${que.numero}, ${loQueEs(que)}${que.libre ? (que.bytes === null ? ', ya destruido' : ', ya libre') : ''}`,
      };
    case 'region':
      return {
        titulo: que.nombre,
        nota: EN_BREVE[que.nombre] ?? '',
        dice: `${que.nombre}, ${que.queGuarda}`,
      };
    case 'devuelto':
      return {
        titulo: 'devuelve',
        nota: que.funcion,
        dice: `Lo que devuelve ${que.funcion}: ${loDevuelto(que)}`,
      };
  }
}

/** Todo lo que hay impreso en una hoja. Su sitio en la mesa se pone aparte: es lo que se mueve. */
export function contenidoDeHoja(memoria: Memoria, hoja: Hoja): string {
  const { titulo, nota } = pestanaDe(hoja);
  if (hoja.detalle === 'canto') return '';
  const cabecera = `<p class="ej-pestana" aria-hidden="true"><b>${escapar(titulo)}</b>${nota === '' ? '' : `<span>${escapar(nota)}</span>`}</p>`;
  if (hoja.que.clase === 'devuelto') {
    return `${cabecera}<p class="ej-devuelto">${escapar(loDevuelto(hoja.que))}</p>`;
  }
  return `${cabecera}${hoja.impresos.map((impreso) => impresoHtml(memoria, impreso)).join('')}`;
}

export function atributosDeHoja(hoja: Hoja): Readonly<Record<string, string>> {
  const { que } = hoja;
  return {
    'data-que': que.clase,
    'data-detalle': hoja.detalle === 'doblada' ? 'apretada' : hoja.detalle,
    ...(que.clase === 'marco' && que.activo ? { 'data-activa': '' } : {}),
    ...(que.clase === 'bloque' && que.libre ? { 'data-libre': '' } : {}),
    'aria-label': pestanaDe(hoja).dice,
  };
}

export function hojaHtml(memoria: Memoria, hoja: Hoja): string {
  const atributos = Object.entries(atributosDeHoja(hoja))
    .map(([nombre, valor]) => `${nombre}="${escapar(valor)}"`)
    .join(' ');
  return `<div class="ej-hoja" role="group" data-hoja="${escapar(hoja.id)}" ${atributos} style="${cajaEn(hoja.caja)}">${contenidoDeHoja(memoria, hoja)}</div>`;
}

/**
 * Lo que se lee encima de la salida y en el botón que sigue. Se imprime como lo escribirá el programa al despertar: la
 * dirección de una página que empieza a mitad de un programa cuenta las letras de delante, y con una de más lleva a otra.
 */
export const rotuloDeSalida = (haEscrito: boolean): string =>
  haEscrito ? 'Ha escrito' : 'Todavía no ha escrito nada';
export const rotuloDeAdelante = (linea: number | null): string =>
  linea === null ? 'sigue' : `ejecuta la línea ${linea}`;

export const letreroHtml = ({ id, clase, texto, caja }: Letrero): string =>
  `<p class="ej-letrero" data-letrero="${escapar(id)}" data-clase="${clase}" style="${cajaEn(caja)}">${escapar(texto)}</p>`;

/** Un hilo impreso: con el papel en la página, la mesa mide lo que mide. */
export function hiloHtml(hilo: HiloEnEscena): string {
  const { d, nudo, cabo } = hebraDe(hilo, (x, y) => ({ x, y, escala: 1 }), { byte: 1, cuarto: 1 });
  const punto = ([x, y]: Punto): string => `M${x.toFixed(3)} ${y.toFixed(3)}h0`;
  return (
    `<g class="ej-hilo" data-hilo="${escapar(hilo.id)}"${hilo.suelto ? ' data-suelto' : ''}${hilo.cerca ? ' data-cerca' : ''}>` +
    `<path class="ej-hebra" d="${d}"/><path class="ej-nudo" d="${punto(nudo)}"/><path class="ej-cabo" d="${punto(cabo)}"/></g>`
  );
}

/** La memoria que nadie ha pedido todavía: debajo de cada letrero, hasta el siguiente o hasta el fondo. */
export function sueloHtml(letreros: readonly Letrero[], fondo: number): string {
  const zonas = letreros.filter(({ clase }) => clase === 'zona');
  return zonas
    .map(({ caja }) => {
      const debajo = zonas.filter((otra) => otra.caja.x === caja.x && otra.caja.y > caja.y);
      const y = caja.y + caja.alto;
      const alto = Math.min(fondo, ...debajo.map((otra) => otra.caja.y)) - y;
      return `<div class="ej-suelo" style="${cajaEn({ x: caja.x, y, ancho: caja.ancho, alto })}" aria-hidden="true"></div>`;
    })
    .join('');
}
