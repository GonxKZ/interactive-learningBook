import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { insertar } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/arbol.ts';
import type { Arbol } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/arbol.ts';
import { mesaDelTiempoVirtual } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/instrumento.ts';
import { avanzar, iniciar, leToca } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/maquina.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/maquina.ts';
import {
  alPasar,
  cadaCuantos,
  colocar,
  CORRE_HASTA,
  cuandoEntra,
  escalaDeAhora,
  escalasDe,
  loMasLejos,
  mediaEnMs,
  momentosDe,
  rellenar,
  SALE,
  separar,
  tramosDe,
  trozosDe,
} from './geometria.ts';
import type { Momento } from './geometria.ts';
import { DEDO, zonasDe } from '../linea-de-tiempo/tiempo.ts';

const escena = (id: string) => {
  const encontrada = mesaDelTiempoVirtual.escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return encontrada;
};
/** Los momentos del paso `paso`, con una línea de 100 ms. */
function delPaso(
  configuracion: Configuracion,
  paso: number,
  ultima: Accion = { tipo: 'sigue' },
): readonly Momento[] {
  let anterior: Estado | null = null;
  let estado = iniciar(configuracion);
  let sucesos: ReturnType<typeof avanzar>['sucesos'] = [];
  for (let lleva = 1; lleva <= paso; lleva += 1) {
    anterior = estado;
    ({ estado, sucesos } = avanzar(estado, lleva === paso ? ultima : { tipo: 'sigue' }));
  }
  return momentosDe(estado, anterior, sucesos, 100);
}
/** `0.14 A⚙ B0 C1`: en qué parte del paso y, de cada una, el piso, si corre o si duerme. */
const contar = (momentos: readonly Momento[]): readonly string[] =>
  momentos.map(({ parte, sitios }) =>
    [
      parte.toFixed(2),
      ...[...sitios]
        .sort(([uno], [otro]) => uno.localeCompare(otro))
        .map(
          ([nombre, { donde, piso }]) =>
            `${nombre}${donde === 'arbol' ? String(piso) : donde === 'procesador' ? '*' : '-'}`,
        ),
    ].join(' '),
  );

describe('cada una donde marca su reloj', () => {
  it('si hay sitio, justo ahí; si no, lo más cerca que se pueda', () => {
    const redondo = (metas: readonly number[]) => separar(metas, 0.1).map((uno) => Number(uno.toFixed(6)));
    expect(redondo([0.1, 0.5, 0.9])).toEqual([0.1, 0.5, 0.9]);
    expect(redondo([0.5, 0.5, 0.5])).toEqual([0.4, 0.5, 0.6]);
    expect(redondo([0, 0])).toEqual([0, 0.1]);
    expect(redondo([1, 1])).toEqual([0.9, 1]);
    expect(redondo([])).toEqual([]);
    expect(redondo([0.3])).toEqual([0.3]);
  });

  test.prop([
    fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { maxLength: 12 }),
    fc.constantFrom(0.05, 0.075, 0.2),
  ])('caben todas, en el mismo orden y separadas', (sueltas, minima) => {
    const metas = [...sueltas].sort((uno, otro) => uno - otro);
    const sitios = separar(metas, minima);
    expect(sitios).toHaveLength(metas.length);
    const hueco = Math.min(minima, 1 / Math.max(1, metas.length - 1));
    for (const [lugar, sitio] of sitios.entries()) {
      expect(sitio).toBeGreaterThanOrEqual(-1e-9);
      expect(sitio).toBeLessThanOrEqual(1 + 1e-9);
      if (lugar > 0) expect(sitio - (sitios[lugar - 1] ?? 0)).toBeGreaterThanOrEqual(hueco - 1e-9);
    }
  });

  it('en el árbol, cada piso por debajo de su padre', () => {
    const arbol = [10_000, 20_000, 60_000, 70_000].reduce<Arbol<string>>(
      (suyo, clave) => insertar(suyo, clave, String(clave / 1000)).at(-1)?.arbol ?? null,
      null,
    );
    const sitios = [...colocar(arbol, 100)].map(([nombre, { tiempo, piso, padre, rojo }]) => [
      nombre,
      Number(tiempo.toFixed(4)),
      piso,
      padre,
      rojo,
    ]);
    expect(sitios).toEqual([
      ['10', 0.1, 1, '20', false],
      ['20', 0.2, 0, null, false],
      ['60', 0.6, 1, '20', false],
      ['70', 0.7, 2, '60', true],
    ]);
  });
});

