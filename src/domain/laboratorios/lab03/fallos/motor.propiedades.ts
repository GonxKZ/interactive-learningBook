/**
 * Lo que se cumple siempre, haga lo que haga el lector: el contrato entero y que ninguno de los trucos del
 * sistema operativo cambia lo que lee un programa.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { comprometidas, estaVivo, marcosEnUso, procesoLlamado, regionDe } from './consultas.ts';
import { mesaDeFallos } from './mesa.ts';
import {
  configurar,
  motorDeFallos as motor,
  type AccionDeFallos,
  type ConfiguracionDeFallos,
  type EstadoDeFallos,
  type Orden,
  type Region,
} from './motor.ts';

const BASE = 0x7_f3a0_0000;
const ARCHIVO = 'album.jpg';
const PAGINAS_DEL_ARCHIVO = ['playa', 'sierra', 'boda', 'gato', 'nieve', 'feria'];
const comun = { inicio: BASE, paginas: 4, archivo: null, compartida: false, escribir: true } as const;
const REGIONES: readonly Region[] = [
  { ...comun, nombre: 'datos' },
  { ...comun, nombre: 'comun', inicio: BASE + 8, compartida: true },
  { ...comun, nombre: 'constantes', inicio: BASE + 16, escribir: false },
  { ...comun, nombre: 'copia', inicio: BASE + 0x1000, paginas: 6, archivo: { nombre: ARCHIVO, desde: 1 } },
  {
    ...comun,
    nombre: 'fotos',
    inicio: BASE + 0x1010,
    paginas: 5,
    archivo: { nombre: ARCHIVO, desde: 0 },
    compartida: true,
  },
];

const procesos = fc.constantFrom('A', 'B', 'C');
const paginas = fc.oneof(
  {
    weight: 9,
    arbitrary: fc
      .tuple(fc.constantFrom(...REGIONES), fc.nat({ max: 5 }))
      .map(([{ inicio }, indice]) => inicio + indice),
  },
  { weight: 1, arbitrary: fc.constantFrom(-1, 0.5, 0, 2 ** 35, Number.NaN) },
);
const contenidos = fc.constantFrom('uno', 'dos', 'tres');
const accesos: fc.Arbitrary<Orden> = fc.oneof(
  fc.record({ tipo: fc.constant('leer' as const), proceso: procesos, pagina: paginas }),
  fc.record({
    tipo: fc.constant('escribir' as const),
    proceso: procesos,
    pagina: paginas,
    contenido: contenidos,
  }),
);
const ordenes: fc.Arbitrary<Orden> = fc.oneof(
  { weight: 12, arbitrary: accesos },
  {
    weight: 6,
    arbitrary: fc.record({
      tipo: fc.constant('reservar' as const),
      proceso: procesos,
      region: fc.constantFrom(...REGIONES),
    }),
  },
  { weight: 2, arbitrary: fc.record({ tipo: fc.constant('fork' as const), proceso: procesos, hijo: procesos }) },
  {
    weight: 2,
    arbitrary: fc.record({
      tipo: fc.constant('olvidar' as const),
      proceso: procesos,
      pagina: paginas,
      cuantas: fc.integer({ min: -1, max: 4 }),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      tipo: fc.constant('soltar' as const),
      proceso: procesos,
      region: fc.constantFrom('datos', 'comun', 'copia', 'fotos', 'ninguna'),
    }),
  },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('terminar' as const), proceso: procesos }) },
  {
    weight: 2,
    arbitrary: fc.record({
      tipo: fc.constant('leer-de-fuera' as const),
      archivo: fc.constantFrom(ARCHIVO, 'calles.map', 'ninguno'),
      pagina: fc.nat({ max: 7 }),
    }),
  },
);
const acciones: fc.Arbitrary<AccionDeFallos> = fc.oneof(
  { weight: 5, arbitrary: fc.constant({ tipo: 'paso' as const }) },
  { weight: 3, arbitrary: fc.constant({ tipo: 'orden-entera' as const }) },
  { weight: 6, arbitrary: fc.record({ tipo: fc.constant('mandar' as const), orden: ordenes }) },
);

probarAccionesDelLector(mesaDeFallos, acciones);

const partir = (resto: Partial<ConfiguracionDeFallos>): EstadoDeFallos =>
  motor.iniciar(
    configurar({
      procesos: ['A'],
      marcos: 64,
      archivos: [{ nombre: ARCHIVO, paginas: PAGINAS_DEL_ARCHIVO }],
      guion: [],
      ...resto,
    }),
  );
/** Cumple una orden entera. */
function cumplir(estado: EstadoDeFallos, orden: Orden): EstadoDeFallos {
  const empezada = motor.reducir(estado, { tipo: 'mandar', orden }).estado;
  return empezada.enCurso === null ? empezada : motor.reducir(empezada, { tipo: 'orden-entera' }).estado;
}
const cumplirTodas = (inicio: EstadoDeFallos, lista: readonly Orden[]): EstadoDeFallos =>
  lista.reduce(cumplir, inicio);

