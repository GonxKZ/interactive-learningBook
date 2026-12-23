import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { mesaDeErrores } from '#dominio/laboratorios/lab04/errores/mesa.ts';
import type {
  ConfiguracionDeErrores,
  EstadoDeErrores,
  SucesoDeErrores,
} from '#dominio/laboratorios/lab04/errores/motor.ts';
import { examinarPieza } from '#dominio/laboratorios/lab04/errores/piezas.ts';
import { escribirEnC } from '#dominio/laboratorios/lab04/errores/programa.ts';
import type { Instruccion } from '#dominio/laboratorios/lab04/errores/programa.ts';
import { FILA, altosDe, dibujar, enTramos } from './geometria.ts';
import type { PuestoDibujado } from './geometria.ts';
import { ajustesDeErrores, lineasPosibles, viajesDe } from './gestos.ts';
import { LINEAS_COMO_MUCHO, leerPrograma } from './leer.ts';
import type { Byte } from './trozos.ts';

const { motor, escenarios } = mesaDeErrores;

const TODAS: readonly (readonly [string, ConfiguracionDeErrores])[] = escenarios.flatMap(
  ({ id, configuracion, comparar }) => [
    [id, configuracion] as const,
    ...(comparar === undefined ? [] : [[`${id}, la otra historia`, comparar.configuracion] as const]),
  ],
);

interface Paso {
  readonly estado: EstadoDeErrores;
  readonly anterior: EstadoDeErrores | null;
  readonly sucesos: readonly SucesoDeErrores[];
}

function historia(configuracion: ConfiguracionDeErrores): readonly Paso[] {
  const pasos: Paso[] = [{ estado: motor.iniciar(configuracion), anterior: null, sucesos: [] }];
  for (;;) {
    const anterior = pasos.at(-1)?.estado;
    const accion = anterior === undefined ? null : motor.siguiente(anterior);
    if (anterior === undefined || accion === null) return pasos;
    pasos.push({ ...motor.reducir(anterior, accion), anterior });
  }
}

const dibujados = (estado: EstadoDeErrores): readonly PuestoDibujado[] =>
  estado.puestos.map((puesto) => dibujar(estado, puesto));