describe('por dónde pasa cada una en un paso', () => {
  it('la que corre sale, el árbol se cierra, corre, vuelve a entrar y el árbol gira', () => {
    const momentos = delPaso(escena('seis-iguales').configuracion, 1);
    expect(contar(momentos)).toEqual([
      '0.00 A1 B0 C2 D1 E2 F3',
      '0.14 A* B0 C2 D1 E2 F3',
      '0.21 A* B0 C2 D1 E2 F3',
      '0.29 A* B1 C2 D0 E1 F2',
      '0.36 A* B1 C2 D0 E1 F2',
      '0.60 A* B1 C2 D0 E1 F2',
      '0.80 A3 B1 C2 D0 E1 F2',
      '1.00 A2 B1 C2 D0 E2 F1',
    ]);
    expect([SALE, CORRE_HASTA]).toEqual([0.14, 0.6]);
  });

  it('al empezar no ha pasado nada, y si está sola sale y vuelve', () => {
    expect(contar(delPaso(escena('amable').configuracion, 0))).toEqual(['0.00 A0 B1']);
    const sola = { ...escena('amable').configuracion, tareas: [{ nombre: 'A', nice: 0, porcion: 1 }] };
    expect(contar(delPaso(sola, 1))).toEqual(['0.00 A0', '0.14 A*', '0.36 A*', '0.60 A*', '1.00 A0']);
  });

  it('la que se duerme va a su carril, y la que despierta entra después', () => {
    const { tareas, ...reglas } = escena('amable').configuracion;
    const ritmo = { corre: 2, duerme: 5 };
    const conSuenos = { ...reglas, tareas: [{ nombre: 'M', nice: 0, porcion: 1, ritmo }, ...tareas] };
    expect(contar(delPaso(conSuenos, 1)).slice(-2)).toEqual(['0.60 A0 B1 M*', '1.00 A0 B1 M-']);
    const despierta = delPaso(conSuenos, 2);
    expect(contar(despierta).at(0)).toBe('0.00 A0 B1 M-');
    expect(contar(despierta).at(-1)).toMatch(/M\d$/u);
    expect(cuandoEntra(despierta, 'M')).toBeGreaterThan(4);
    expect(cuandoEntra(despierta, 'B')).toBe(0);
  });

  it('parado, espera a que despierte alguien; con otro nice, se mueve desde el principio', () => {
    const dormida = {
      ...escena('amable').configuracion,
      tareas: [{ nombre: 'A', nice: 0, porcion: 1, despierta: 5 }],
    };
    expect(contar(delPaso(dormida, 1))).toEqual(['0.00 A-', '0.60 A-', '1.00 A0']);
    const { configuracion } = escena('porcion-corta');
    const cambiada = contar(delPaso(configuracion, 1, { tipo: 'nice', quien: 'C', valor: 19 }));
    expect(cambiada[0]).toMatch(/^0\.00/u);
    expect(cambiada.at(-1)).toMatch(/^1\.00/u);
    expect(cambiada.length).toBeGreaterThan(2);
  });

  it('la que cambia de nice sale del árbol y vuelve a entrar, y no se tumba', () => {
    const { configuracion } = escena('libre');
    const momentos = delPaso(configuracion, 4, { tipo: 'nice', quien: 'E', valor: 0 });
    const deE = momentos.map(({ sitios }) => sitios.get('E'));
    expect(deE.map((sitio) => sitio?.donde)).toEqual(momentos.map(() => 'arbol'));
    // Mientras está fuera se queda donde estaba, sin rama.
    const [antes, ...despues] = deE;
    const fuera = despues.filter((sitio) => sitio?.padre === null && sitio.piso === antes?.piso);
    expect(fuera.length).toBeGreaterThan(0);
    for (const sitio of fuera) expect(sitio?.tiempo).toBe(antes?.tiempo);
  });

  it('en ninguna escena falta ni sobra nadie, y los momentos van en orden', () => {
    for (const { configuracion, comparar, horizonte } of mesaDelTiempoVirtual.escenarios)
      for (const una of comparar === undefined ? [configuracion] : [configuracion, comparar.configuracion])
        for (let paso = 0; paso <= Math.min(horizonte, 40); paso += 1) {
          const momentos = delPaso(una, paso);
          const partes = momentos.map(({ parte }) => parte);
          expect(partes).toEqual([...partes].sort((antes, despues) => antes - despues));
          for (const { sitios } of momentos) expect(sitios.size).toBe(una.tareas.length);
        }
  });
});

describe('escrito para la hoja de estilos', () => {
  const momentos = [0, 0.25, 0.75].map((parte) => ({ parte, sitios: new Map() }));

  it('cada tramo va de 0 a 1 en su parte del paso', () => {
    expect(tramosDe(momentos)).toEqual({
      '--t1': 'clamp(0, (var(--parte) - 0.0000) / 0.2500, 1)',
      '--t2': 'clamp(0, (var(--parte) - 0.2500) / 0.5000, 1)',
    });
    expect(tramosDe(momentos.slice(0, 1))).toEqual({});
  });

  it('lo que no cambia es un número, y lo que cambia, una suma de cambios', () => {
    expect(alPasar([2, 2, 2])).toBe('2');
    expect(alPasar([])).toBe('0');
    expect(alPasar([0.5, 0.5, 0.25, 1])).toBe('calc(0.5 + -0.25 * var(--t2) + 0.75 * var(--t3))');
  });

  it('lo que no vale nada en un momento se queda con lo de antes', () => {
    expect(rellenar([null, 3, null, 5, null])).toEqual([3, 3, 3, 5, 5]);
    expect(rellenar([null, null])).toEqual([0, 0]);
  });
});