/**
 * El sistema operativo más simple que se puede escribir: no hay marcos ni fallos, `fork` lo copia todo y cada
 * página es un texto en un diccionario. Es lo que un programa cree que tiene.
 */
class Ingenuo {
  /** proceso → región → con qué memoria compartida se llena, si es compartida y sin archivo. */
  private readonly regiones = new Map<string, Map<Region, number | null>>([['A', new Map()]]);
  private readonly propias = new Map<string, string>();
  private readonly comunes = new Map<string, string>();
  private readonly archivo = [...PAGINAS_DEL_ARCHIVO];
  private creadas = 0;

  private cual(proceso: string, pagina: number): readonly [Region, number | null] | undefined {
    return [...(this.regiones.get(proceso) ?? [])].find(
      ([{ inicio, paginas: cuantas }]) => pagina >= inicio && pagina < inicio + cuantas,
    );
  }
  private morir(proceso: string): string {
    for (const clave of this.propias.keys()) if (clave.startsWith(`${proceso}/`)) this.propias.delete(clave);
    this.regiones.delete(proceso);
    return 'señal';
  }
  private olvidar(proceso: string, seVa: (pagina: number) => boolean): void {
    for (const clave of this.propias.keys()) {
      const [quien, pagina] = clave.split('/');
      if (quien === proceso && seVa(Number(pagina))) this.propias.delete(clave);
    }
  }
  /** Lo que ve el proceso después de leer o de escribir. */
  private acceder(proceso: string, pagina: number, nuevo: string | null): string {
    const [region, compartida] = this.cual(proceso, pagina) ?? [];
    if (region === undefined || (nuevo !== null && !region.escribir)) return this.morir(proceso);
    const enElArchivo = region.archivo === null ? null : pagina - region.inicio + region.archivo.desde;
    if (enElArchivo !== null && enElArchivo >= this.archivo.length) return this.morir(proceso);
    if (!region.compartida) {
      const clave = `${proceso}/${pagina}`;
      if (nuevo !== null) this.propias.set(clave, nuevo);
      const deFuera = enElArchivo === null ? 'ceros' : this.archivo[enElArchivo];
      return this.propias.get(clave) ?? deFuera ?? '';
    }
    if (enElArchivo !== null) {
      if (nuevo !== null) this.archivo[enElArchivo] = nuevo;
      return this.archivo[enElArchivo] ?? '';
    }
    const clave = `${String(compartida)}/${pagina}`;
    if (nuevo !== null) this.comunes.set(clave, nuevo);
    return this.comunes.get(clave) ?? 'ceros';
  }
  cumplir(orden: Orden): string | null {
    if (orden.tipo === 'leer-de-fuera') return null;
    const suyas = this.regiones.get(orden.proceso);
    switch (orden.tipo) {
      case 'leer':
        return this.acceder(orden.proceso, orden.pagina, null);
      case 'escribir':
        return this.acceder(orden.proceso, orden.pagina, orden.contenido);
      case 'reservar': {
        const { region } = orden;
        this.creadas += 1;
        suyas?.set(region, region.compartida && region.archivo === null ? this.creadas : null);
        return null;
      }
      case 'fork':
        this.regiones.set(orden.hijo, new Map(suyas));
        for (const [clave, contenido] of [...this.propias]) {
          const [quien, pagina] = clave.split('/');
          if (quien === orden.proceso) this.propias.set(`${orden.hijo}/${pagina ?? ''}`, contenido);
        }
        return null;
      case 'olvidar':
        this.olvidar(orden.proceso, (pagina) => pagina >= orden.pagina && pagina < orden.pagina + orden.cuantas);
        return null;
      case 'soltar': {
        const cual = [...(suyas?.keys() ?? [])].find(({ nombre }) => nombre === orden.region);
        if (cual === undefined) return null;
        suyas?.delete(cual);
        this.olvidar(orden.proceso, (pagina) => pagina >= cual.inicio && pagina < cual.inicio + cual.paginas);
        return null;
      }
      case 'terminar':
        this.morir(orden.proceso);
        return null;
    }
  }
}

