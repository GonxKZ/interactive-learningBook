/** Los tiempos y lo que pasa con un apagón, contra lo que imprime el ejemplo del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/transacciones-distribuidas/confirmar/resultados.json', 'utf8')),
);
const salidaDe = (paso: string): string => pasos.find(({ id }) => id === paso)?.salida ?? '';

const SIN_APAGON: Configuracion = { apagon: 122, francfortPuede: true };
const conApagon = (apagon: number, francfortPuede = true): Configuracion => ({ apagon, francfortPuede });

/** La historia del libro, o la de siempre hasta que se acaben las acciones y después lo que toque. */
function hasta(
  configuracion: Configuracion,
  para: (estado: Estado) => boolean,
  siempre?: Accion['tipo'],
): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  while (!para(estado)) {
    const deseada = motor.alternativas?.(estado).find(({ tipo }) => tipo === siempre);
    const toca = deseada ?? motor.siguiente(estado);
    if (toca === null) break;
    const paso = motor.reducir(estado, toca);
    dicho.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, dicho };
}
const situaciones = ({ maquinas: { madrid, bogota, francfort } }: Estado): readonly string[] =>
  [madrid, bogota, francfort].map(({ situacion }) => situacion);
/** Cuándo dejó de estar en duda cada una. */
const seSupo = ({ maquinas }: Estado, lugar: 'madrid' | 'bogota' | 'francfort'): number | undefined =>
  maquinas[lugar].tramos.find(({ como }) => como === 'confirmada' || como === 'abortada')?.desde;

describe('sin apagones', () => {
  it('cada una lo sabe cuando dice el capítulo', () => {
    const { estado } = hasta(SIN_APAGON, () => false);
    expect(situaciones(estado)).toEqual(['confirmada', 'confirmada', 'confirmada']);
    const [, ...tiempos] = /dos fases +(\d+) ms +(\d+) ms +(\d+) ms/u.exec(salidaDe('sin')) ?? [];
    expect((['madrid', 'bogota', 'francfort'] as const).map((lugar) => seSupo(estado, lugar))).toEqual(
      tiempos.map(Number),
    );
  });

  it('un solo no acaba con todo', () => {
    const { estado } = hasta(conApagon(122, false), () => false);
    expect(situaciones(estado)).toEqual(['abortada', 'abortada', 'abortada']);
  });
});

describe('si Madrid se apaga', () => {
  /** Lo que saben las otras dos cuando ya no queda nada en camino, sin preguntarse ni encender nada. */
  const seQuedan = (apagon: number): readonly string[] => {
    const { estado } = hasta(
      conApagon(apagon),
      ({ encendida, pendientes }) => !encendida && pendientes.length === 0,
    );
    return situaciones(estado).slice(1);
  };

  it('se quedan sin saber en los mismos apagones de cada mil que en el capítulo', () => {
    const MIL = 1000;
    let sinSaber = 0;
    for (let cual = 0; cual < MIL; cual += 1) {
      const saben = seQuedan((122 * (cual + 0.5)) / MIL);
      if (saben.includes('preparada')) sinSaber += 1;
      else expect(saben).toEqual(['confirmada', 'confirmada']);
    }
    const [, , , suya] = /esperan a Madrid +(\d+) +(\d+) +(\d+)/u.exec(salidaDe('apagones')) ?? [];
    expect(sinSaber).toBe(Number(suya));
  });

  it('preguntarse no arregla nada si las dos votaron que sí', () => {
    const { estado } = hasta(conApagon(60), ({ encendida, preguntado, pendientes }) => {
      return !encendida && preguntado && pendientes.length === 0;
    });
    expect(situaciones(estado).slice(1)).toEqual(['preparada', 'preparada']);
  });

  it('pero sí cuando a una todavía no le ha llegado la pregunta', () => {
    const { estado } = hasta(
      conApagon(10),
      ({ preguntado, pendientes }) => preguntado && pendientes.length === 0,
      'preguntar',
    );
    expect(situaciones(estado).slice(1)).toEqual(['abortada', 'abortada']);
  });

  it('o cuando una votó que no', () => {
    const { estado } = hasta(conApagon(10, false), ({ encendida, preguntado, pendientes }) => {
      return !encendida && preguntado && pendientes.length === 0;
    });
    expect(situaciones(estado).slice(1)).toEqual(['abortada', 'abortada']);
  });

  it('al encenderse hace lo que ponga en su disco', () => {
    expect(situaciones(hasta(conApagon(60), () => false).estado)).toEqual([
      'abortada',
      'abortada',
      'abortada',
    ]);
    expect(situaciones(hasta(conApagon(81.5), () => false).estado)).toEqual([
      'abortada',
      'abortada',
      'abortada',
    ]);
    expect(situaciones(hasta(conApagon(83), () => false).estado)).toEqual([
      'confirmada',
      'confirmada',
      'confirmada',
    ]);
  });
});

