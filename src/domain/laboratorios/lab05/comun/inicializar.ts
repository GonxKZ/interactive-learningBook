/**
 * Cuántos elementos tiene un array que no lo dice y lo deja contar a su valor inicial.
 *
 * Contar los trozos que separan las comas solo sale bien cuando cada elemento lleva un valor. No sale en
 * `{[5] = 1}`, que da seis (N3220 §6.7.11 ¶23), ni cuando los elementos son arrays o estructuras escritos
 * sin sus llaves: entonces cada uno se queda con los valores que le caben (N3220 §6.7.11 ¶21; N4950
 * [dcl.init.aggr] ¶16). Si algo no se puede saber, la respuesta es `null`, y nunca un número aproximado.
 */
import type { Expresion } from './arbol.ts';
import { identidadDe } from './tipos.ts';
import type { Nombrado, Tipo } from './tipos.ts';

/** Los datos de una clase, en su orden. `null` donde hay uno que no se sabe de qué tipo es. */
export interface Datos {
  readonly tipos: readonly (Tipo | null)[];
  readonly esUnion: boolean;
  /** Se le pueden dar los valores de sus datos uno a uno, sin constructor ([dcl.init.aggr] ¶1). */
  readonly esAgregado: boolean;
}

/** Lo que hace falta saber del resto del programa. */
export interface Consulta {
  readonly evaluar: (expresion: Expresion) => number | null;
  readonly tipoDe: (expresion: Expresion) => Tipo | null;
  readonly datosDe: (clase: string) => Datos | null;
}

type Cadena = Extract<Expresion, { clase: 'literal' }>;

const esCadena = (valor: Expresion | undefined): valor is Cadena =>
  valor?.clase === 'literal' && valor.forma === 'cadena';

const esExpansion = (valor: Expresion): boolean => valor.clase === 'sufija' && valor.operador === '...';

const DE_UN_BYTE = ['char', 'signed char', 'unsigned char', 'char8_t'];

/** ¿Puede una cadena así llenar un array de estos elementos? `L"…"` llena uno de `wchar_t`, no uno de `char`. */
function laLlena(de: Tipo, { texto }: Cadena): boolean {
  if (de.clase !== 'fundamental') return false;
  return DE_UN_BYTE.includes(de.nombre) === /^(?:u8)?"/u.test(texto);
}

/** Lo que no se sabe si vale por toda una estructura o solo por su primer dato es lo que puede ser de otra clase. */
const esUnNumero = ({ clase }: Expresion): boolean =>
  ['literal', 'unaria', 'binaria', 'de-tipo'].includes(clase);

/** Va dando a cada elemento los valores que le tocan. */
class Reparto {
  private readonly valores: Expresion[];
  private readonly consulta: Consulta;
  private posicion = 0;

  constructor(valores: readonly Expresion[], consulta: Consulta) {
    this.valores = [...valores];
    this.consulta = consulta;
  }

  siguiente(): Expresion | undefined {
    return this.valores[this.posicion];
  }

  avanzar(): void {
    this.posicion += 1;
  }

  /** Lo que lleva detrás un `[2] =` se reparte como si no llevara nada delante. */
  sinDesignar(valor: Expresion): void {
    this.valores[this.posicion] = valor;
  }

  /** Da a un objeto de este tipo los valores que le caben. Falso si no se puede saber cuáles son. */
  llenar(tipo: Tipo): boolean {
    const valor = this.siguiente();
    if (valor === undefined || valor.clase === 'designada') return true;
    if (esExpansion(valor)) return false;
    if (valor.clase === 'llaves') {
      this.avanzar();
      return true;
    }
    switch (tipo.clase) {
      case 'fundamental':
      case 'puntero':
      case 'miembro':
      case 'referencia':
        this.avanzar();
        return true;
      case 'array':
        if (esCadena(valor) && laLlena(tipo.de, valor)) {
          this.avanzar();
          return true;
        }
        return typeof tipo.limite === 'number' && this.llenarVarios(tipo.de, tipo.limite);
      case 'nombrado':
        if (tipo.clave !== 'enum') return this.llenarClase(tipo, valor);
        this.avanzar();
        return true;
      case 'parametro':
      case 'marcador':
      case 'expresion':
      case 'funcion':
        return false;
    }
  }

