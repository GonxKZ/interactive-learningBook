import { describe, expect, it } from 'vitest';
import { colorear, lenguajeDe } from './colorear.ts';
import type { LineaColoreada } from './colorear.ts';

const texto = (linea: LineaColoreada | undefined): string =>
  (linea ?? []).map((trozo) => trozo.texto).join('');
/** Los trozos seguidos de la misma clase se juntan, así que se busca la palabra dentro de cada trozo. */
const claseDe = (linea: LineaColoreada | undefined, buscado: string) =>
  (linea ?? []).find((trozo) => trozo.texto.split(/\s+/u).includes(buscado))?.clase;

describe('el lenguaje de cada archivo', () => {
  it('sale de la extensión, y CUDA tiene el suyo', () => {
    expect(lenguajeDe('lista.c')).toBe('c');
    expect(lenguajeDe('cabecera.h')).toBe('c');
    expect(lenguajeDe('puntos.cpp')).toBe('cpp');
    expect(lenguajeDe('cola.hpp')).toBe('cpp');
    expect(lenguajeDe('suma.cu')).toBe('cuda');
    expect(lenguajeDe('prestamo.rs')).toBe('rust');
    expect(lenguajeDe('Cuenta.java')).toBe('java');
    expect(lenguajeDe('inventario.py')).toBe('python');
    expect(lenguajeDe('salir.s')).toBe('asm');
    expect(lenguajeDe('salir.S')).toBe('asm');
    expect(lenguajeDe('cuadrado.ll')).toBe('llvm');
    expect(lenguajeDe('contar.sh')).toBe('shellscript');
    expect(lenguajeDe('principal.ts')).toBe('typescript');
  });

  it('lo que no reconoce se enseña como texto, sin colores inventados', () => {
    expect(lenguajeDe('LEEME')).toBe('texto');
    expect(lenguajeDe('datos.xyz')).toBe('texto');
  });
});

describe('el coloreado al construir', () => {
  it('conserva cada línea entera y da a cada palabra la clase que le corresponde', async () => {
    const fuente = 'int x = 42; // la respuesta\nchar *s = "hola";\n';
    const lineas = await colorear(fuente, 'c');
    expect(lineas).toHaveLength(2);
    expect(texto(lineas[0])).toBe('int x = 42; // la respuesta');
    expect(texto(lineas[1])).toBe('char *s = "hola";');
    expect(claseDe(lineas[0], 'int')).toBe('clave');
    expect(claseDe(lineas[0], '42')).toBe('constante');
    expect(lineas[0]?.find((trozo) => trozo.texto.includes('la respuesta'))?.clase).toBe('comentario');
    expect(lineas[1]?.find((trozo) => trozo.texto.includes('hola'))?.clase).toBe('cadena');
  });

  it('entiende las palabras propias de CUDA también dentro de una función', async () => {
    const lineas = await colorear(
      '__global__ void k(float *a) {\n    int i = threadIdx.x;\n    __syncthreads();\n}\nk<<<1, 32>>>(p);\n',
      'cuda',
    );
    expect(claseDe(lineas[0], '__global__')).toBe('clave');
    expect(claseDe(lineas[1], 'threadIdx')).toBe('constante');
    expect(claseDe(lineas[1], 'int')).toBe('clave');
    expect(claseDe(lineas[2], '__syncthreads')).toBe('funcion');
    expect(claseDe(lineas[4], '<<<')).toBe('clave');
  });

  it('a dos tintas: los operadores y los objetos van en tinta; las palabras reservadas, no', async () => {
    const lineas = await colorear(
      'nuevo->valor = valor;\nif (nuevo == NULL) return sizeof(*nuevo);\nstd::cout << registro.size();\n',
      'cpp',
    );
    const de = (linea: LineaColoreada | undefined, buscado: string) =>
      (linea ?? []).find(
        (trozo) => trozo.texto.trim() === buscado || trozo.texto.split(/\s+/u).includes(buscado),
      )?.clase;
    expect(de(lineas[0], 'nuevo')).toBeNull();
    expect(de(lineas[0], '=')).toBeNull();
    expect(de(lineas[1], '==')).toBeNull();
    expect(de(lineas[1], 'NULL')).toBe('constante');
    expect(de(lineas[1], 'sizeof')).toBe('clave');
    expect(de(lineas[1], 'if')).toBe('clave');
    expect(de(lineas[2], '<<')).toBeNull();
    expect(de(lineas[2], 'registro')).toBeNull();
    expect(texto(lineas[1])).toBe('if (nuevo == NULL) return sizeof(*nuevo);');
  });

  it('un archivo de texto sale tal cual, y las líneas vacías se conservan', async () => {
    const lineas = await colorear('uno\n\ntres', 'texto');
    expect(lineas.map(texto)).toEqual(['uno', '', 'tres']);
    expect(lineas.flat().every((trozo) => trozo.clase === null)).toBe(true);
  });
});
