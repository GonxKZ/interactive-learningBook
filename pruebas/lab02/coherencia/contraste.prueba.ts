/**
 * Contrastes de `lab02/coherencia`:
 * 1. Exploración exhaustiva de TODOS los estados alcanzables con 3 núcleos y 2 líneas para los
 *    cuatro protocolos (MSI, MESI, MOESI y directorio), verificando los invariantes SWMR,
 *    valor de los datos y coherencia del directorio en cada estado.
 * 2. Contraste celda a celda de la tabla de transiciones frente a Nagarajan, Sorin, Hill y Wood
 *    (2020), *A Primer on Memory Consistency and Cache Coherence* (2.ª ed., caps. 7 y 8).
 * 3. Contraste con la medición real de compartición falsa en el anfitrión (`resultados.json`).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mesaDeCoherencia } from '#dominio/laboratorios/lab02/coherencia/mesa.ts';
import {
  cumpleDirectorio,
  cumpleSWMR,
  cumpleValorDeDatos,
  motorDeCoherencia,
} from '#dominio/laboratorios/lab02/coherencia/motor.ts';
import type {
  ConfiguracionDeCoherencia,
  EstadoDeCoherencia,
} from '#dominio/laboratorios/lab02/coherencia/motor.ts';
import { TABLA_ESPIONAJE, TABLA_LOCAL } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import type { Protocolo } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));

const esquemaMedida = z.object({
  compilador: z.string(),
  cpu: z.string(),
  nucleosFijados: z.tuple([z.number().int(), z.number().int()]),
  iteracionesPorHilo: z.number().int().positive(),
  rondas: z.array(z.object({ juntosMs: z.number().positive(), separadosMs: z.number().positive() })).min(1),
  medianaJuntosMs: z.number().positive(),
  medianaSeparadosMs: z.number().positive(),
  factorReal: z.number().positive(),
  modelo: z.object({
    escena: z.string(),
    mismaLinea: z.object({
      transferencias: z.number().int().nonnegative(),
      invalidaciones: z.number().int().nonnegative(),
      ciclos: z.number().int().positive(),
    }),
    lineasDistintas: z.object({
      transferencias: z.number().int().nonnegative(),
      invalidaciones: z.number().int().nonnegative(),
      ciclos: z.number().int().positive(),
    }),
    proporcionTransferencias: z.number().positive(),
    proporcionCiclos: z.number().positive(),
  }),
});

/**
 * Clave canónica del espacio de estados de coherencia: estados por (núcleo, línea), si la memoria
 * está al día en cada línea y las entradas del directorio. Los valores de datos se acotan a 0 o 1
 * para cerrar el espacio de estados manteniendo intactas las relaciones de coherencia.
 */
function claveDeCoherencia(estado: EstadoDeCoherencia): string {
  const caches = estado.caches
    .map((fila) =>
      fila
        .map((copia, l) => {
          const ref = estado.ultimoEscrito[l] ?? [0, 0];
          const coincide = copia.palabras[0] === ref[0] && copia.palabras[1] === ref[1] ? '1' : '0';
          return `${copia.estado}${copia.estado === 'I' ? '-' : coincide}`;
        })
        .join(','),
    )
    .join('|');
  const mem = estado.memoria
    .map((palabras, l) => {
      const ref = estado.ultimoEscrito[l] ?? [0, 0];
      return palabras[0] === ref[0] && palabras[1] === ref[1] ? '1' : '0';
    })
    .join('');
  const dir = estado.directorio
    .map((d) => `${d.estado}:${d.dueno ?? '-'}:${d.compartidores.join(',')}`)
    .join(';');
  return `${caches}#${mem}#${dir}`;
}

function explorarTodo(protocolo: Protocolo): { readonly estados: number; readonly transiciones: number } {
  const configuracion: ConfiguracionDeCoherencia = {
    protocolo,
    nucleos: 3,
    lineas: 2,
    rotulosPalabras: [
      ['a', 'b'],
      ['c', 'd'],
    ],
    guion: [],
  };
  const inicial = motorDeCoherencia.iniciar(configuracion);
  const vistos = new Set<string>([claveDeCoherencia(inicial)]);
  const cola: EstadoDeCoherencia[] = [inicial];
  let transiciones = 0;

  for (let actual = cola.shift(); actual !== undefined; actual = cola.shift()) {
    expect(cumpleSWMR(actual)).toBe(true);
    expect(cumpleValorDeDatos(actual)).toBe(true);
    expect(cumpleDirectorio(actual)).toBe(true);

    for (let nucleo = 0; nucleo < 3; nucleo += 1) {
      for (let linea = 0; linea < 2; linea += 1) {
        const valorSiguiente = ((actual.ultimoEscrito[linea]?.[0] ?? 0) + 1) % 2;
        const acciones = [
          { tipo: 'operar' as const, nucleo, operacion: 'leer' as const, linea, palabra: 0, valor: 0 },
          {
            tipo: 'operar' as const,
            nucleo,
            operacion: 'escribir' as const,
            linea,
            palabra: 0,
            valor: valorSiguiente,
          },
          { tipo: 'operar' as const, nucleo, operacion: 'expulsar' as const, linea, palabra: 0, valor: 0 },
        ];
        for (const accion of acciones) {
          const { estado: siguiente } = motorDeCoherencia.reducir(actual, accion);
          transiciones += 1;
          expect(cumpleSWMR(siguiente)).toBe(true);
          expect(cumpleValorDeDatos(siguiente)).toBe(true);
          expect(cumpleDirectorio(siguiente)).toBe(true);
          const clave = claveDeCoherencia(siguiente);
          if (!vistos.has(clave)) {
            vistos.add(clave);
            cola.push(siguiente);
          }
        }
      }
    }
  }
  return { estados: vistos.size, transiciones };
}