  private llenarVarios(tipo: Tipo, cuantos: number): boolean {
    for (let puestos = 0; puestos < cuantos && this.siguiente() !== undefined; puestos += 1) {
      const antes = this.posicion;
      if (!this.llenar(tipo)) return false;
      if (this.posicion === antes) return true;
    }
    return true;
  }

  private llenarClase(clase: Nombrado, valor: Expresion): boolean {
    const datos = this.consulta.datosDe(identidadDe(clase));
    if (datos === null) return false;
    const suyo = this.consulta.tipoDe(valor);
    const esEntera = suyo?.clase === 'nombrado' && identidadDe(suyo) === identidadDe(clase);
    if (!datos.esAgregado || esEntera) {
      this.avanzar();
      return true;
    }
    if ((suyo === null && !esUnNumero(valor)) || suyo?.clase === 'nombrado') return false;
    const antes = this.posicion;
    for (const dato of datos.esUnion ? datos.tipos.slice(0, 1) : datos.tipos) {
      if (this.siguiente() === undefined) break;
      if (dato === null || !this.llenar(dato)) return false;
    }
    return this.posicion > antes;
  }
}

/** Los elementos que salen de lo que hay entre unas llaves, o de una cadena sola. */
export function contarElementos(de: Tipo, valores: readonly Expresion[], consulta: Consulta): number | null {
  const [primero] = valores;
  if (valores.length === 1 && esCadena(primero) && laLlena(de, primero))
    return largoDeCadena(primero.texto) + 1;
  const reparto = new Reparto(valores, consulta);
  let indice = 0;
  let cuantos = 0;
  for (let valor = reparto.siguiente(); valor !== undefined; valor = reparto.siguiente()) {
    if (valor.clase === 'designada') {
      const elegido = valor.indice === null ? null : consulta.evaluar(valor.indice);
      if (elegido === null || elegido < 0) return null;
      indice = elegido;
      if (valor.valor.clase === 'designada') {
        reparto.avanzar();
        // En `{[2].x = 1, 5}`, el 5 sigue por dentro del mismo elemento, y no se sabe hasta dónde.
        const sigue = reparto.siguiente();
        if (sigue !== undefined && sigue.clase !== 'designada') return null;
      } else {
        reparto.sinDesignar(valor.valor);
        if (!reparto.llenar(de)) return null;
      }
    } else if (!reparto.llenar(de)) return null;
    indice += 1;
    cuantos = Math.max(cuantos, indice);
  }
  return cuantos;
}

/** Un carácter o un escape. Los grupos son el número de `\uXXXX`, `\UXXXXXXXX` y `\u{X…}`. */
const ESCAPES =
  /\\(?:u([\da-fA-F]{4})|U([\da-fA-F]{8})|u\{([\da-fA-F]+)\}|[xo]\{[\da-fA-F]+\}|[0-7]{1,3}|x[\da-fA-F]+|.)|./gu;

/**
 * Elementos que ocupa una cadena literal, sin el cero del final: en `"..."` y `u8"..."`, bytes en UTF-8;
 * en `u"..."`, unidades de 16 bits; en `U"..."` y `L"..."`, caracteres. Un escape cuenta como uno, menos
 * `\u00e9` y `\U0001F600`: son otra manera de escribir el carácter, y ocupan lo que ocupe él.
 */
export function largoDeCadena(texto: string): number {
  const prefijo = /^(?:u8|u|U|L)?/u.exec(texto)?.[0] ?? '';
  let largo = 0;
  for (const [, dentro = ''] of texto.matchAll(/"((?:\\.|[^"\\])*)"/gu)) {
    for (const [caracter, cuatro, ocho, llaves] of dentro.matchAll(ESCAPES)) {
      const escrito = cuatro ?? ocho ?? llaves;
      const punto = escrito === undefined ? (caracter.codePointAt(0) ?? 0) : Number.parseInt(escrito, 16);
      largo += escrito === undefined && caracter.startsWith('\\') ? 1 : unidadesDe(punto, prefijo);
    }
  }
  return largo;
}

function unidadesDe(punto: number, prefijo: string): number {
  if (prefijo === 'U' || prefijo === 'L') return 1;
  if (prefijo === 'u') return punto > 0xffff ? 2 : 1;
  if (punto < 0x80) return 1;
  if (punto < 0x800) return 2;
  return punto > 0xffff ? 4 : 3;
}