describe('a qué escala va cada línea', () => {
  const de = (id: string) => {
    const { configuracion, comparar, horizonte } = escena(id);
    return escalasDe(
      comparar === undefined ? [configuracion] : [configuracion, comparar.configuracion],
      horizonte,
    );
  };

  it('caben todos los relojes de la historia', () => {
    for (const { id, configuracion, horizonte } of mesaDelTiempoVirtual.escenarios) {
      const { real, virtuales } = de(id);
      let estado = iniciar(configuracion);
      for (let paso = 0; paso < horizonte; paso += 1) {
        ({ estado } = avanzar(estado, { tipo: 'sigue' }));
        expect(loMasLejos(estado)).toBeLessThanOrEqual(virtuales[0]?.ventana ?? 0);
      }
      expect(estado.ahora / 1000).toBeLessThanOrEqual(real.ventana);
    }
  });

  it('dos historias parecidas se miden igual; si una es mucho más larga, cada una con su regla', () => {
    const [una, otra] = de('dormilona').virtuales;
    expect(una).toEqual(otra);
    const [pesadas, ligeras] = de('misma-distancia').virtuales;
    expect(ligeras?.ventana).toBeGreaterThan(10 * (pesadas?.ventana ?? 0));
  });

  it('las rayas de la que más pesa también se pueden contar', () => {
    expect(cadaCuantos(100, [{ peso: 1024 }, { peso: 335 }])).toBe(2);
    expect(cadaCuantos(10, [{ peso: 9548 }])).toBe(2);
    expect(cadaCuantos(1e6, [{ peso: 1024 }])).toBe(1000);
  });

  it('la media, en milisegundos', () => {
    expect(mediaEnMs(iniciar(escena('amable').configuracion))).toBe(0);
  });
});

describe('la escala del procesador cuando alguien cambia un nice', () => {
  const ESCENAS = mesaDelTiempoVirtual.escenarios.map(({ id }) => id);
  /** Una historia en la que a ratos se cambia el nice de la que va a correr. */
  const conCambios = (id: string, cambios: readonly number[]): readonly Estado[] => {
    const momentos = [iniciar(escena(id).configuracion)];
    for (const cambio of cambios) {
      const estado = momentos.at(-1);
      if (estado === undefined) break;
      const sigue = leToca(estado);
      const accion: Accion =
        cambio === 0 || sigue === undefined
          ? { tipo: 'sigue' }
          : { tipo: 'nice', quien: sigue.nombre, valor: Math.min(19, Math.max(-20, sigue.nice + cambio)) };
      momentos.push(avanzar(estado, accion).estado);
    }
    return momentos;
  };

  test.prop(
    [
      fc.constantFrom(...ESCENAS),
      fc.array(fc.constantFrom(0, 0, 0, 0, -5, 5), { minLength: 1, maxLength: 40 }),
    ],
    { numRuns: 60 },
  )('cada trozo se puede tocar, por corto que salga', (id, cambios) => {
    const { configuracion } = escena(id);
    const prevista = escalasDe([configuracion], 40).real;
    for (const estado of conCambios(id, cambios)) {
      const escala = escalaDeAhora(estado, prevista);
      expect(escala.minima).toBeGreaterThanOrEqual(prevista.minima);
      expect(escala.ventana).toBe(prevista.ventana);
      const trozos = trozosDe(estado);
      for (const [lugar, zona] of zonasDe(trozos, DEDO / escala.minima).entries()) {
        const { desde = 0, hasta = 0 } = trozos[lugar] ?? {};
        expect((zona.hasta - zona.desde) * escala.minima).toBeGreaterThanOrEqual(DEDO - 1e-6);
        expect(zona.desde).toBeLessThanOrEqual((desde + hasta) / 2);
        expect(zona.hasta).toBeGreaterThanOrEqual((desde + hasta) / 2);
      }
    }
  });

  it('si nadie toca nada, es la prevista', () => {
    for (const id of ESCENAS) {
      const { configuracion, horizonte } = escena(id);
      const prevista = escalasDe([configuracion], horizonte).real;
      for (const estado of conCambios(
        id,
        Array.from({ length: horizonte }, () => 0),
      ))
        expect(escalaDeAhora(estado, prevista)).toEqual(prevista);
    }
  });
});
