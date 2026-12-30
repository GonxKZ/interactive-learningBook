import { describe, expect, it } from 'vitest';
import type { Evidencia } from '#aplicacion/libro/libro.ts';
import { evidenciaDePrueba } from '../../../../pruebas/visores/evidencia.ts';
import { comoSeGuarda } from '../../../../pruebas/visores/guardado.ts';
import { prepararSalida } from './preparar.ts';

const evidencia = evidenciaDePrueba();

describe('lo que imprimió un paso, listo para pintar', () => {
  const resumen = async (ejemplo: string, paso: string) =>
    (await prepararSalida(evidencia, { ejemplo: `muestras/${ejemplo}`, paso })).resumen;

  it('el resumen dice cómo terminó, si era a propósito, con qué versiones y, si son varios, cuántos errores', async () => {
    expect(await resumen('violacion', 'ejecutar')).toEqual(['Murió por la señal SIGSEGV']);
    // Lo esperado no se repite cuando ya lo dice cómo terminó.
    expect(await resumen('traza', 'ejecutar')).toEqual(['Terminó con el código 1', 'python3 3.14.4']);
    expect(await resumen('plantillas', 'gcc-candidatos')).toEqual([
      'Terminó con el código 1',
      'No compila, a propósito',
      'g++ 15.2.0',
      '15 errores',
    ]);
    expect(await resumen('uso-tras-liberar', 'asan')).toEqual([
      'Terminó con el código 1',
      'AddressSanitizer encuentra el fallo',
      'gcc 15.2.0',
    ]);
    expect(await resumen('rust-aviso', 'compilar')).toEqual([
      'Terminó con el código 0',
      'Funciona, con un aviso',
      'rustc 1.98.1',
      '2 avisos',
    ]);
  });

  it('avisa de que lo que va entre ‹ y › se ha sustituido, solo si lo hay', async () => {
    const guardada: Evidencia = {
      ...evidencia,
      ejemplo: async (id) => {
        const comprobado = await evidencia.ejemplo(id);
        const pasos = comprobado.resultado.pasos.map((paso) => ({
          ...paso,
          salida: comoSeGuarda(paso.salida),
          errores: comoSeGuarda(paso.errores),
        }));
        return { ...comprobado, resultado: { ...comprobado.resultado, pasos } };
      },
    };
    const peticion = { ejemplo: 'muestras/uso-tras-liberar' as const, paso: 'asan' };
    expect((await prepararSalida(guardada, peticion)).sustituciones).toBe(true);
    expect((await prepararSalida(evidencia, peticion)).sustituciones).toBe(false);
  });

  it('sin paso, el último del ejemplo; con la orden, la versión y cómo terminó', async () => {
    const salida = await prepararSalida(evidencia, { ejemplo: 'muestras/lista' });
    expect(salida.paso).toEqual({
      id: 'ejecutar',
      titulo: 'Recorrer la lista',
      orden: './lista',
      espera: 'funciona',
      tipoDeEspera: 'exito',
      herramientas: [],
    });
    expect(salida.resumen).toEqual(['Terminó con el código 0']);
    expect(salida.termino).toBe('terminó con el código 0');
    expect(salida.flujos.map(({ nombre, lineas }) => [nombre, lineas])).toEqual([['salida', 1]]);
    expect(salida.plegar).toBe(false);
    expect(salida.texto).toBe('30 20 10 \n');
    expect(salida.cuenta).toBeNull();
  });

  it('un programa que muere sin escribir nada', async () => {
    const salida = await prepararSalida(evidencia, { ejemplo: 'muestras/violacion', paso: 'ejecutar' });
    expect(salida.flujos).toEqual([]);
    expect(salida.termino).toBe('murió por la señal SIGSEGV');
  });

  it('las dos salidas, cada una por su lado, y la cuenta de errores', async () => {
    const salida = await prepararSalida(evidencia, { ejemplo: 'muestras/traza', paso: 'ejecutar' });
    expect(salida.flujos.map(({ nombre }) => nombre)).toEqual(['salida', 'errores']);
    expect(salida.cuenta).toBe('1 error');
    expect(salida.texto).toBe(
      `8.00\n${salida.flujos[1]?.bloques.flatMap(({ lineas }) => lineas.map(({ texto }) => `${texto}\n`)).join('')}`,
    );
  });

  it('un error de plantilla largo se pliega por partes', async () => {
    const salida = await prepararSalida(evidencia, {
      ejemplo: 'muestras/plantillas',
      paso: 'gcc-candidatos',
    });
    expect(salida.plegar).toBe(true);
    expect(salida.cuenta).toBe('15 errores');
    expect(salida.flujos[0]?.lineas).toBe(412);
    expect(salida.paso.herramientas).toEqual(['g++ 15.2.0']);
  });

  it.each([
    [27, false],
    [28, true],
  ])('de %i líneas, ¿se pliega? %s: esconder tres ocupa lo mismo que enseñarlas', async (lineas, plegar) => {
    const larga: Evidencia = {
      ...evidencia,
      ejemplo: async (id) => {
        const comprobado = await evidencia.ejemplo(id);
        const pasos = comprobado.resultado.pasos.map((paso) => ({ ...paso, salida: 'una\n'.repeat(lineas) }));
        return { ...comprobado, resultado: { ...comprobado.resultado, pasos } };
      },
    };
    const salida = await prepararSalida(larga, { ejemplo: 'muestras/lista' });
    expect(salida.flujos[0]?.lineas).toBe(lineas);
    expect(salida.plegar).toBe(plegar);
  });

  it('avisos y errores se cuentan por separado', async () => {
    expect(
      (await prepararSalida(evidencia, { ejemplo: 'muestras/rust-aviso', paso: 'compilar' })).cuenta,
    ).toBe('2 avisos');
    expect((await prepararSalida(evidencia, { ejemplo: 'muestras/carrera', paso: 'ejecutar' })).cuenta).toBe(
      '1 aviso',
    );
  });

  it('cada lugar de nuestro código lleva las líneas de alrededor, para verlo sin salir de la salida', async () => {
    const salida = await prepararSalida(evidencia, { ejemplo: 'muestras/prestamo', paso: 'prestamo' });
    const lugar = salida.lugares.get('prestamo.rs:5');
    expect(lugar?.extracto.map(({ numero, esta }) => [numero, esta])).toEqual([
      [3, false],
      [4, false],
      [5, true],
      [6, false],
      [7, false],
    ]);
    expect(lugar?.extracto[2]?.trozos.map(({ texto }) => texto).join('')).toBe('    lecturas.push(41);');
    expect([...salida.lugares.keys()]).toEqual(['prestamo.rs:5']);
  });

  it('los lugares en los bordes del archivo no se salen de él', async () => {
    const salida = await prepararSalida(evidencia, { ejemplo: 'muestras/aviso', paso: 'compilar' });
    expect(salida.lugares.get('promedio.c:5')?.extracto.map(({ numero }) => numero)).toEqual([3, 4, 5, 6, 7]);
    const java = await prepararSalida(evidencia, { ejemplo: 'muestras/excepcion-java', paso: 'ejecutar' });
    expect(java.lugares.get('Reparto.java:3')?.extracto.map(({ numero }) => numero)).toEqual([1, 2, 3, 4, 5]);
    // notas.py tiene cuatro líneas: el error está en la tercera.
    const python = await prepararSalida(evidencia, { ejemplo: 'muestras/sintaxis-python', paso: 'ejecutar' });
    expect(python.lugares.get('notas.py:3')?.extracto.map(({ numero }) => numero)).toEqual([1, 2, 3, 4]);
  });

  it('un paso que no existe dice cuáles hay', async () => {
    await expect(prepararSalida(evidencia, { ejemplo: 'muestras/lista', paso: 'correr' })).rejects.toThrow(
      /«correr».*compilar, ejecutar/u,
    );
  });
});
