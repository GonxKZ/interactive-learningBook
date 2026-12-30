import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { iniciar, reducir, siguiente, type Configuracion, type Estado } from './planificador.ts';

const ritmo = fc.option(
  fc.record({ periodo: fc.integer({ min: 1, max: 12 }), trabajo: fc.integer({ min: 1, max: 6 }) }),
  { freq: 5 },
);
const tareas = fc.array(
  fc.record({ nombre: fc.constantFrom('a', 'b', 'c'), prioridad: fc.integer({ min: 1, max: 4 }), ritmo }),
  { minLength: 1, maxLength: 5 },
);
const configuracion: fc.Arbitrary<Configuracion> = fc.record({
  politica: fc.constantFrom('superbucle', 'cooperativa', 'expropiativa'),
  turnos: fc.boolean(),
  tic: fc.integer({ min: 1, max: 5 }),
  tareas,
});

function estadosHasta(inicial: Configuracion, hasta: number): readonly Estado[] {
  const estados = [iniciar(inicial)];
  for (let pasos = 0; pasos < 5000; pasos += 1) {
    const ultimo = estados[estados.length - 1];
    const accion = ultimo === undefined || ultimo.ahora >= hasta ? null : siguiente(ultimo);
    if (ultimo === undefined || accion === null) return estados;
    estados.push(reducir(ultimo, accion).estado);
  }
  throw new Error('la simulación no avanza');
}

test.prop([configuracion])(
  'el tiempo se lo reparten las tareas y el descanso, sin perder nada',
  (inicial) => {
    for (const { ahora, ocioso, tareas: vivas, diario } of estadosHasta(inicial, 60)) {
      expect(vivas.reduce((suma, { corrido }) => suma + corrido, ocioso)).toBe(ahora);
      vivas.forEach(({ corrido }, tarea) => {
        const suyos = diario.filter((tramo) => tramo.tarea === tarea);
        expect(suyos.reduce((suma, { desde, hasta }) => suma + hasta - desde, 0)).toBe(corrido);
      });
      expect(
        diario.every(({ desde, hasta }, i) => desde < hasta && (diario[i + 1]?.desde ?? hasta) >= hasta),
      ).toBe(true);
    }
  },
);

test.prop([configuracion])('hay una en ejecución como mucho, y es la que dice el procesador', (inicial) => {
  for (const { actual, tareas: vivas } of estadosHasta(inicial, 40)) {
    const corriendo = vivas.flatMap(({ estado }, tarea) => (estado === 'en-ejecucion' ? [tarea] : []));
    expect(corriendo).toEqual(actual === null ? [] : [actual]);
  }
});

test.prop([configuracion])('ningún trabajo que vence se pierde', (inicial) => {
  const final = estadosHasta(inicial, 60).at(-1);
  final?.tareas.forEach(({ hechas, vencidas, ritmo: suyo, despierta }) => {
    if (suyo !== null) expect((hechas + vencidas.length) * suyo.periodo).toBe(despierta);
  });
});

test.prop([configuracion])('nadie corre un milisegundo mientras hay otra lista más urgente', (inicial) => {
  const estados = estadosHasta({ ...inicial, politica: 'expropiativa' }, 60);
  estados.forEach((antes, i) => {
    const despues = estados[i + 1];
    if (despues === undefined || despues.ahora === antes.ahora || antes.actual === null) return;
    const urgencia = antes.tareas[antes.actual]?.prioridad ?? 0;
    const listas = antes.tareas.filter(({ estado }) => estado === 'lista');
    expect(Math.max(0, ...listas.map(({ prioridad }) => prioridad))).toBeLessThanOrEqual(urgencia);
  });
});

/** El mismo reparto, hecho de la forma más tonta posible: milisegundo a milisegundo. */
function aLoBruto({ tareas: pedidas }: Configuracion, hasta: number): readonly (number | null)[] {
  const queda = pedidas.map(() => 0);
  return Array.from({ length: hasta }, (_, ms) => {
    pedidas.forEach((tarea, i) => {
      if (tarea.ritmo === null) queda[i] = 1;
      else if (ms % tarea.ritmo.periodo === 0) queda[i] = (queda[i] ?? 0) + tarea.ritmo.trabajo;
    });
    const quien = pedidas
      .map((tarea, i) => ({ i, prioridad: tarea.prioridad }))
      .filter(({ i }) => (queda[i] ?? 0) > 0)
      .sort((a, b) => b.prioridad - a.prioridad)[0]?.i;
    if (quien === undefined) return null;
    queda[quien] = (queda[quien] ?? 0) - 1;
    return quien;
  });
}

test.prop([
  configuracion.map((inicial) => ({
    ...inicial,
    politica: 'expropiativa' as const,
    tic: 1,
    tareas: inicial.tareas.map((tarea, i) => ({ ...tarea, prioridad: i + 1 })),
  })),
])('con prioridades distintas coincide con un reparto hecho milisegundo a milisegundo', (inicial) => {
  const final = estadosHasta(inicial, 50).at(-1);
  const corre = Array.from(
    { length: 50 },
    (_, ms) => final?.diario.find(({ desde, hasta }) => desde <= ms && ms < hasta)?.tarea ?? null,
  );
  // Si no puede ocurrir nada más, la simulación se para y quien corre sigue corriendo.
  const vistos = final === undefined ? 0 : Math.min(50, final.ahora);
  expect(corre.slice(0, vistos)).toEqual(aLoBruto(inicial, 50).slice(0, vistos));
});

test.prop([configuracion])('lo que espera una tarea es lo que ha pasado en la lista', (inicial) => {
  const estados = estadosHasta(inicial, 40);
  const enLista = inicial.tareas.map(() => 0);
  for (const [paso, { ahora, tareas: vivas, esperas }] of estados.entries()) {
    const anterior = estados[paso - 1];
    anterior?.tareas.forEach(({ estado }, tarea) => {
      if (estado === 'lista') enLista[tarea] = (enLista[tarea] ?? 0) + ahora - anterior.ahora;
    });
    const contadas = vivas.map((_, tarea) =>
      esperas
        .filter((espera) => espera.tarea === tarea)
        .reduce((suma, { desde, hasta }) => suma + hasta - desde, 0),
    );
    expect(contadas).toEqual(enLista);
  }
});
