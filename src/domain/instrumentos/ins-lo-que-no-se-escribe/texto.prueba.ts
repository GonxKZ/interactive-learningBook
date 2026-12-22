import { describe, expect, it } from 'vitest';
import { LENGUAJES, OPERACIONES, PROGRAMAS } from './programas.ts';
import { calladasDe, calladasPorVuelta, tramosDe, versionExplicita } from './texto.ts';
import { textoDeTramo } from '#dominio/evidencia/trozo.ts';

describe('en qué línea está cada programa', () => {
  it.each(LENGUAJES)('cada operación cae en algún lugar del texto de %s', (lenguaje) => {
    for (const operacion of OPERACIONES) {
      expect(tramosDe(PROGRAMAS[lenguaje], operacion).length, operacion).toBeGreaterThan(0);
    }
  });

  it('señala la suma en cada lenguaje', () => {
    const suma = (lenguaje: (typeof LENGUAJES)[number]): readonly string[] =>
      tramosDe(PROGRAMAS[lenguaje], 'sumar').map((tramo) => textoDeTramo(PROGRAMAS[lenguaje].texto, tramo));
    expect(LENGUAJES.map(suma)).toEqual([
      ['p->x = p->x + p->v;'],
      ['x = x + v;'],
      ['x = x + v;'],
      ['self.x = self.x + self.v'],
      ['self.x = self.x + self.v;'],
      ['this.x = this.x + this.v;'],
      ['echo $(( x + v ))'],
    ]);
  });

  it('el final de C++ es la última llave, y no otra', () => {
    expect(tramosDe(PROGRAMAS.cpp, 'terminar')).toEqual([
      { linea: 18, columna: 1, lineaFinal: 18, columnaFinal: 2 },
    ]);
  });

  it('en Rust, imprimir ocupa la llamada y lo que hace la función', () => {
    expect(tramosDe(PROGRAMAS.rust, 'imprimir').map(({ linea }) => linea)).toEqual([20, 13]);
  });

  it('un lugar que no aparece una sola vez es un error que dice cuál', () => {
    const roto = { ...PROGRAMAS.c, donde: { ...PROGRAMAS.c.donde, sumar: [{ en: 'x' }] } };
    expect(() => tramosDe(roto, 'sumar')).toThrow('«x» aparece');
  });

  it('una marca que no está en su contexto es un error que dice cuál', () => {
    const roto = {
      ...PROGRAMAS.c,
      donde: { ...PROGRAMAS.c.donde, sumar: [{ en: 'return 0;', marca: '}' }] },
    };
    expect(() => tramosDe(roto, 'sumar')).toThrow('«}» no está en «return 0;»');
  });
});

describe('lo que ocurre sin estar escrito', () => {
  it('C no calla nada en una vuelta y Java y Bash son los que más callan', () => {
    expect(LENGUAJES.map((lenguaje) => [lenguaje, calladasPorVuelta(PROGRAMAS[lenguaje])])).toEqual([
      ['c', 0],
      ['cpp', 2],
      ['java', 3],
      ['python', 1],
      ['rust', 1],
      ['typescript', 1],
      ['bash', 3],
    ]);
  });

  it('da las de una operación y no las de otra', () => {
    expect(calladasDe(PROGRAMAS.java, 'imprimir').map(({ id }) => id)).toEqual(['convertir-los-numeros']);
    expect(calladasDe(PROGRAMAS.java, 'volver')).toEqual([]);
    expect(calladasDe(PROGRAMAS.java, null)).toEqual([]);
  });

  it('cada una tiene un nombre único en su lenguaje', () => {
    for (const lenguaje of LENGUAJES) {
      const ids = PROGRAMAS[lenguaje].calladas.map(({ id }) => id);
      expect(new Set(ids).size, lenguaje).toBe(ids.length);
    }
  });
});

describe('la versión que lo escribe todo', () => {
  it('en C es el mismo texto, porque no hay nada que añadir', () => {
    expect(versionExplicita(PROGRAMAS.c)).toEqual({ texto: PROGRAMAS.c.texto, cambiados: [] });
  });

  it('en Python pone el objeto entre los paréntesis y dice dónde', () => {
    const { texto, cambiados } = versionExplicita(PROGRAMAS.python);
    expect(texto.split('\n')[11]).toBe('    Particula.mover(p)');
    expect(cambiados.map(({ callada, tramo }) => [callada, textoDeTramo(texto, tramo)])).toEqual([
      ['el-objeto', 'Particula.mover(p)'],
    ]);
  });

  it('en Java, los cambios se hacen en el orden del texto y cada tramo señala lo suyo', () => {
    const { texto, cambiados } = versionExplicita(PROGRAMAS.java);
    expect(cambiados.map(({ callada, tramo }) => [callada, textoDeTramo(texto, tramo)])).toEqual([
      ['el-constructor-de-object', 'super();\n        this.x = x;'],
      ['this-delante', 'this.x = this.x + this.v;'],
      ['convertir-los-numeros', 'String.valueOf(paso)'],
      ['convertir-los-numeros', 'String.valueOf(p.x)'],
    ]);
  });

  it('un cambio que no encuentra su lugar es un error que dice cuál', () => {
    const [callada] = PROGRAMAS.python.calladas.filter(({ escrita }) => escrita.length > 0);
    if (callada === undefined) throw new Error('Python no calla nada');
    const roto = {
      ...PROGRAMAS.python,
      calladas: [{ ...callada, escrita: [{ donde: { en: 'p.saltar()' }, por: 'x' }] }],
    };
    expect(() => versionExplicita(roto)).toThrow('«p.saltar()» no aparece');
  });
});