describe('contraste exhaustivo de coherencia (3 núcleos y 2 líneas)', () => {
  // Exactamente (estados por línea)^2: MSI 14²=196, MESI 17²=289, MOESI 41²=1681, directorio 17²=289.
  const estadosExactos: Readonly<Record<Protocolo, number>> = {
    msi: 196,
    mesi: 289,
    moesi: 1681,
    directorio: 289,
  };

  for (const protocolo of ['msi', 'mesi', 'moesi', 'directorio'] as const) {
    it(`cumple SWMR, valor de datos y directorio en los ${estadosExactos[protocolo]} estados alcanzables de ${protocolo}`, () => {
      const { estados, transiciones } = explorarTodo(protocolo);
      expect(estados).toBe(estadosExactos[protocolo]);
      expect(transiciones).toBe(estados * 3 * 2 * 3);
    });
  }
});

describe('contraste de tablas contra Nagarajan, Sorin, Hill y Wood (2020)', () => {
  it('reproduce MSI (tabla 7.5), MESI (tabla 7.11), MOESI (tabla 7.14) y directorio (fig. 8.3)', () => {
    // MSI (Tabla 7.5): I+Load->GetS/S, S+Store->GetM/M, M+OtherGetS->S+writeback, M+OtherGetM->I.
    expect(TABLA_LOCAL.msi.I.leer).toMatchObject({ siguiente: 'S', mensaje: 'GetS' });
    expect(TABLA_LOCAL.msi.S.escribir).toMatchObject({ siguiente: 'M', mensaje: 'GetM' });
    expect(TABLA_ESPIONAJE.msi.M.GetS).toMatchObject({
      siguiente: 'S',
      entregaDato: true,
      escribeMemoria: true,
    });
    expect(TABLA_ESPIONAJE.msi.M.GetM).toMatchObject({
      siguiente: 'I',
      entregaDato: true,
      invalida: true,
    });

    // MESI (Fig. 7.4 / Tabla 7.11): I+Load(solo)->E, E+Store->M silencioso, E+OtherGetS->S sin volcar.
    expect(TABLA_LOCAL.mesi.I.leer).toMatchObject({ siguiente: 'S', siguienteSiSolo: 'E', mensaje: 'GetS' });
    expect(TABLA_LOCAL.mesi.E.escribir).toMatchObject({ siguiente: 'M', mensaje: null, silenciosa: true });
    expect(TABLA_ESPIONAJE.mesi.E.GetS).toMatchObject({
      siguiente: 'S',
      entregaDato: true,
      escribeMemoria: false,
    });

    // MOESI (Fig. 7.6 / Tabla 7.14): M+OtherGetS->O sin volcar, O+OtherGetS->O, O+Store->GetM/M, O+PutM->vuelca.
    expect(TABLA_ESPIONAJE.moesi.M.GetS).toMatchObject({
      siguiente: 'O',
      entregaDato: true,
      escribeMemoria: false,
    });
    expect(TABLA_ESPIONAJE.moesi.O.GetS).toMatchObject({
      siguiente: 'O',
      entregaDato: true,
      escribeMemoria: false,
    });
    expect(TABLA_LOCAL.moesi.O.escribir).toMatchObject({ siguiente: 'M', mensaje: 'GetM' });
    expect(TABLA_LOCAL.moesi.O.expulsar).toMatchObject({
      siguiente: 'I',
      mensaje: 'PutM',
      escribeMemoria: true,
    });

    // Directorio (Fig. 8.3): S+Replacement emite PutS explícito.
    expect(TABLA_LOCAL.directorio.S.expulsar).toMatchObject({ siguiente: 'I', mensaje: 'PutS' });
  });
});

describe('contraste con la medición real de compartición falsa en la máquina', () => {
  const datos = esquemaMedida.parse(JSON.parse(readFileSync(join(CARPETA, 'resultados.json'), 'utf8')));

  it('reproduce la proporción de transferencias del modelo y coincide en sentido con el hardware', () => {
    const escena = mesaDeCoherencia.escenarios.find(({ id }) => id === 'falso-compartir-mesi');
    expect(escena?.comparar).toBeDefined();
    if (escena?.comparar === undefined) return;
    const correr = (configuracion: ConfiguracionDeCoherencia) => {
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
    expect(juntas.cuentas.transferenciasDeLinea).toBe(datos.modelo.mismaLinea.transferencias);
    expect(separadas.cuentas.transferenciasDeLinea).toBe(datos.modelo.lineasDistintas.transferencias);
    expect(juntas.cuentas.invalidaciones).toBe(datos.modelo.mismaLinea.invalidaciones);
    expect(separadas.cuentas.invalidaciones).toBe(0);
    // Tanto en hardware real como en el modelo, la compartición falsa penaliza de forma clara.
    expect(datos.factorReal).toBeGreaterThan(1.5);
    expect(datos.modelo.proporcionTransferencias).toBeGreaterThan(2);
  });
});