const escena = (id: string): ConfiguracionDeErrores => {
  const suya = TODAS.find(([nombre]) => nombre === id)?.[1];
  if (suya === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return suya;
};

/** El estado después de unas cuantas líneas. */
const tras = (configuracion: ConfiguracionDeErrores, lineas: number): EstadoDeErrores => {
  const estado = historia(configuracion)[lineas]?.estado;
  if (estado === undefined) throw new Error(`No se llega a la línea ${String(lineas)}`);
  return estado;
};

const unPuesto = (configuracion: ConfiguracionDeErrores, lineas: number): PuestoDibujado => {
  const [puesto] = dibujados(tras(configuracion, lineas));
  if (puesto === undefined) throw new Error('No hay ninguna protección');
  return puesto;
};

describe('la memoria de cada protección', () => {
  it.each(TODAS)('en «%s» nada se pisa y todo cabe en su alto', (_, configuracion) => {
    for (const { estado } of historia(configuracion)) {
      for (const { trozos, variables, debajo, alto } of dibujados(estado)) {
        const cajas = [
          ...trozos.map(({ y, alto: suyo }) => ({ y, hasta: y + suyo })),
          ...debajo.map(({ y }) => ({ y, hasta: y + FILA })),
        ];
        for (const [i, { y }] of cajas.entries()) expect(y).toBeGreaterThanOrEqual(cajas[i - 1]?.hasta ?? 0);
        for (const [i, { y }] of variables.entries())
          expect(y).toBeGreaterThanOrEqual((variables[i - 1]?.y ?? -FILA) + FILA);
        expect(
          Math.max(...cajas.map(({ hasta }) => hasta), ...variables.map(({ y }) => y + FILA)),
        ).toBeLessThanOrEqual(alto);
      }
    }
  });

  it.each(TODAS)('en «%s» el alto de la lámina sirve para todos sus pasos', (_, configuracion) => {
    const { programa, memoria } = altosDe(configuracion);
    const pasos = historia(configuracion);
    const ocupa = pasos.map(({ estado }) => dibujados(estado).reduce((suma, { alto }) => suma + alto, 0));
    expect(memoria).toBeGreaterThan(Math.max(...ocupa));
    expect(programa).toBeGreaterThanOrEqual(configuracion.programa.length * FILA);
    expect(altosDe(configuracion)).toBe(altosDe(configuracion));
  });

  it.each(TODAS)('en «%s» los tramos de una fila son sus ocho bytes, en orden', (_, configuracion) => {
    let antes = new Map<string, readonly Byte[]>();
    for (const { estado } of historia(configuracion)) {
      const filas = dibujados(estado).flatMap(({ trozos }) => trozos.flatMap((trozo) => trozo.filas));
      for (const { id, bytes } of filas) {
        const previa = antes.get(id) ?? null;
        const tramos = enTramos(bytes, previa);
        expect(tramos.flatMap((tramo) => tramo.bytes)).toEqual(bytes);
        for (const { desde, bytes: suyos, nuevo } of tramos) {
          expect(suyos).toEqual(bytes.slice(desde, desde + suyos.length));
          // Ninguno cruza la mitad: con la letra al doble, ahí se cambia de renglón.
          expect(Math.floor(desde / 4)).toBe(Math.floor((desde + suyos.length - 1) / 4));
          if (suyos.length > 1)
            for (const { letra, tocado, como } of suyos)
              expect([letra, tocado, como]).toEqual([null, null, suyos[0].como]);
          for (const [i, { cifras, como }] of suyos.entries()) {
            const era = previa?.[desde + i];
            expect(nuevo).toBe(previa !== null && (era?.cifras !== cifras || era.como !== como));
          }
        }
      }
      antes = new Map(filas.map(({ id, bytes }) => [id, bytes]));
    }
  });

  it.each(TODAS)('en «%s» todo lo que se dibuja existe en el motor', (_, configuracion) => {
    for (const { estado } of historia(configuracion)) {
      for (const { trozos, variables, debajo, hilos, porDentro } of dibujados(estado)) {
        const ids = [
          ...trozos.flatMap(({ id, cabecera, filas }) => [
            id,
            ...(cabecera === null ? [] : [cabecera.id]),
            ...filas.flatMap((fila) => [fila.id, ...(fila.sombra === null ? [] : [fila.sombra.id])]),
          ]),
          ...variables.map(({ id }) => id),
          ...debajo.map(({ id }) => id),
          ...[...hilos, ...porDentro].flatMap(({ desde, hacia }) => [desde, hacia]),
        ];
        for (const id of ids) expect(examinarPieza(estado, id), id).not.toBeNull();
      }
    }
  });

  it.each(TODAS)('en «%s» lo que viaja sale de donde estaba y llega a donde está', (_, configuracion) => {
    for (const { estado, anterior, sucesos } of historia(configuracion)) {
      if (anterior === null) continue;
      for (const { desde, hacia, que } of viajesDe({ sucesos, anterior, estado })) {
        expect(examinarPieza(anterior, desde), desde).not.toBeNull();
        expect(examinarPieza(estado, hacia), hacia).not.toBeNull();
        expect(que.trim()).not.toBe('');
      }
    }
  });
});

describe('el inquilino nuevo', () => {
  const sin = escena('el-inquilino-nuevo');

  it('el hilo de `vieja` no se mueve al liberar, y se ve que ya no vale', () => {
    const antes = unPuesto(sin, 3).hilos.find(({ desde }) => desde.endsWith('/vieja'));
    const despues = unPuesto(sin, 4).hilos.find(({ desde }) => desde.endsWith('/vieja'));
    expect(antes?.vieja).toBe(false);
    expect(despues).toEqual({ ...antes, vieja: true });
  });

  it('cuando el sitio es de Benito, `vieja` y `benito` llevan al mismo trozo', () => {
    const { hilos, trozos } = unPuesto(sin, 6);
    const aDonde = (nombre: string) => hilos.find(({ desde }) => desde.endsWith(`/${nombre}`));
    expect(aDonde('vieja')?.hacia).toBe(aDonde('benito')?.hacia);
    expect(aDonde('vieja')?.vieja).toBe(true);
    expect(aDonde('benito')?.vieja).toBe(false);
    expect(trozos).toHaveLength(1);
  });

  it('leer por el puntero viejo toca un byte; con AddressSanitizer no llega a tocarlo', () => {
    const tocados = (configuracion: ConfiguracionDeErrores) =>
      unPuesto(configuracion, 5)
        .trozos.flatMap(({ filas }) => filas.flatMap(({ bytes }) => bytes))
        .flatMap(({ tocado }) => tocado ?? []);
    expect(tocados(sin)).toEqual(['lee']);
    expect(tocados(escena('el-inquilino-nuevo, la otra historia'))).toEqual(['no']);
  });
});

describe('un byte de más', () => {
  it('la cabecera del vecino deja de decir lo que mide', () => {
    const cabeceras = (lineas: number) =>
      unPuesto(escena('un-byte-de-mas'), lineas).trozos.map(({ cabecera }) => cabecera?.pisada);
    expect(cabeceras(2)).toEqual([false, false]);
    expect(cabeceras(3)).toEqual([false, true]);
  });
});

describe('dos veces no', () => {
  it('el bloque liberado dos veces se apunta a sí mismo', () => {
    const { porDentro } = unPuesto(escena('dos-veces-no'), 3);
    const suyo = porDentro.find(({ desde }) => desde.startsWith('nada/trozo/'));
    expect(suyo?.desde.startsWith(suyo.hacia)).toBe(true);
  });
});

describe('el programa que escribe quien lee', () => {
  const programas = TODAS.map(([id, { programa }]) => [id, programa] as const);

  it.each(programas)('el de «%s» se entiende tal como se enseña', (_, programa) => {
    expect(leerPrograma(programa.map(escribirEnC).join('\n'))).toEqual(programa);
  });

  it('cualquier línea que se pueda escribir se vuelve a leer igual', () => {
    const ancho = fc.constantFrom(1, 2, 4);
    const lugar = fc.integer({ min: 0, max: 3 });
    const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
      fc.integer({ min: 1, max: 96 }).map((bytes): Instruccion => ({ tipo: 'pedir', variable: 'b', bytes })),
      fc.constantFrom<Instruccion>(
        { tipo: 'copiar', de: 'a', a: 'b' },
        { tipo: 'olvidar', variable: 'a' },
        { tipo: 'liberar', variable: 'a' },
        { tipo: 'enlazar', en: 'a', desde: 8, variable: 'a' },
      ),
      fc
        .record({
          tipo: fc.constant('escribir'),
          variable: fc.constant('a'),
          ancho,
          lugar,
          valor: fc.nat(255),
        })
        .map(({ lugar: donde, ...una }): Instruccion => ({ ...una, desde: donde * una.ancho })),
      fc
        .record({ tipo: fc.constant('leer'), variable: fc.constant('a'), ancho, lugar })
        .map(({ lugar: donde, ...una }): Instruccion => ({ ...una, desde: donde * una.ancho })),
      fc
        .stringMatching(/^[A-Za-z0-9 .,]{0,20}$/u)
        .map((texto): Instruccion => ({ tipo: 'texto', variable: 'a', texto })),
    );
    fc.assert(
      fc.property(instruccion, (una) => {
        const programa: readonly Instruccion[] = [{ tipo: 'pedir', variable: 'a', bytes: 24 }, una];
        expect(leerPrograma(programa.map(escribirEnC).join('\n'))).toEqual(programa);
      }),
    );
  });

  it.each([
    ['', 'al menos una línea'],
    ['a = malloc(16)', 'La línea 1 no acaba en punto y coma'],
    ['a = malloc(16);\nprintf(a);', 'La línea 2 no se entiende'],
    ['a = malloc(1000);', 'de 1 a 96 bytes'],
    ['free(a);', '«a» no vale nada todavía'],
    ['return 0;\na = malloc(8);', 'ya ha terminado'],
    ['a = malloc(8);\n'.repeat(LINEAS_COMO_MUCHO + 1), `Caben ${String(LINEAS_COMO_MUCHO)} líneas`],
  ])('de «%s» dice por qué no vale', (texto, dice) => {
    const leido = leerPrograma(texto);
    expect('error' in leido ? leido.error : '').toContain(dice);
  });

  it('se puede escribir como en un programa entero, con el tipo delante y letras entre comillas', () => {
    expect(leerPrograma("char *v = malloc(16);\nv[0] = 'X';\nif (v[0]) free(v);")).toEqual([
      { tipo: 'pedir', variable: 'v', bytes: 16 },
      { tipo: 'escribir', variable: 'v', desde: 0, ancho: 1, valor: 88 },
      { tipo: 'leer', variable: 'v', desde: 0, ancho: 1 },
    ]);
  });
});

