import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { ENTORNO, escena } from './escenas.ts';
import type { IdEscena } from './escenas.ts';
import { mesaDeErrores, motor } from './instrumento.ts';
import type { Situacion, Suceso } from './instrumento.ts';
import { ejecutar } from './maquina.ts';
import { piezasDe } from './piezas.ts';
import { copiar, imprimir, liberar, pedir } from './programa.ts';
import type { Programa } from './programa.ts';

const situar = (programa: Programa, hechas: number): Situacion => ({ programa, hechas });
const en = (id: IdEscena, hechas: number): Situacion => situar(escena(id).programa, hechas);

const textos = (sucesos: readonly Suceso[]): readonly string[] =>
  sucesos.map((suceso) => motor.narrar(suceso).texto);

const pieza = (
  situacion: Situacion,
  id: string,
): { readonly valor: string; readonly explicacion: string } => {
  const hallada = motor.examinar(situacion, id);
  if (hallada === null) throw new Error(`no existe ${id}`);
  return { valor: hallada.valor, explicacion: hallada.explicacion };
};

describe('avanzar', () => {
  it('ejecuta las líneas en orden hasta la última', () => {
    let situacion = motor.iniciar({ programa: escena('libre').programa });
    const lineas: number[] = [];
    for (let accion = motor.siguiente(situacion); accion !== null; accion = motor.siguiente(situacion)) {
      lineas.push(accion.linea);
      situacion = motor.reducir(situacion, accion).estado;
    }
    expect(lineas).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('se para donde lo para glibc', () => {
    expect(motor.siguiente(en('el-apodo', 5))).toBeNull();
    expect(motor.siguiente(en('el-apodo', 4))).toEqual({ linea: 5 });
  });

  it('explica por qué no se puede ejecutar otra línea', () => {
    const intentar = (situacion: Situacion, linea: number): readonly string[] => {
      const { estado, sucesos } = motor.reducir(situacion, { linea });
      expect(estado).toBe(situacion);
      return textos(sucesos);
    };
    expect(intentar(en('libre', 2), 5)).toEqual(['Ahora toca la línea 3, y no la 5.']);
    expect(intentar(en('libre', 2), 2)).toEqual(['Ahora toca la línea 3, y no la 2.']);
    expect(intentar(en('libre', 6), 7)).toEqual(['El programa ya ha terminado.']);
    expect(intentar(en('el-apodo', 5), 6)).toEqual([
      'El programa se paró en la línea 5 y ya no ejecuta ninguna más.',
    ]);
  });

  it('dice qué va a hacer cada línea', () => {
    expect(motor.describir({ linea: 3 }, en('libre', 2))).toBe('Ejecuta la línea 3, `free(a);`');
    expect(motor.describir({ linea: 9 }, en('libre', 2))).toBe('Ejecuta la línea 9, que no existe');
  });
});

describe('contar un paso', () => {
  it('el error lo cuenta C y glibc no se entera', () => {
    const { sucesos } = motor.reducir(en('el-apodo', 2), { linea: 3 });
    expect(sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      {
        texto:
          'Según C: Escribe 1 byte más allá del final de `apodo`. Desde aquí el comportamiento es indefinido.',
        categoria: 'norma',
        piezas: [
          'programa',
          'programa/linea-3',
          'programa/linea-4',
          'objeto-1',
          'bloque-10/0',
          'bloque-10/8',
          'bloque-10/16',
          'bloque-30/cabecera',
        ],
      },
      {
        texto: 'Según glibc: No se entera, porque esta instrucción no pasa por el asignador.',
        categoria: 'implementacion',
        piezas: [],
      },
    ]);
  });

  it('lo que cambia `free` en el montón lo cuenta glibc', () => {
    const { sucesos } = motor.reducir(en('libre', 2), { linea: 3 });
    const [segunC, segunGlibc] = sucesos.map((suceso) => motor.narrar(suceso).piezas);
    expect(segunC).toEqual(['programa', 'programa/linea-3', 'programa/linea-4', 'objetos', 'objeto-1']);
    expect(segunGlibc).toContain('lista-32');
    expect(segunGlibc).toContain('tabla-de-listas');
    expect(segunGlibc).toContain('bloque-10/8');
    expect(segunGlibc).not.toContain('bloque-10/16');
  });
});

describe('las piezas', () => {
  it('antes de empezar no hay nada más que el programa', () => {
    const inicio = en('libre', 0);
    expect(motor.piezas(inicio)).toEqual(['programa', 'punteros', 'objetos', 'monton']);
    expect(pieza(inicio, 'programa').valor).toBe('0 de 6 líneas');
    expect(pieza(inicio, 'programa/linea-1').valor).toBe('la siguiente');
    expect(pieza(inicio, 'programa/linea-2').valor).toBe('pendiente');
    expect(pieza(inicio, 'punteros').valor).toBe('ninguno');
    expect(pieza(inicio, 'objetos').valor).toBe('ninguno');
    expect(pieza(inicio, 'monton').valor).toBe('0 bytes');
    expect(motor.examinar(inicio, 'cima')).toBeNull();
    expect(motor.examinar(inicio, 'no-existe')).toBeNull();
  });

  it('una cabecera pisada dice un tamaño y mide otro', () => {
    expect(pieza(en('el-apodo', 2), 'bloque-30/cabecera')).toEqual({
      valor: '`0x21`',
      explicacion:
        'En ella lee glibc que el bloque mide 32 bytes y que el de antes está ocupado. Es lo que escribió al crearlo.',
    });
    expect(pieza(en('saldo-ajeno', 5), 'bloque-30/cabecera')).toEqual({
      valor: '`0x73`',
      explicacion:
        'En ella lee glibc que el bloque mide 112 bytes, que el de antes está ocupado y que se pidió con `mmap`. La han pisado, porque en realidad mide 32 bytes.',
    });
    expect(pieza(en('el-apodo', 3), 'bloque-30/cabecera').explicacion).toBe(
      'En ella lee glibc que el bloque mide 0 bytes. La han pisado, porque en realidad mide 32 bytes.',
    );
  });

  it('cada ocho bytes dicen lo que valen, sus letras y quién los escribió', () => {
    expect(pieza(en('dos-veces', 1), 'bloque-10/0')).toEqual({
      valor: '`00 00 00 00 00 00 00 00`',
      explicacion: 'En letras, `········`. Nadie ha escrito aquí. Linux entrega la memoria a cero.',
    });
    expect(pieza(en('dos-veces', 4), 'bloque-10/0')).toEqual({
      valor: '`61 62 72 61 63 61 64 61`',
      explicacion: 'En letras, `abracada`. Lo ha escrito la línea 4.',
    });
    expect(pieza(en('libre', 3), 'bloque-10/0').explicacion).toMatch(/Lo ha escrito glibc\.$/u);
    const mezclado = [pedir('a', 24), copiar('a', 'abracadabra'), copiar('a', 'hola'), imprimir('a')];
    expect(pieza(situar(mezclado, 3), 'bloque-10/0').explicacion).toBe(
      'En letras, `hola·ada`. Lo han escrito la línea 2 y la línea 3.',
    );
    const conAcento = [pedir('a', 24), copiar('a', 'él `no`')];
    expect(pieza(situar(conAcento, 2), 'bloque-10/0').explicacion).toMatch(/^En letras, `··l··no·`/u);
  });

  it('un puntero dice si el objeto del que salió sigue vivo', () => {
    expect(pieza(en('otro-dueno', 4), 'puntero-seguida')).toMatchObject({ valor: '0x10' });
    expect(pieza(en('otro-dueno', 4), 'puntero-seguida').explicacion).toMatch(/salió existe\.$/u);
    const colgante = motor.examinar(en('otro-dueno', 6), 'puntero-seguida');
    expect(colgante?.explicacion).toMatch(/puntero colgante/u);
    expect(colgante?.relaciones.map(({ tipo, hacia }) => [tipo, hacia])).toEqual([
      ['apunta', 'bloque-10'],
      ['necesita', 'objeto-1'],
    ]);
  });

  it('un bloque recuerda todos los objetos que ha tenido', () => {
    const { explicacion, valor } = pieza(en('otro-dueno', 7), 'bloque-10');
    expect(valor).toBe('de `ocho`');
    expect(explicacion).toBe(
      'Mide 32 bytes, ocho de cabecera y 24 para quien lo pide. Lo han tenido, por orden, `siete` y `ocho`.',
    );
    expect(pieza(en('otro-dueno', 5), 'bloque-10').valor).toBe('libre');
    expect(pieza(en('dos-veces', 6), 'bloque-10').valor).toBe('de `clave` y `chiste`');
    expect(pieza(en('libre', 1), 'bloque-10').explicacion).toMatch(/Solo lo ha tenido `a`\.$/u);
  });

  it('un objeto cuenta cuántos de sus bytes ha escrito el programa', () => {
    expect(pieza(en('libre', 1), 'objeto-1')).toEqual({
      valor: 'vivo',
      explicacion: 'Mide 24 bytes. El programa no ha escrito ninguno.',
    });
    expect(pieza(en('libre', 2), 'objeto-1').explicacion).toBe(
      'Mide 24 bytes. El programa ha escrito 5 de ellos.',
    );
    expect(pieza(en('libre', 3), 'objeto-1').valor).toBe('terminado en la línea 3');
    expect(pieza(en('libre', 4), 'objetos').valor).toBe('1 vivo de 2');
  });

  it('las listas dicen por orden qué bloques hay, y si el camino se rompe', () => {
    const dos = [pedir('a', 24), pedir('b', 24), liberar('a'), liberar('b'), copiar('b', 'ups')];
    expect(pieza(situar(dos, 4), 'lista-32').valor).toBe('0x30 → 0x10');
    expect(pieza(situar(dos, 5), 'lista-32').valor).toBe('0x30 → ?');
    expect(pieza(situar(dos, 5), 'lista-32').explicacion).toMatch(/no lleva a otro bloque libre/u);
    expect(motor.examinar(situar(dos, 4), 'bloque-10')?.relaciones).toMatchObject([
      { tipo: 'espera', hacia: 'lista-32' },
    ]);
  });

  it('una línea con un error lo dice cuando se ejecuta, y otra dice que ahí se para', () => {
    expect(pieza(en('el-apodo', 2), 'programa/linea-3').valor).toBe('la siguiente');
    expect(pieza(en('el-apodo', 3), 'programa/linea-3').valor).toBe('hecha, con una falta');
    expect(pieza(en('el-apodo', 5), 'programa/linea-5').valor).toBe('aquí se para');
    expect(pieza(en('el-apodo', 5), 'programa/linea-6').valor).toBe('pendiente');
    expect(pieza(en('el-apodo', 2), 'programa').explicacion).toMatch(/no hay ningún error\.$/u);
    expect(pieza(en('el-apodo', 3), 'programa').explicacion).toMatch(/^Ya ha cometido un error/u);
  });

  it('no hay piezas en un paso que no existe', () => {
    const { programa } = escena('libre');
    expect(piezasDe(programa, ejecutar(programa, ENTORNO), 99).size).toBe(0);
  });
});

describe('la pregunta del apodo', () => {
  it('se contesta con la línea en la que aborta', () => {
    const [primera] = mesaDeErrores.escenarios;
    const respuesta = responderEscena(motor, primera);
    expect(respuesta).toMatchObject({ opcion: 1 });
    expect(JSON.stringify(respuesta)).toContain('El error está en la línea 3');
  });
});

it('los invariantes se rompen si se pide un paso al que nunca se llega', () => {
  const rotos = (situacion: Situacion): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(situacion)).map(({ nombre }) => nombre);
  expect(rotos(en('el-apodo', 5))).toEqual([]);
  expect(rotos(en('dos-veces', 8))).toEqual([]);
  expect(rotos(en('el-apodo', 6))).toEqual(['cuando el programa se para no se ejecuta ninguna línea más']);
  expect(rotos(en('libre', -1))).toHaveLength(1);
});
