import { describe, expect, it } from 'vitest';
import { avanzarPasos, crearEstadoInicial, huellaCanonico } from './modelo.ts';
import {
  avanzarConClases,
  avanzarConClasesPasos,
  avanzarConClasesPorClase,
  CLASES_BASE,
  CLASES_EXTENDIDAS,
  crearEstadoConClases,
  huellaConClases,
  REGLAS_DE_CLASE,
  volcarCanonicoConClases,
  type ReglaDeClase,
} from './clases.ts';

describe('extensión opcional de clases para lab10', () => {
  it('expone las tres clases de pecera (chispa, humo, metralla) y la cuarta clase extensible (brasa)', () => {
    expect(CLASES_BASE).toEqual(['chispa', 'humo', 'metralla']);
    expect(CLASES_EXTENDIDAS).toEqual(['chispa', 'humo', 'metralla', 'brasa']);
    expect(REGLAS_DE_CLASE.chispa.gravedad).toBe(1);
    expect(REGLAS_DE_CLASE.humo.gravedad).toBe(-0.5);
    expect(REGLAS_DE_CLASE.metralla.gravedad).toBe(4);
    expect(REGLAS_DE_CLASE.brasa.gravedad).toBe(0.25);
  });

  it('cuando todas las partículas son chispa con fuerzas activas, coincide bit a bit con el modelo P base', () => {
    const base = avanzarPasos(crearEstadoInicial(32, 2026), 10);
    const extendido = avanzarConClasesPasos(
      crearEstadoConClases({
        cuantas: 32,
        semilla: 2026,
        clasesActivas: ['chispa'],
        conFuerzas: true,
      }),
      10,
    );
    expect(huellaConClases(extendido.particulas)).toBe(huellaCanonico(base.particulas));
  });

  it('el campo frío no leído en el paso no altera ningún bit de x, y, vx, vy ni el SHA-256', () => {
    const sinFrio = avanzarConClasesPasos(
      crearEstadoConClases({ cuantas: 24, semilla: 77, bytesFriosExtra: 0 }),
      5,
    );
    const conFrioGrande = avanzarConClasesPasos(
      crearEstadoConClases({ cuantas: 24, semilla: 77, bytesFriosExtra: 128 }),
      5,
    );
    expect(huellaConClases(conFrioGrande.particulas)).toBe(huellaConClases(sinFrio.particulas));
    expect(conFrioGrande.particulas[0]?.frio.bytesExtra).toBe(128);
  });

  it('cada clase produce un comportamiento físico distinto (humo sube, metralla cae deprisa)', () => {
    const humo = crearEstadoConClases({
      cuantas: 4,
      semilla: 10,
      clasesActivas: ['humo'],
      conFuerzas: false,
    });
    const metralla = crearEstadoConClases({
      cuantas: 4,
      semilla: 10,
      clasesActivas: ['metralla'],
      conFuerzas: false,
    });
    const humoDespues = avanzarConClasesPasos(humo, 20);
    const metrallaDespues = avanzarConClasesPasos(metralla, 20);
    expect(huellaConClases(humoDespues.particulas)).not.toBe(huellaConClases(metrallaDespues.particulas));
    // El volcado canónico tiene exactamente una línea por partícula, igual que el modelo base.
    expect(volcarCanonicoConClases(humoDespues.particulas).trim().split('\n')).toHaveLength(4);
  });

  it('admite registrar una cuarta clase propia sin alterar las tres base', () => {
    const hielo: ReglaDeClase = {
      id: 'hielo',
      nombre: 'Hielo',
      descripcion: 'Resbala casi sin arrastre y rebota con poca pérdida',
      gravedad: 0.5,
      arrastre: 1,
      restitucion: 0.875,
      escalaFuerza: 0.5,
      bytesEstadoPropio: 8,
    };
    const estado = crearEstadoConClases({
      cuantas: 12,
      semilla: 2026,
      clasesActivas: ['chispa', 'humo', 'metralla', 'hielo'],
      reglas: { ...REGLAS_DE_CLASE, hielo },
      conFuerzas: false,
    });
    const paso1 = avanzarConClases(estado);
    expect(paso1.particulas.filter((p) => p.clase === 'hielo')).toHaveLength(3);
    expect(huellaConClases(paso1.particulas)).toHaveLength(64);
  });

  it('agrupar por clase (SoA/ECS) da la misma huella SHA-256 que el paso intercalado (OOP/vtable/variant)', () => {
    const inicial = crearEstadoConClases({
      cuantas: 36,
      semilla: 2026,
      clasesActivas: ['chispa', 'humo', 'metralla', 'brasa'],
      conFuerzas: false,
    });
    const intercalado = avanzarConClasesPasos(inicial, 8);
    let porClase = inicial;
    for (let k = 0; k < 8; k += 1) porClase = avanzarConClasesPorClase(porClase);
    expect(huellaConClases(porClase.particulas)).toBe(huellaConClases(intercalado.particulas));
  });

  it('coincide en SHA-256 con la cabecera C++ `clases_lab10.hpp` en los modos con y sin fuerzas', () => {
    const sinFuerzas = avanzarConClasesPasos(
      crearEstadoConClases({
        cuantas: 36,
        semilla: 2026,
        clasesActivas: ['chispa', 'humo', 'metralla', 'brasa'],
        conFuerzas: false,
      }),
      20,
    );
    const conFuerzas = avanzarConClasesPasos(
      crearEstadoConClases({
        cuantas: 36,
        semilla: 2026,
        clasesActivas: ['chispa', 'humo', 'metralla', 'brasa'],
        conFuerzas: true,
      }),
      20,
    );
    expect(huellaConClases(sinFuerzas.particulas)).toBe(
      'd49b4a5259027d2c84fdc7deca5ce5b5d4c1edad1f1f67d26ae72f94f4158121',
    );
    expect(huellaConClases(conFuerzas.particulas)).toBe(
      'dd778382a79d55d8382e78885ad947923c5ffca83f57676d8e913ea0908016a3',
    );
  });

  it('rechaza clases vacías, clases desconocidas, bytes fríos negativos o pasos inválidos', () => {
    expect(() => crearEstadoConClases({ cuantas: 4, semilla: 0, clasesActivas: [] })).toThrow(RangeError);
    expect(() => crearEstadoConClases({ cuantas: 4, semilla: 0, clasesActivas: ['desconocida'] })).toThrow(
      RangeError,
    );
    expect(() => crearEstadoConClases({ cuantas: 4, semilla: 0, bytesFriosExtra: -4 })).toThrow(RangeError);
    const e = crearEstadoConClases({ cuantas: 4, semilla: 0 });
    expect(() => avanzarConClasesPasos(e, -1)).toThrow(RangeError);
  });
});
