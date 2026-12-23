import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeRepartos } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Estado, Suceso } from './motor.ts';
import { KIB, MEMORIA, PAGINA, SISTEMA, colocar, cuentas, traducir, tramosDe, trozosDe } from './reparto.ts';
import type { Esquema, Programa, Zona } from './reparto.ts';

const nombres = fc.constantFrom('editor', 'reloj', 'correo', 'juego', 'mapa', 'dibujo', 'nadie');
const operacion = fc.constantFrom('leer', 'escribir', 'ejecutar');

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constantFrom('cargar', 'descargar', 'mudar'), programa: nombres }),
  fc.record({
    tipo: fc.constant('acceder' as const),
    programa: nombres,
    direccion: fc.oneof(fc.integer({ min: 0, max: 65535 }), fc.integer({ min: -5, max: 70000 }), fc.double()),
    operacion,
  }),
  fc.record({ tipo: fc.constantFrom('compactar', 'seguir', 'guion') }),
);

probarAccionesDelLector(mesaDeRepartos, acciones);

const tamano = fc.integer({ min: 1, max: 16 });
const programas: fc.Arbitrary<readonly Programa[]> = fc
  .array(fc.record({ codigo: tamano, monton: tamano, pila: tamano }), { minLength: 1, maxLength: 6 })
  .map((lista) => lista.map((programa, i) => ({ id: `p${i}`, ...programa })));

/** Carga los que quepan enteros, en orden. */
function llenar(esquema: Esquema, lista: readonly Programa[]): readonly Zona[] {
  return lista.reduce<readonly Zona[]>((zonas, programa) => {
    let nuevas: readonly Zona[] | null = zonas;
    for (const trozo of trozosDe(esquema, programa)) nuevas = nuevas === null ? null : colocar(nuevas, trozo);
    return nuevas ?? zonas;
  }, []);
}

const ESQUEMAS = ['entero', 'segmentos', 'paginas'] as const;

/** Da una orden y deja que acabe. */
function mandar(estado: Estado, orden: Accion): [Estado, readonly Suceso[]] {
  let { estado: actual, sucesos: todos } = motor.reducir(estado, orden);
  while (actual.tarea !== null) {
    const { estado: nuevo, sucesos } = motor.reducir(actual, { tipo: 'seguir' });
    actual = nuevo;
    todos = [...todos, ...sucesos];
  }
  return [actual, todos];
}

const ordenes = fc.array(
  fc.oneof(
    { weight: 5, arbitrary: fc.record({ tipo: fc.constant('cargar' as const), cual: fc.nat(7) }) },
    { weight: 3, arbitrary: fc.record({ tipo: fc.constantFrom('descargar', 'mudar'), cual: fc.nat(7) }) },
    { weight: 1, arbitrary: fc.record({ tipo: fc.constant('compactar' as const), cual: fc.constant(0) }) },
  ),
  { minLength: 6, maxLength: 24 },
);
const muchos: fc.Arbitrary<readonly Programa[]> = fc
  .array(fc.record({ codigo: tamano, monton: tamano, pila: tamano }), { minLength: 8, maxLength: 8 })
  .map((lista) => lista.map((programa, i) => ({ id: `p${i}`, ...programa })));

describe('cualquier historia', () => {
  test.prop([fc.constantFrom(...ESQUEMAS), muchos, ordenes])(
    'lo que se dice de la memoria libre es lo que se ve en la RAM, y «No cabe» solo se lee si no cabe',
    (esquema, lista, historia) => {
      let estado = motor.iniciar({ esquema, conLimite: true, programas: lista, guion: [] });
      for (const { tipo, cual } of historia) {
        const [nuevo, sucesos] = mandar(
          estado,
          tipo === 'compactar' ? { tipo } : { tipo, programa: `p${cual}` },
        );
        estado = nuevo;
        const { libre } = cuentas(estado.zonas);
        for (const suceso of sucesos) {
          if (suceso.tipo === 'no-cabe') expect(suceso.libre + suceso.quita).toBe(libre);
          if (suceso.tipo === 'faltan-marcos') expect(suceso.hay * PAGINA).toBe(libre);
        }
        for (const { id } of lista) {
          if (motor.examinar(estado, id)?.valor !== 'No cabe') continue;
          const [, alCargarlo] = mandar(estado, { tipo: 'cargar', programa: id });
          expect(alCargarlo.at(-1)?.tipo).toBe(esquema === 'paginas' ? 'faltan-marcos' : 'no-cabe');
        }
      }
    },
  );
});

describe('cualquier reparto', () => {
  test.prop([fc.constantFrom(...ESQUEMAS), programas])(
    'cada byte que usa un programa tiene una dirección física distinta, y es suya',
    (esquema, lista) => {
      const zonas = llenar(esquema, lista);
      const vistas = new Set<number>();
      for (const programa of lista.filter(({ id }) => zonas.some((zona) => zona.programa === id))) {
        for (const { desde, tamano: largo } of tramosDe(programa)) {
          for (let direccion = desde; direccion < desde + largo; direccion += 509) {
            const { fisica } = traducir({ esquema, conLimite: true }, zonas, programa.id, direccion, 'leer');
            expect(fisica).not.toBeNull();
            const llegada = fisica ?? 0;
            expect(vistas.has(llegada)).toBe(false);
            vistas.add(llegada);
            const suya = zonas.find(({ base, tamano: ocupa }) => llegada >= base && llegada < base + ocupa);
            expect(suya?.programa).toBe(programa.id);
          }
        }
      }
    },
  );

  test.prop([fc.constantFrom(...ESQUEMAS), programas])(
    'nada pisa al sistema operativo ni se sale de la RAM, y las cuentas cuadran',
    (esquema, lista) => {
      const zonas = llenar(esquema, lista);
      for (const { base, tamano: ocupa, usados } of zonas) {
        expect(base).toBeGreaterThanOrEqual(SISTEMA);
        expect(base + ocupa).toBeLessThanOrEqual(MEMORIA);
        expect(usados).toBeLessThanOrEqual(ocupa);
      }
      const { libre, mayorHueco, sinUsar } = cuentas(zonas);
      const ocupado = zonas.reduce((suma, { tamano: ocupa }) => suma + ocupa, 0);
      expect(libre + ocupado).toBe(MEMORIA - SISTEMA);
      expect(mayorHueco).toBeLessThanOrEqual(libre);
      if (esquema === 'segmentos') expect(sinUsar).toBe(0);
    },
  );

  test.prop([programas])(
    'con páginas solo se queda fuera quien necesita más marcos de los que hay',
    (lista) => {
      let zonas: readonly Zona[] = [];
      for (const programa of lista) {
        const pide = tramosDe(programa).reduce(
          (suma, { tamano: ocupa }) => suma + Math.ceil(ocupa / PAGINA),
          0,
        );
        const quedan = cuentas(zonas).libre / PAGINA;
        const despues = llenar('paginas', [programa]).length;
        expect(despues).toBe(pide);
        let nuevas: readonly Zona[] | null = zonas;
        for (const trozo of trozosDe('paginas', programa))
          nuevas = nuevas === null ? null : colocar(nuevas, trozo);
        expect(nuevas !== null).toBe(pide <= quedan);
        zonas = nuevas ?? zonas;
      }
    },
  );

  test.prop([programas])('lo que sobra en cada tramo con páginas es menos de una página', (lista) => {
    const zonas = llenar('paginas', lista);
    expect(cuentas(zonas).sinUsar).toBeLessThan(zonas.length * 4 * KIB);
    for (const { usados } of zonas) expect(usados).toBeGreaterThan(0);
  });
});