describe('los trucos del sistema operativo no se notan', () => {
  const trucos = fc.record({
    fork: fc.constantFrom('al-escribir' as const, 'todo' as const),
    alrededor: fc.constantFrom(1, 2, 16),
    marcos: fc.constantFrom(64, 128),
  });
  const listas = fc.array(ordenes, { maxLength: 60 });

  test.prop([listas, trucos], { numRuns: 400 })(
    'cada proceso lee lo mismo que si cada página se copiara y se guardara en el momento',
    (lista, resto) => {
      const ingenuo = new Ingenuo();
      let estado = partir(resto);
      for (const orden of lista) {
        const { sucesos } = motor.reducir(estado, { tipo: 'mandar', orden });
        if (sucesos.some(({ tipo }) => tipo === 'no-procede' || tipo === 'sin-compromiso')) continue;
        const antes = estado.hechos.length;
        estado = cumplir(estado, orden);
        const esperado = ingenuo.cumplir(orden);
        const hecho = estado.hechos.length > antes ? estado.hechos.at(-1) : undefined;
        expect(hecho === undefined ? null : (hecho.contenido ?? 'señal')).toBe(esperado);
      }
    },
  );

  test.prop([listas], { numRuns: 200 })(
    'apuntar las vecinas de paso nunca añade fallos, y no cambia nada de lo que se lee',
    (lista) => {
      const [sin, con] = [1, 16].map((alrededor) => cumplirTodas(partir({ alrededor }), lista));
      const leido = (estado: EstadoDeFallos | undefined) => estado?.hechos.map(({ contenido }) => contenido);
      expect(leido(con)).toEqual(leido(sin));
      expect(con?.cuentas.menores).toBeLessThanOrEqual(sin?.cuentas.menores ?? 0);
      expect(con?.cuentas.mayores).toBe(sin?.cuentas.mayores);
    },
  );
});

describe('las cuentas', () => {
  test.prop([fc.array(ordenes, { maxLength: 60 }), fc.integer({ min: 4, max: 20 })], { numRuns: 200 })(
    'sin sobrecompromiso, lo prometido cabe siempre en la memoria',
    (lista, marcos) => {
      let estado = partir({ compromiso: 'nunca', marcos });
      for (const orden of lista) {
        estado = cumplir(estado, orden);
        expect(comprometidas(estado)).toBeLessThanOrEqual(marcos);
      }
    },
  );
  test.prop([fc.array(ordenes, { maxLength: 60 })], { numRuns: 200 })(
    'si terminan todos, solo quedan ocupados los marcos del archivo',
    (lista) => {
      const final = cumplirTodas(partir({}), lista);
      const vivos = final.procesos.filter(estaVivo).map(({ nombre }) => nombre);
      const vacio = cumplirTodas(
        final,
        vivos.map((proceso) => ({ tipo: 'terminar', proceso })),
      );
      expect(marcosEnUso(vacio)).toBe(Object.keys(vacio.cache[ARCHIVO] ?? {}).length);
    },
  );
  test.prop([fc.array(ordenes, { maxLength: 60 })], { numRuns: 200 })(
    'una página que se acaba de usar se vuelve a usar sin ningún fallo',
    (lista) => {
      let estado = partir({});
      for (const orden of lista) {
        estado = cumplir(estado, orden);
        const esAcceso = orden.tipo === 'leer' || orden.tipo === 'escribir';
        const proceso = esAcceso ? procesoLlamado(estado, orden.proceso) : undefined;
        if (!esAcceso || proceso === undefined || regionDe(proceso, orden.pagina) === undefined) continue;
        const otraVez = cumplir(estado, orden);
        expect(otraVez.cuentas).toEqual({ ...estado.cuentas, accesos: estado.cuentas.accesos + 1 });
      }
    },
  );
});