it('cuenta la historia del libro', () => {
  expect(hasta(conApagon(60), () => false).dicho).toEqual([
    'Madrid pregunta a las otras dos si pueden, y se prepara ella también.',
    'Madrid tiene su sí en el disco.',
    'A Fráncfort le llega la pregunta. Puede, y empieza a escribirlo en su disco.',
    'Fráncfort lo tiene en el disco y manda su sí. Desde ahora no se puede echar atrás.',
    'A Madrid le llega el sí de Fráncfort. Falta el de Bogotá.',
    'A Bogotá le llega la pregunta. Puede, y empieza a escribirlo en su disco.',
    'Bogotá lo tiene en el disco y manda su sí. Desde ahora no se puede echar atrás.',
    'Madrid se apaga. En su disco no hay ninguna decisión, y las otras dos no lo saben.',
    'El sí de Bogotá llega a Madrid, que está apagada. No lo lee nadie.',
    'Bogotá y Fráncfort se cuentan lo que saben.',
    'Fráncfort se entera de que Bogotá también votó que sí. Sigue sin saber qué se decidió.',
    'Bogotá se entera de que Fráncfort también votó que sí. Sigue sin saber qué se decidió.',
    'Madrid se enciende y mira su disco. No hay ninguna decisión, así que decide abortar.',
    'La decisión está en el disco de Madrid, y sale el aviso.',
    'Fráncfort se entera de que está abortada y suelta los cerrojos. Ha estado 126 ms en duda.',
    'Bogotá se entera de que está abortada y suelta los cerrojos. Ha estado 126 ms en duda.',
  ]);
});

it('un aviso que ya había salido dice lo mismo aunque Madrid se haya apagado', () => {
  const { dicho } = hasta(conApagon(84), () => false);
  expect(dicho).toContain('Madrid se apaga. La decisión ya está en su disco, y el aviso va de camino.');
  expect(dicho).toContain(
    'Fráncfort se entera de que está confirmada y suelta los cerrojos. Ha estado 81 ms en duda.',
  );
  expect(dicho).toContain(
    'Bogotá se entera de que está confirmada y suelta los cerrojos. Ha estado 81 ms en duda.',
  );
});

/** Todos los estados a los que se puede llegar, haga lo que haga el lector, con lo que se cuenta al llegar a cada uno. */
function* todasLasHistorias(configuracion: Configuracion): Generator<{ estado: Estado; dicho: string }> {
  const vistos = new Set<string>();
  const quedan = [{ estado: motor.iniciar(configuracion), dicho: '' }];
  for (const una of quedan) {
    const clave = JSON.stringify(una.estado) + una.dicho;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    yield una;
    for (const accion of motor.alternativas?.(una.estado) ?? []) {
      const { estado, sucesos } = motor.reducir(una.estado, accion);
      quedan.push({ estado, dicho: sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ') });
    }
  }
}

describe('en cualquier historia', () => {
  const casos = [0, 7, 40, 60, 81, 100, 121].flatMap((apagon) => [
    conApagon(apagon),
    conApagon(apagon, false),
  ]);

  it.each(casos)(
    'con apagón en $apagon y francfortPuede $francfortPuede no se dice nada falso',
    (configuracion) => {
      for (const { estado, dicho } of todasLasHistorias(configuracion)) {
        const { madrid, bogota, francfort } = estado.maquinas;
        // Solo ha estado en duda quien ha llegado a decir que sí.
        for (const [nombre, { tramos }] of [['Bogotá', bogota] as const, ['Fráncfort', francfort] as const])
          if (dicho.startsWith(nombre) && dicho.includes('en duda'))
            expect(tramos.some(({ como }) => como === 'preparada')).toBe(true);
        const disco = motor.examinar(estado, 'disco')?.explicacion ?? '';
        if (!estado.encendida) expect(disco).not.toMatch(/se apaga ahora|Aunque se apague/u);
        expect(disco.includes('a salvo')).toBe(estado.enSuDisco !== null);
        expect(madrid.tramos.length).toBeGreaterThan(0);
      }
    },
  );

  it('quien está en duda no dice que solo lo sepa Madrid, porque puede saberlo la otra', () => {
    for (const { estado } of todasLasHistorias(conApagon(122, false)))
      for (const relacion of motor.examinar(estado, 'bogota')?.relaciones ?? [])
        expect(relacion.explicacion).toBe('Espera a que Madrid le diga qué se decide.');
  });

  it('Madrid se apaga cuando se ha dicho, aunque las tres ya lo sepan', () => {
    for (const apagon of [54, 55, 60, 80, 81, 100, 121]) {
      const { estado, dicho } = hasta(conApagon(apagon, false), ({ seApago }) => seApago);
      expect([apagon, estado.seApago, estado.ahora]).toEqual([apagon, true, apagon]);
      if (apagon >= 55)
        expect(dicho.at(-1)).toBe('Madrid se apaga, y ya no importa: las tres saben cómo ha acabado.');
    }
    expect(hasta(conApagon(122, false), () => false).estado.seApago).toBe(false);
    expect(hasta(conApagon(122), () => false).estado.seApago).toBe(false);
  });
});
