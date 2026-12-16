import { describe, expect, it } from 'vitest';
import { explicar } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { revisarMesa } from '#aplicacion/laboratorio/revision.ts';
import { compararMenos, siSeCumple } from './escenarios.ts';
import { mesaDeCoherencia } from './mesa.ts';
import { cumpleDirectorio, cumpleSWMR, cumpleValorDeDatos, motorDeCoherencia } from './motor.ts';
import type { ConfiguracionDeCoherencia } from './motor.ts';
import { TABLA_ESPIONAJE, TABLA_LOCAL } from './tabla.ts';

describe('la mesa lab02/coherencia', () => {
  it('pasa el arnés completo del contrato en todas sus escenas', () => {
    expect(explicar(revisarMesa(mesaDeCoherencia, { estados: 400 }))).toBe('');
  });

  it('incluye todas las escenas mínimas del volumen 1 y del volumen 6, terminando en libre', () => {
    const ids = mesaDeCoherencia.escenarios.map(({ id }) => id);
    for (const esperada of [
      'dos-lectores',
      'alguien-escribe',
      'sin-avisar-a-nadie',
      'dos-contadores-una-linea',
      'dos-contadores-dos-lineas',
      'falso-compartir-mesi',
      'el-que-tiene-el-dato',
      'muchos-nucleos',
      'libre',
    ]) {
      expect(ids).toContain(esperada);
    }
    expect(ids.at(-1)).toBe('libre');
  });

  it('expone la tabla de transiciones para los cuatro protocolos', () => {
    expect(TABLA_LOCAL.mesi.E.escribir.siguiente).toBe('M');
    expect(TABLA_LOCAL.mesi.E.escribir.mensaje).toBeNull();
    expect(TABLA_LOCAL.msi.S.escribir.mensaje).toBe('GetM');
    expect(TABLA_ESPIONAJE.moesi.M.GetS.siguiente).toBe('O');
    expect(TABLA_ESPIONAJE.moesi.M.GetS.escribeMemoria).toBe(false);
    expect(TABLA_ESPIONAJE.mesi.M.GetS.siguiente).toBe('S');
    expect(TABLA_ESPIONAJE.mesi.M.GetS.escribeMemoria).toBe(true);
  });

  it('ahorra un mensaje de bus en sin-avisar-a-nadie con MESI frente a MSI', () => {
    const escena = mesaDeCoherencia.escenarios.find(({ id }) => id === 'sin-avisar-a-nadie');
    expect(escena?.comparar).toBeDefined();
    if (escena?.comparar === undefined) return;
    const correr = (configuracion: typeof escena.configuracion) => {
      let estado = motorDeCoherencia.iniciar(configuracion);
      for (let i = 0; i < escena.horizonte; i += 1) {
        const accion = motorDeCoherencia.siguiente(estado);
        if (accion === null) break;
        estado = motorDeCoherencia.reducir(estado, accion).estado;
      }
      return estado;
    };
    const mesi = correr(escena.configuracion);
    const msi = correr(escena.comparar.configuracion);
    expect(mesi.cuentas.transicionesSilenciosas).toBe(1);
    expect(mesi.cuentas.mensajesEnRed).toBeLessThan(msi.cuentas.mensajesEnRed);
  });

  it('evita escrituras en memoria con MOESI frente a MESI en el-que-tiene-el-dato', () => {
    const escena = mesaDeCoherencia.escenarios.find(({ id }) => id === 'el-que-tiene-el-dato');
    expect(escena?.comparar).toBeDefined();
    if (escena?.comparar === undefined) return;
    const correr = (configuracion: typeof escena.configuracion) => {
      let estado = motorDeCoherencia.iniciar(configuracion);
      for (let i = 0; i < escena.horizonte; i += 1) {
        const accion = motorDeCoherencia.siguiente(estado);
        if (accion === null) break;
        estado = motorDeCoherencia.reducir(estado, accion).estado;
      }
      return estado;
    };
    const moesi = correr(escena.configuracion);
    const mesi = correr(escena.comparar.configuracion);
    expect(moesi.cuentas.escriturasEnMemoria).toBe(0);
    expect(mesi.cuentas.escriturasEnMemoria).toBe(1);
    expect(moesi.caches[0]?.[0]?.estado).toBe('O');
  });

  it('elimina las invalidaciones al separar los contadores en líneas distintas', () => {
    const escena = mesaDeCoherencia.escenarios.find(({ id }) => id === 'dos-contadores-una-linea');
    expect(escena?.comparar).toBeDefined();
    if (escena?.comparar === undefined) return;
    const correr = (configuracion: typeof escena.configuracion) => {
      let estado = motorDeCoherencia.iniciar(configuracion);
      for (let i = 0; i < escena.horizonte; i += 1) {
        const accion = motorDeCoherencia.siguiente(estado);
        if (accion === null) break;
        estado = motorDeCoherencia.reducir(estado, accion).estado;
      }
      return estado;
    };
    const juntas = correr(escena.configuracion);
    const separadas = correr(escena.comparar.configuracion);
    expect(juntas.cuentas.invalidaciones).toBeGreaterThan(0);
    expect(separadas.cuentas.invalidaciones).toBe(0);
  });

  it('cubre todas las transiciones del directorio (Fwd-GetS, Fwd-GetM, Inv desde I, PutS, PutM) y expulsiones MOESI', () => {
    const configDir: ConfiguracionDeCoherencia = {
      protocolo: 'directorio',
      nucleos: 3,
      lineas: 1,
      rotulosPalabras: [['a', 'b']],
      guion: [
        { nucleo: 0, tipo: 'escribir', linea: 0, palabra: 0, valor: 10 },
        { nucleo: 1, tipo: 'leer', linea: 0, palabra: 0, valor: 0 },
        { nucleo: 2, tipo: 'escribir', linea: 0, palabra: 1, valor: 20 },
        { nucleo: 0, tipo: 'escribir', linea: 0, palabra: 0, valor: 30 },
        { nucleo: 0, tipo: 'expulsar', linea: 0, palabra: 0, valor: 0 },
        { nucleo: 1, tipo: 'leer', linea: 0, palabra: 0, valor: 0 },
        { nucleo: 2, tipo: 'leer', linea: 0, palabra: 0, valor: 0 },
        { nucleo: 1, tipo: 'expulsar', linea: 0, palabra: 0, valor: 0 },
        { nucleo: 1, tipo: 'expulsar', linea: 0, palabra: 0, valor: 0 },
      ],
    };
    let est = motorDeCoherencia.iniciar(configDir);
    for (const _paso of configDir.guion) {
      const accion = motorDeCoherencia.siguiente(est);
      expect(accion).not.toBeNull();
      if (accion === null) break;
      expect(motorDeCoherencia.describir(accion, est)).not.toBe('');
      const tras = motorDeCoherencia.reducir(est, accion);
      est = tras.estado;
      for (const inv of motorDeCoherencia.invariantes) expect(inv.seCumple(est)).toBe(true);
    }
    expect(est.memoria[0]).toEqual([30, 20]);
    expect(est.directorio[0]).toEqual({ estado: 'S', dueno: null, compartidores: [2] });
    // Directorio: expulsar desde E (sin sucio) y terminar guion.
    est = motorDeCoherencia.reducir(est, {
      tipo: 'operar',
      nucleo: 2,
      operacion: 'expulsar',
      linea: 0,
      palabra: 0,
      valor: 0,
    }).estado;
    expect(est.directorio[0]).toEqual({ estado: 'I', dueno: null, compartidores: [] });
    est = motorDeCoherencia.reducir(est, {
      tipo: 'operar',
      nucleo: 0,
      operacion: 'leer',
      linea: 0,
      palabra: 0,
      valor: 0,
    }).estado;
    expect(est.caches[0]?.[0]?.estado).toBe('E');
    est = motorDeCoherencia.reducir(est, {
      tipo: 'operar',
      nucleo: 0,
      operacion: 'expulsar',
      linea: 0,
      palabra: 0,
      valor: 0,
    }).estado;
    expect(est.caches[0]?.[0]?.estado).toBe('I');
    expect(motorDeCoherencia.reducir(est, { tipo: 'ejecutar-guion' }).sucesos[0]?.tipo).toBe(
      'guion-terminado',
    );
    expect(motorDeCoherencia.describir({ tipo: 'ejecutar-guion' }, est)).toBe('El guion ya ha terminado');

    // MOESI: pasar a O, luego expulsar O (vuelca a memoria) y otra lectura desde O.
    const configMoesi: ConfiguracionDeCoherencia = {
      protocolo: 'moesi',
      nucleos: 2,
      lineas: 1,
      rotulosPalabras: [['a', 'b']],
      guion: [],
    };
    let estM = motorDeCoherencia.iniciar(configMoesi);
    for (const op of [
      { nucleo: 0, operacion: 'escribir' as const, valor: 5 },
      { nucleo: 1, operacion: 'leer' as const, valor: 0 },
      { nucleo: 0, operacion: 'expulsar' as const, valor: 0 },
    ]) {
      estM = motorDeCoherencia.reducir(estM, {
        tipo: 'operar',
        nucleo: op.nucleo,
        operacion: op.operacion,
        linea: 0,
        palabra: 0,
        valor: op.valor,
      }).estado;
    }
    expect(estM.memoria[0]).toEqual([5, 0]);
    expect(estM.cuentas.escriturasEnMemoria).toBe(1);
    for (const inv of motorDeCoherencia.invariantes) expect(inv.seCumple(estM)).toBe(true);
  });

  it('detecta operaciones fuera de rango, piezas desconocidas y estados corruptos', () => {
    const escena = mesaDeCoherencia.escenarios[0];
    const inicial = motorDeCoherencia.iniciar(escena.configuracion);
    for (const mala of [
      { nucleo: 9, linea: 0, palabra: 0 },
      { nucleo: 0, linea: 9, palabra: 0 },
      { nucleo: 0, linea: 0, palabra: 2 },
    ]) {
      const res = motorDeCoherencia.reducir(inicial, {
        tipo: 'operar',
        ...mala,
        operacion: 'leer',
        valor: 0,
      });
      expect(res.estado).toEqual(inicial);
      expect(res.sucesos[0]?.tipo).toBe('operacion-invalida');
    }
    expect(motorDeCoherencia.examinar(inicial, 'otra')).toBeNull();
    expect(motorDeCoherencia.examinar(inicial, 'memoria/linea-9')).toBeNull();
    expect(motorDeCoherencia.examinar(inicial, 'nucleo-9')).toBeNull();
    expect(motorDeCoherencia.examinar(inicial, 'nucleo-0/linea-9')).toBeNull();
    expect(motorDeCoherencia.examinar(inicial, 'nucleo-0/linea-0/palabra-9')).toBeNull();

    // Invariantes detectan corrupción de SWMR, valor de datos y directorio.
    const dosM = {
      ...inicial,
      caches: [
        [{ estado: 'M' as const, palabras: [1, 0] as const }],
        [{ estado: 'M' as const, palabras: [1, 0] as const }],
      ],
    };
    expect(cumpleSWMR(dosM)).toBe(false);
    const mYS = {
      ...inicial,
      caches: [
        [{ estado: 'M' as const, palabras: [1, 0] as const }],
        [{ estado: 'S' as const, palabras: [1, 0] as const }],
      ],
    };
    expect(cumpleSWMR(mYS)).toBe(false);
    const datoViejo = {
      ...inicial,
      ultimoEscrito: [[9, 0] as const],
      caches: [
        [{ estado: 'S' as const, palabras: [0, 0] as const }],
        [{ estado: 'I' as const, palabras: [0, 0] as const }],
      ],
    };
    expect(cumpleValorDeDatos(datoViejo)).toBe(false);
    expect(cumpleValorDeDatos({ ...inicial, ultimoEscrito: [[9, 0] as const] })).toBe(false);
    expect(
      cumpleDirectorio({
        ...inicial,
        directorio: [{ estado: 'S', dueno: null, compartidores: [0] }],
      }),
    ).toBe(false);
    expect(
      cumpleDirectorio({
        ...inicial,
        caches: [
          [{ estado: 'S' as const, palabras: [0, 0] as const }],
          [{ estado: 'I' as const, palabras: [0, 0] as const }],
        ],
        directorio: [{ estado: 'S', dueno: null, compartidores: [1] }],
      }),
    ).toBe(false);
    expect(compararMenos(1, 2)).toBe(0);
    expect(compararMenos(3, 2)).toBe(1);
    expect(compararMenos(2, 2)).toBe(2);
    expect(siSeCumple(true)).toBe(0);
    expect(siSeCumple(false)).toBe(1);
  });
});