describe('lo que se puede añadir y elegir', () => {
  it('solo se ofrecen líneas nuevas cuando ya se han ejecutado las escritas, y todas se pueden ejecutar', () => {
    for (const { estado } of historia(escena('libre'))) {
      const posibles = lineasPosibles(estado);
      expect(posibles.length > 0).toBe(estado.hechas === estado.programa.length);
      for (const accion of posibles)
        expect(motor.reducir(estado, accion).sucesos[0]?.tipo, motor.describir(accion, estado)).toBe('linea');
    }
  });

  it('con el programa acabado no se ofrece ninguna', () => {
    const final = historia(escena('el-inquilino-nuevo')).at(-1)?.estado;
    expect(final === undefined ? null : lineasPosibles(final)).toEqual([]);
  });

  it('cada protección se pone y se quita, en su orden, y siempre queda una', () => {
    const activables = ajustesDeErrores.flatMap((ajuste) => (ajuste.clase === 'activar' ? [ajuste] : []));
    expect(activables).toHaveLength(5);
    let suya = escena('libre');
    const clases = (): readonly string[] => suya.protecciones.map(({ clase }) => clase);
    const todas = clases();
    for (const { poner } of activables) suya = poner(suya, false);
    expect(clases()).toHaveLength(1);
    for (const { poner } of activables.toReversed()) suya = poner(suya, true);
    expect(clases()).toEqual(todas);
    for (const { leer } of activables) expect(leer(suya)).toBe(true);
  });
});
