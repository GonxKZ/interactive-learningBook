import { describe, expect, it } from 'vitest';
import { explicar } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { revisarMesa } from '#aplicacion/laboratorio/revision.ts';
import { compararMenos, elegirOpcionDeAciertos } from './escenarios.ts';
import { mesaDeCache } from './mesa.ts';
import { motorDeCache } from './motor.ts';
import type { ConfiguracionDeMesaCache } from './motor.ts';
import { codigoDelPrograma, pasosDelPrograma } from './programas.ts';

describe('la mesa lab02/cache', () => {
  it('pasa el arnés completo del contrato en todas sus escenas', () => {
    expect(explicar(revisarMesa(mesaDeCache, { estados: 400 }))).toBe('');
  });

  it('incluye todas las escenas mínimas del volumen 1 y del volumen 6, terminando en libre', () => {
    const ids = mesaDeCache.escenarios.map(({ id }) => id);
    for (const esperada of [
      'partir-una-direccion',
      'por-filas-o-por-columnas',
      'cuatro-recorridos',
      'ocho-que-se-estorban',
      'el-salto-de-64',
      'tres-motivos-para-fallar',
      'escribir-sin-prisa',
      'por-bloques',
      'persecucion-de-punteros',
      'transponer-a-teselas',
      'libre',
    ]) {
      expect(ids).toContain(esperada);
    }
    expect(ids.at(-1)).toBe('libre');
  });

  it('distingue fallos de primera vez, capacidad y conflicto en tres-motivos-para-fallar', () => {
    const escena = mesaDeCache.escenarios.find(({ id }) => id === 'tres-motivos-para-fallar');
    expect(escena).toBeDefined();
    if (escena === undefined) return;
    let estado = mesaDeCache.motor.iniciar(escena.configuracion);
    for (let paso = 0; paso < escena.horizonte; paso += 1) {
      const accion = mesaDeCache.motor.siguiente(estado);
      if (accion === null) break;
      estado = mesaDeCache.motor.reducir(estado, accion).estado;
    }
    const clases = estado.cache.niveles[0].cuentas.porClase;
    expect(clases['primera-vez']).toBeGreaterThan(0);
    expect(clases.conflicto).toBeGreaterThan(0);
    expect(clases.capacidad).toBeGreaterThan(0);
  });

  it('muestra menos escrituras en memoria con escritura diferida que con inmediata en escribir-sin-prisa', () => {
    const escena = mesaDeCache.escenarios.find(({ id }) => id === 'escribir-sin-prisa');
    expect(escena?.comparar).toBeDefined();
    if (escena?.comparar === undefined) return;
    const correr = (configuracion: ConfiguracionDeMesaCache) => {
      let estado = mesaDeCache.motor.iniciar(configuracion);
      for (let paso = 0; paso < escena.horizonte; paso += 1) {
        const accion = mesaDeCache.motor.siguiente(estado);
        if (accion === null) break;
        estado = mesaDeCache.motor.reducir(estado, accion).estado;
      }
      return estado.cache.cuentas.escriturasEnMemoria;
    };
    expect(correr(escena.configuracion)).toBeLessThan(correr(escena.comparar.configuracion));
  });

  it('acepta accesos inválidos, modificaciones y vaciado de caché limpia o sucia', () => {
    const libre = mesaDeCache.escenarios.at(-1);
    expect(libre).toBeDefined();
    if (libre === undefined) return;
    const inicial = motorDeCache.iniciar(libre.configuracion);
    const vaciadaLimpia = motorDeCache.reducir(inicial, { tipo: 'vaciar-cache' });
    expect(motorDeCache.narrar(vaciadaLimpia.sucesos[0] ?? { tipo: 'programa-terminado' }).texto).toContain(
      'sin líneas sucias',
    );
    const malo = motorDeCache.reducir(inicial, {
      tipo: 'acceder',
      acceso: { tipo: 'lectura', direccion: -4, bytes: 4 },
    });
    expect(malo.estado).toEqual(inicial);
    expect(malo.sucesos[0]?.tipo).toBe('acceso-invalido');
    const modificado = motorDeCache.reducir(inicial, {
      tipo: 'acceder',
      acceso: { tipo: 'modificacion', direccion: 0, bytes: 4 },
    });
    expect(motorDeCache.narrar(modificado.sucesos[0] ?? { tipo: 'programa-terminado' }).texto).toContain(
      'Modificación',
    );
    const vaciado = motorDeCache.reducir(modificado.estado, { tipo: 'vaciar-cache' });
    expect(vaciado.estado.cache.niveles[0].conjuntos.every((c) => c.vias.every((v) => v === null))).toBe(
      true,
    );
    expect(vaciado.estado.cache.cuentas.escriturasEnMemoria).toBe(1);
    expect(motorDeCache.narrar(vaciado.sucesos[0] ?? { tipo: 'programa-terminado' }).texto).toContain(
      '1 líneas sucias',
    );
  });

  it('cubre caché totalmente asociativa, inclusión, exclusividad, sin clasificar y piezas inexistentes', () => {
    const totalmenteAsociativa: ConfiguracionDeMesaCache = {
      cache: {
        niveles: [
          {
            nombre: 'L1d',
            bytes: 32,
            vias: 2,
            bytesPorLinea: 16,
            reemplazo: 'lru',
            escritura: 'diferida',
            reservaEnEscritura: true,
          },
          {
            nombre: 'L2',
            bytes: 32,
            vias: 2,
            bytesPorLinea: 16,
            reemplazo: 'lru',
            escritura: 'diferida',
            reservaEnEscritura: true,
            inclusion: 'inclusiva',
          },
        ],
        semilla: 1,
      },
      programa: { tipo: 'filas', filas: 1, columnas: 2, bytesPorElemento: 4, base: 0, escritura: true },
      tamanoMemoria: 128,
      latencias: [4, 14, 100],
    };
    let estado = motorDeCache.iniciar(totalmenteAsociativa);
    expect(motorDeCache.examinar(estado, 'direccion/indice')?.explicacion).toContain('totalmente asociativa');
    expect(motorDeCache.examinar(estado, 'no-existe')).toBeNull();
    expect(motorDeCache.examinar(estado, 'direccion/no-existe')).toBeNull();
    expect(motorDeCache.examinar(estado, 'nivel-9')).toBeNull();
    expect(motorDeCache.examinar(estado, 'nivel-0/conjunto-9')).toBeNull();
    expect(motorDeCache.examinar(estado, 'nivel-0/conjunto-0/via-9')).toBeNull();
    expect(motorDeCache.examinar(estado, 'nivel-0/otro')).toBeNull();

    // Provoca fallo por inclusión en L1d: L2 expulsa 0 mientras L1d la usó más recientemente.
    for (const dir of [0x00, 0x10, 0x00, 0x20, 0x00]) {
      const tras = motorDeCache.reducir(estado, {
        tipo: 'acceder',
        acceso: { tipo: 'lectura', direccion: dir, bytes: 4 },
      });
      estado = tras.estado;
      if (dir === 0x00 && estado.cache.cuentas.accesos === 5) {
        expect(motorDeCache.narrar(tras.sucesos[0] ?? { tipo: 'programa-terminado' }).texto).toContain(
          'inclusión',
        );
      }
    }
    for (const invariante of motorDeCache.invariantes) expect(invariante.seCumple(estado)).toBe(true);

    // Jerarquía exclusiva sin clasificar.
    const exclusiva: ConfiguracionDeMesaCache = {
      ...totalmenteAsociativa,
      cache: {
        niveles: [
          { ...totalmenteAsociativa.cache.niveles[0], bytes: 16, vias: 1 },
          {
            ...totalmenteAsociativa.cache.niveles[0],
            nombre: 'L2',
            bytes: 32,
            vias: 2,
            inclusion: 'exclusiva',
          },
        ],
        semilla: 1,
        clasificar: false,
      },
      programa: { tipo: 'columnas', filas: 1, columnas: 2, bytesPorElemento: 4, base: 0, escritura: true },
    };
    let estEx = motorDeCache.iniciar(exclusiva);
    for (const dir of [0x00, 0x10, 0x00]) {
      const tras = motorDeCache.reducir(estEx, {
        tipo: 'acceder',
        acceso: { tipo: 'lectura', direccion: dir, bytes: 4 },
      });
      estEx = tras.estado;
    }
    expect(
      motorDeCache.narrar({
        tipo: 'acceso',
        acceso: { tipo: 'lectura', direccion: 0, bytes: 4 },
        etiquetaPrograma: 'test',
        conjunto: 0,
        etiqueta: 0,
        desplazamiento: 0,
        fallo: true,
        clase: null,
        procedencia: 1,
        ciclosDelPaso: 14,
        piezas: [],
      }).texto,
    ).toContain('sin clasificar');
    for (const invariante of motorDeCache.invariantes) expect(invariante.seCumple(estEx)).toBe(true);
    expect(codigoDelPrograma(totalmenteAsociativa.programa)[2]).toContain('=');
    expect(codigoDelPrograma(exclusiva.programa)[2]).toContain('=');
    expect(pasosDelPrograma(exclusiva.programa).length).toBe(2);
  });

  it('detecta estados corruptos en los invariantes y cubre los auxiliares de predicción', () => {
    expect(compararMenos(1, 2)).toBe(0);
    expect(compararMenos(3, 2)).toBe(1);
    expect(compararMenos(2, 2)).toBe(2);
    expect(elegirOpcionDeAciertos(0)).toBe(0);
    expect(elegirOpcionDeAciertos(1)).toBe(1);
    expect(elegirOpcionDeAciertos(3)).toBe(2);
    expect(elegirOpcionDeAciertos(5)).toBe(3);

    const escena = mesaDeCache.escenarios[0];
    const inicial = motorDeCache.iniciar(escena.configuracion);
    expect(motorDeCache.invariantes[0]?.seCumple({ ...inicial, pasoPrograma: -1 })).toBe(false);
  });
});
