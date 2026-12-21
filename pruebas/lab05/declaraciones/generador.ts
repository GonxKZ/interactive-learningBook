/**
 * Declaraciones al azar para contrastar el analizador con los compiladores.
 *
 * Cada una se compone eligiendo capas del nombre hacia fuera y escribiéndolas con los paréntesis que
 * pide la gramática. Unas pocas veces se dejan fuera esos paréntesis, se ponen de más o se encadenan
 * capas que la norma prohíbe: así también se compara lo que cada uno rechaza.
 */
import { crearAzar, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import type { Lenguaje } from '#dominio/laboratorios/lab05/comun/lexico.ts';

export interface Caso {
  readonly nombre: string;
  /** Una línea, con su punto y coma. */
  readonly texto: string;
  readonly forma: 'variable' | 'typedef' | 'using' | 'miembro' | 'plantilla';
  /** Usa un alias o paréntesis de más, que Clang conserva al citar el tipo: su texto no se compara. */
  readonly conAzucar: boolean;
}

/** Lo que se declara antes en cada archivo, para que las declaraciones tengan de qué hablar. */
export const CABECERA: Readonly<Record<Lenguaje, string>> = {
  cpp: [
    'struct S { int n; double d; };',
    'struct Q;',
    'enum E { e1, e2 };',
    'constexpr int K = 4;',
    'using Entero = int;',
    'using Puntero = int*;',
    'using Ref = int&;',
    'using RRef = int&&;',
    'using Fila = int[3];',
    'using Fn = int(double);',
    'using PFn = void (*)(int);',
    'using MFn = int(char) const;',
    'typedef const char* Cadena;',
  ].join('\n'),
  c: [
    'struct S { int n; double d; };',
    'struct Q;',
    'enum E { e1, e2 };',
    'constexpr int K = 4;',
    'typedef int Entero;',
    'typedef int* Puntero;',
    'typedef int Fila[3];',
    'typedef int Fn(double);',
    'typedef void (*PFn)(int);',
    'typedef const char* Cadena;',
  ].join('\n'),
};

const ALIAS: Readonly<Record<Lenguaje, readonly string[]>> = {
  cpp: ['Entero', 'Puntero', 'Ref', 'RRef', 'Fila', 'Fn', 'PFn', 'MFn', 'Cadena'],
  c: ['Entero', 'Puntero', 'Fila', 'Fn', 'PFn', 'Cadena'],
};

const PALABRAS = [
  'int',
  'char',
  'double',
  'bool',
  'float',
  'unsigned',
  'long',
  'unsigned long',
  'long long int',
  'short int',
  'signed char',
  'unsigned long long',
  'long double',
  'long int unsigned',
];

class Generador {
  private azar: Azar;
  private readonly lenguaje: Lenguaje;
  private conAzucar = false;

  constructor(semilla: number, lenguaje: Lenguaje) {
    this.azar = crearAzar(semilla);
    this.lenguaje = lenguaje;
  }

  private entero(minimo: number, maximo: number): number {
    const tirada = tirarEntero(this.azar, minimo, maximo);
    this.azar = tirada.azar;
    return tirada.valor;
  }

  private con(probabilidad: number): boolean {
    const tirada = tirarReal(this.azar);
    this.azar = tirada.azar;
    return tirada.valor < probabilidad;
  }

  private uno<T>(lista: readonly [T, ...T[]] | readonly T[], siNo: T): T {
    return lista[this.entero(0, lista.length - 1)] ?? siNo;
  }

  private cv(probabilidad: number): string {
    const partes: string[] = [];
    if (this.con(probabilidad)) partes.push('const');
    if (this.con(probabilidad / 4)) partes.push('volatile');
    if (this.lenguaje === 'c' && this.con(probabilidad / 6)) partes.push('restrict');
    return partes.join(' ');
  }

  /** Los especificadores: un tipo con sus calificadores delante, detrás o en medio. */
  private base(): string {
    const suerte = this.entero(1, 100);
    let tipo: string;
    if (suerte <= 62) tipo = this.uno(PALABRAS, 'int');
    else if (suerte <= 72) tipo = this.lenguaje === 'c' ? 'struct S' : this.uno(['S', 'struct S'], 'S');
    else if (suerte <= 75) tipo = this.lenguaje === 'c' ? 'struct Q' : 'Q';
    else if (suerte <= 78) tipo = this.lenguaje === 'c' ? 'enum E' : 'E';
    else if (suerte <= 86) tipo = 'void';
    else {
      tipo = this.uno(ALIAS[this.lenguaje], 'Entero');
      this.conAzucar = true;
    }
    const cv = this.cv(0.22).replace(' restrict', '').replace('restrict', '');
    if (cv === '') return tipo;
    return this.con(0.5) ? `${cv} ${tipo}` : `${tipo} ${cv}`;
  }

  private parametros(profundidad: number): string {
    if (this.con(0.12)) return this.con(0.5) ? 'void' : '';
    if (this.lenguaje === 'cpp' && this.con(0.04)) return '...';
    const cuantos = this.entero(1, 3);
    const lista = Array.from({ length: cuantos }, (_, i) => {
      const nombre = this.con(0.4) ? `p${i}` : '';
      const capas = profundidad <= 0 ? 0 : this.entero(0, 2);
      return this.declaracionDe(nombre, capas, profundidad - 1);
    });
    if (this.con(0.08)) lista.push('...');
    return lista.join(', ');
  }

  private cola(): string {
    if (this.lenguaje === 'c') return '';
    const partes: string[] = [];
    if (this.con(0.06)) partes.push('const');
    if (this.con(0.03)) partes.push(this.con(0.5) ? '&' : '&&');
    if (this.con(0.12)) partes.push(this.uno(['noexcept', 'noexcept(true)', 'noexcept(false)'], 'noexcept'));
    return partes.map((parte) => ` ${parte}`).join('');
  }

  /** Un declarador con `cuantas` capas, elegidas del nombre hacia fuera. */
  private declarador(nombre: string, cuantas: number, profundidad: number): string {
    let texto = nombre;
    let anterior: 'nombre' | 'prefijo' | 'array' | 'funcion' = 'nombre';
    for (let i = 0; i < cuantas; i += 1) {
      const suerte = this.entero(1, 100);
      const libre = this.con(0.06);
      let clase: 'prefijo' | 'array' | 'funcion' =
        suerte <= 52 ? 'prefijo' : suerte <= 78 ? 'array' : 'funcion';
      // Casi siempre se evita lo que la norma prohíbe, para que la mitad de los casos valga.
      if (!libre && anterior === 'funcion' && clase !== 'prefijo') clase = 'prefijo';
      if (!libre && anterior === 'array' && clase === 'funcion') clase = 'prefijo';
      if (clase === 'prefijo') {
        texto = this.prefijo(texto, libre, i);
        anterior = 'prefijo';
        continue;
      }
      if (anterior === 'prefijo' && !this.con(0.04)) texto = `(${texto})`;
      else if (texto !== '' && this.con(0.03)) {
        texto = `(${texto})`;
        this.conAzucar = true;
      }
      if (clase === 'array') {
        const limite = this.con(0.07)
          ? ''
          : this.con(0.05)
            ? this.uno(['K', 'K*2', '0x10', '1+2', '0'], 'K')
            : String(this.entero(1, 9));
        texto = `${texto}[${limite}]`;
        anterior = 'array';
      } else {
        texto = `${texto}(${this.parametros(profundidad)})${this.cola()}`;
        anterior = 'funcion';
      }
    }
    return texto;
  }

  private prefijo(texto: string, libre: boolean, posicion: number): string {
    const suerte = this.entero(1, 100);
    const separar = (signo: string, cv: string) =>
      `${signo}${cv}${cv !== '' && /^\w/u.test(texto) ? ' ' : ''}${texto}`;
    if (this.lenguaje === 'cpp' && suerte > 90) return separar('S::*', this.cv(0.25));
    // Una referencia solo cabe pegada al nombre: más lejos no habría a qué referirse.
    if (this.lenguaje === 'cpp' && suerte > 64 && (posicion === 0 || libre))
      return `${suerte > 80 ? '&&' : '&'}${texto}`;
    return separar('*', this.cv(0.25));
  }

  private declaracionDe(nombre: string, cuantas: number, profundidad: number): string {
    const base = this.base();
    const declarador = this.declarador(nombre, cuantas, profundidad);
    const separacion = declarador === '' || (/^[*&(]/u.test(declarador) && this.con(0.4)) ? '' : ' ';
    return `${base}${separacion}${declarador}`;
  }

  caso(numero: number): Caso {
    this.conAzucar = false;
    const nombre = `d${numero}`;
    const suerte = this.entero(1, 100);
    const capas = this.entero(0, 5);
    const hecho = (texto: string, forma: Caso['forma']): Caso => ({
      nombre,
      texto,
      forma,
      conAzucar: this.conAzucar,
    });
    if (suerte <= 60) return hecho(`extern ${this.declaracionDe(nombre, capas, 2)};`, 'variable');
    if (suerte <= 74) return hecho(`${this.declaracionDe(nombre, capas, 2)};`, 'variable');
    if (suerte <= 82) return hecho(`typedef ${this.declaracionDe(nombre, capas, 2)};`, 'typedef');
    if (this.lenguaje === 'c') return hecho(`${this.declaracionDe(nombre, capas, 2)};`, 'variable');
    if (suerte <= 90) return hecho(`using ${nombre} = ${this.declaracionDe('', capas, 2)};`, 'using');
    if (suerte <= 95)
      return hecho(`struct M${numero} { ${this.declaracionDe(nombre, capas, 2)}; };`, 'miembro');
    // Con retorno final: lo que devuelve va detrás de la flecha.
    const delante = this.con(0.1) ? 'auto*' : 'auto';
    return hecho(
      `${delante} ${nombre}(${this.parametros(1)})${this.cola()} -> ${this.declaracionDe('', this.entero(0, 3), 1)};`,
      'variable',
    );
  }
}

/** `cuantos` casos, siempre los mismos para la misma semilla. */
export function generar(semilla: number, cuantos: number, lenguaje: Lenguaje): Caso[] {
  const generador = new Generador(semilla, lenguaje);
  return Array.from({ length: cuantos }, (_, i) => generador.caso(i));
}
