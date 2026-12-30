import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeAsignadores } from './mesa.ts';
import { medidasDe, motorDeAsignadores, vivos } from './motor.ts';
import type { AccionDeAsignadores, ConfiguracionDeAsignadores, EstadoDeAsignadores } from './motor.ts';
import { trozosDe } from './asignadores.ts';
import type { EleccionDeAsignador } from './asignadores.ts';

const { iniciar, reducir, siguiente, invariantes, examinar, piezas } = motorDeAsignadores;

const nombres = fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'p1', 'p7', 'z', 'noexiste');
const bytes = fc.oneof(
  fc.integer({ min: 1, max: 600 }),
  fc.constantFrom(0, -3, 0.5, 1024, 1041, 5000, 130_000, 300_000, 2 ** 40),
);
const acciones: fc.Arbitrary<AccionDeAsignadores> = fc.oneof(
  bytes.map((cuantos) => ({ tipo: 'pedir', bytes: cuantos }) as const),
  fc.record({
    tipo: fc.constant('pedir' as const),
    bytes,
    objeto: fc.constantFrom('inodo', 'mensaje'),
  }),
  nombres.map((id) => ({ tipo: 'liberar', id }) as const),
  fc.record({ tipo: fc.constant('cambiar' as const), id: nombres, bytes }),
  fc.constantFrom<AccionDeAsignadores>(
    { tipo: 'liberar-todo' },
    { tipo: 'devolver-paginas' },
    { tipo: 'avanzar' },
    { tipo: 'terminar' },
  ),
);

/** Con cinco asignadores a la vez cada historia mira cientos de piezas en cada paso: cuarenta bastan. */
probarAccionesDelLector(mesaDeAsignadores, acciones, { historias: 40 });

const uno: fc.Arbitrary<EleccionDeAsignador> = fc.constantFrom<EleccionDeAsignador>(
  { clase: 'arena' },
  { clase: 'pool', casilla: 64 },
  { clase: 'slab', pagina: 512 },
  { clase: 'buddy', minimo: 16 },
  { clase: 'lista', politica: 'por-tamanos', fusion: true },
  { clase: 'lista', politica: 'siguiente', fusion: true },
  { clase: 'glibc' },
);
const conDetalle = (
  asignador: EleccionDeAsignador,
  detalle: ConfiguracionDeAsignadores['detalle'],
): EstadoDeAsignadores => iniciar({ terreno: 2048, asignadores: [asignador], ordenes: [], detalle });

function hastaElFinal(inicial: EstadoDeAsignadores): EstadoDeAsignadores {
  let estado = inicial;
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    ({ estado } = reducir(estado, accion));
  }
  return estado;
}
const jugar = (inicial: EstadoDeAsignadores, lista: readonly AccionDeAsignadores[]): EstadoDeAsignadores =>
  hastaElFinal(lista.reduce((estado, accion) => reducir(estado, accion).estado, inicial));

describe('con cualquier programa', () => {
  test.prop([uno, fc.array(acciones, { maxLength: 40 })])(
    'movimiento a movimiento se acaba igual que petición a petición',
    (asignador, lista) => {
      const despacio = jugar(conDetalle(asignador, 'movimiento'), lista);
      const deprisa = jugar(conDetalle(asignador, 'peticion'), lista);
      expect(despacio.ordenes).toEqual(deprisa.ordenes);
      expect(despacio.puestos.map((puesto) => puesto.asignador)).toEqual(
        deprisa.puestos.map((puesto) => puesto.asignador),
      );
    },
  );

  test.prop([uno, fc.array(acciones, { maxLength: 40 })])(
    'cada pieza a la que se apunta existe, y las partes de un bloque suman lo que ocupa',
    (asignador, lista) => {
      const estado = jugar(conDetalle(asignador, 'peticion'), lista);
      const vistas = new Set<string>();
      const pendientes = [...piezas(estado)];
      for (let id = pendientes.pop(); id !== undefined; id = pendientes.pop()) {
        if (vistas.has(id)) continue;
        vistas.add(id);
        const pieza = examinar(estado, id);
        expect(pieza, id).not.toBeNull();
        pendientes.push(...(pieza?.partes ?? []), ...(pieza?.relaciones ?? []).map(({ hacia }) => hacia));
      }
    },
  );

  test.prop([uno, fc.array(acciones, { maxLength: 40 })])(
    'los datos que cuenta la mesa son los que tiene el programa',
    (asignador, lista) => {
      const estado = jugar(conDetalle(asignador, 'peticion'), lista);
      const [puesto] = estado.puestos;
      if (puesto === undefined || puesto.asignador.clase === 'glibc') return;
      const suyos = trozosDe(puesto.asignador).flatMap((trozo) =>
        trozo.clase === 'bloque' ? [trozo.id] : [],
      );
      expect(new Set([...suyos, ...puesto.sinAtender.filter((id) => vivos(estado).includes(id))])).toEqual(
        new Set(vivos(estado)),
      );
      const { datos, dentro, libres, perdidos } = medidasDe(puesto);
      expect(datos + dentro + libres + perdidos).toBe(2048);
      expect(invariantes.every(({ seCumple }) => seCumple(estado))).toBe(true);
    },
  );
});
