import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { contarHistoria, transcribir } from '../comun/_pruebas/transcribir.ts';
import { escenariosDeCache, tramo } from './escenarios.ts';
import { motorDeCache } from './motor.ts';
import type { ConfiguracionDeMesa } from './tipos.ts';

/** Bastan para ver todas las clases de frase que tiene cada escena. */
const PASOS_QUE_SE_COPIAN = 40;

describe.each(escenariosDeCache)('la escena $id', (escena) => {
  const { historias, texto } = transcribir(motorDeCache, escena, PASOS_QUE_SE_COPIAN);

  it('termina dentro del horizonte', () => {
    expect(historias.every(({ final }) => final.terminada)).toBe(true);
  });

  it('cuenta esto', async () => {
    await expect(texto).toMatchFileSnapshot(`_pruebas/escenas/${escena.id}.txt`);
  });
});

describe('lo que descubre cada escena', () => {
  const cuentas = (configuracion: ConfiguracionDeMesa, horizonte: number) =>
    contarHistoria(motorDeCache, configuracion, horizonte).final.estado.carriles.map(
      ({ marcas, cache, ciclos }) => ({
        ciclos,
        fallos: marcas.filter((marca) => marca !== 'acierto').length,
        lineas: cache.cuentas.lineasDeMemoria,
        escrituras: cache.cuentas.escriturasEnMemoria,
      }),
    );
  const deLaEscena = (id: string) => {
    const escena = escenariosDeCache.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
    const { configuracion, comparar, horizonte } = escena;
    return [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])].flatMap((una) =>
      cuentas(una, horizonte),
    );
  };

  it('por filas falla una vez por línea, y por columnas siempre', () => {
    expect(deLaEscena('por-filas-o-por-columnas').map(({ fallos }) => fallos)).toEqual([8, 64]);
  });

  it('saltar de 16 en 16 trae las mismas líneas que leerlo todo', () => {
    expect(deLaEscena('el-salto-de-64').map(({ lineas }) => lineas)).toEqual([16, 16]);
  });

  it('nueve líneas del mismo conjunto fallan siempre, y ocho solo la primera vez', () => {
    expect(deLaEscena('ocho-que-se-estorban').map(({ fallos }) => fallos)).toEqual([27, 8]);
  });

  it('de ocho escrituras diferidas llega una a la memoria, y directas todas', () => {
    expect(deLaEscena('escribir-sin-prisa').map(({ escrituras }) => escrituras)).toEqual([1, 8]);
    const [diferida, directa] = deLaEscena('escribir-sin-prisa').map(({ ciclos }) => ciclos);
    expect(directa).toBe(diferida);
  });

  it('por bloques trae ocho veces menos líneas', () => {
    expect(deLaEscena('por-bloques').map(({ lineas }) => lineas)).toEqual([584, 72]);
  });

  it('cada tesela falla 8 o 7 veces, y la explicación lo cuenta', () => {
    const escena = escenariosDeCache.find(({ id }) => id === 'transponer-a-teselas');
    const respuesta = escena === undefined ? null : responderEscena(motorDeCache, escena);
    const explicacion = respuesta !== null && 'explicacion' in respuesta ? respuesta.explicacion : '';
    expect(explicacion).toMatch(/con teselas 30\..*La primera falla 8 veces\..*falla 7 en vez de 4\./u);
  });

  it('una lista falla en cada nodo y un array en cada línea', () => {
    expect(deLaEscena('persecucion-de-punteros').map(({ fallos }) => fallos)).toEqual([32, 2]);
  });

  it('los cuatro recorridos traen de 8 a 64 líneas para leer los mismos datos', () => {
    expect(deLaEscena('cuatro-recorridos').map(({ lineas }) => lineas)).toEqual([8, 32, 64, 36]);
  });
});

describe('en qué tramo cae un valor', () => {
  it('cuenta los topes que alcanza', () => {
    expect([0, 2, 3.9, 4, 100].map((valor) => tramo(valor, [2, 4]))).toEqual([0, 1, 1, 2, 2]);
  });
});
