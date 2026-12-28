import { readFileSync } from 'node:fs';
import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { caminosDe, comoCruza, llegan } from './flujo.ts';
import { mesaDelFlujo } from './instrumento.ts';
import { claveDe, conAgua } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { CABEN_EN_EL_AGUA, cabenEnLaMala, destinoDe, origenDe, redDe, REDES } from './red.ts';

const { motor, escenarios } = mesaDelFlujo;
const AGUA: Configuracion = { red: 'agua', caben: CABEN_EN_EL_AGUA, elige: 'el-mas-corto' };
const mala = (fuera: number, medio: number, elige: Configuracion['elige']): Configuracion => ({
  ...{ red: 'mala', caben: cabenEnLaMala(fuera, medio), elige },
});

function historia(configuracion: Configuracion) {
  const dichos: string[] = [];
  let estado: Estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    estado = paso.estado;
    dichos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, dichos };
}
const llega = (estado: Estado): number => llegan(conAgua(estado));

const grabado = (paso: string): readonly string[] =>
  z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(JSON.parse(readFileSync('ejemplos/caminos-y-flujos/agua/resultados.json', 'utf8')))
    .pasos.find(({ id }) => id === paso)
    ?.salida.split('\n') ?? [];

describe('la red de la presa', () => {
  const programa = grabado('agua');

  it('con los más cortos salen los caminos del programa', () => {
    const nuestros: string[] = [];
    let estado = motor.iniciar(AGUA);
    for (let camino = caminosDe(conAgua(estado))[0]; camino !== undefined;) {
      const { cuanto, pasos, nudos } = camino;
      const dibujo = pasos
        .map(({ alReves }, i) => `${alReves ? '<-' : '->'} ${nudos[i + 1] ?? ''}`)
        .join(' ');
      nuestros.push(`${cuanto} por Presa ${dibujo}`);
      estado = motor.reducir(estado, { tipo: 'llenar', por: claveDe(camino) }).estado;
      [camino] = caminosDe(conAgua(estado));
    }
    expect(nuestros).toEqual(programa.filter((linea) => linea.includes(' por Presa')));
  });

  it('y queda lo mismo en cada tubo, con el mismo corte', () => {
    const { estado } = historia(AGUA);
    const lado = estado.lado ?? [];
    const nuestros = redDe('agua').tubos.map(({ de, a }, tubo) => {
      const cruza = comoCruza(conAgua(estado), tubo, lado);
      const como = { sale: '  cruza, y va lleno', vuelve: '  vuelve, y va vacío' };
      return `${de.padEnd(6)} -> ${a.padEnd(6)}  lleva ${estado.llevan[tubo] ?? 0} de ${estado.caben[tubo] ?? 0}${cruza === null ? '' : como[cruza]}`;
    });
    expect(nuestros).toEqual(programa.filter((linea) => linea.includes('  lleva ')));
    const alcanza = programa.find((linea) => linea.startsWith('desde la presa'))?.split(': ')[1];
    expect(lado.filter((nudo) => nudo !== 'Presa').toSorted()).toEqual(alcanza?.split(' ').toSorted());
  });

  it('se elijan como se elijan los caminos, llegan 6', () => {
    const finales = new Set<string>();
    const vistos = new Set<string>();
    const seguir = (estado: Estado): void => {
      const clave = JSON.stringify(estado);
      if (vistos.has(clave)) return;
      vistos.add(clave);
      const acciones = motor.alternativas?.(estado) ?? [];
      if (acciones.length === 0) finales.add(`${llega(estado)} con ${estado.caminos}`);
      for (const accion of acciones) seguir(motor.reducir(estado, accion).estado);
    };
    seguir(motor.iniciar(AGUA));
    expect([...finales].toSorted()).toEqual(['6 con 2', '6 con 3', '6 con 4', '6 con 5']);
  });
});

describe('la red de la mala suerte', () => {
  it('hacen falta los caminos que contó el programa', () => {
    const [, , largo, corto] = /^ +(10) +(\d+) +(\d+)$/mu.exec(grabado('vueltas').join('\n')) ?? [];
    expect(historia(mala(10, 1, 'el-mas-largo')).estado.caminos).toBe(Number(largo));
    expect(historia(mala(10, 1, 'el-mas-corto')).estado.caminos).toBe(Number(corto));
  });

  it('lo que dice la solución del ejercicio', () => {
    const [cien, cuatro, dos] = [
      historia(mala(50, 1, 'el-mas-largo')).estado,
      historia(mala(50, 25, 'el-mas-largo')).estado,
      historia(mala(50, 1, 'el-mas-corto')).estado,
    ];
    expect([cien.caminos, cuatro.caminos, dos.caminos]).toEqual([100, 4, 2]);
    expect([cien, cuatro, dos].map(llega)).toEqual([100, 100, 100]);
    expect([cien, cuatro, dos].map(({ lado }) => lado)).toEqual([['Fuente'], ['Fuente'], ['Fuente']]);
  });
});

/** Lo que cabe por el corte más estrecho, probando todas las maneras de partir los nudos en dos. */
function elMasEstrecho({ red, caben }: Pick<Configuracion, 'red' | 'caben'>): number {
  const { nudos } = redDe(red);
  const deEnMedio = nudos.slice(1, -1);
  return Math.min(
    ...Array.from({ length: 2 ** deEnMedio.length }, (_, cual) => {
      const lado = [origenDe(redDe(red)), ...deEnMedio.filter((__, i) => (cual >> i) % 2 === 1)];
      return caben.reduce<number>(
        (suma, cabe, tubo) => suma + (comoCruza({ red: redDe(red) }, tubo, lado) === 'sale' ? cabe : 0),
        0,
      );
    }),
  );
}

describe('con cualquier red', () => {
  const CUALQUIERA = fc.constantFrom(...(['agua', 'mala'] as const)).chain((red) =>
    fc.record({
      red: fc.constant(red),
      caben: fc.array(fc.nat(9), {
        minLength: REDES[red].tubos.length,
        maxLength: REDES[red].tubos.length,
      }),
    }),
  );

  /** De los caminos que haya en cada paso, cuál se coge. */
  const ELIGE = fc.array(fc.nat(1000), { minLength: 40, maxLength: 40 });

  propiedad.prop([CUALQUIERA, ELIGE])(
    'eligiendo al azar llega lo que cabe por el corte más estrecho',
    (suya, elige) => {
      let estado = motor.iniciar({ ...suya, elige: 'el-mas-corto' });
      for (const cual of elige) {
        const acciones: readonly Accion[] = motor.alternativas?.(estado) ?? [];
        const accion = acciones[cual % Math.max(1, acciones.length)];
        if (accion === undefined) break;
        ({ estado } = motor.reducir(estado, accion));
        for (const { nombre, seCumple } of motor.invariantes) {
          expect(seCumple(estado), nombre).toBe(true);
        }
      }
      expect(estado.lado).not.toBeNull();
      expect(llega(estado)).toBe(elMasEstrecho(suya));
      expect(estado.lado).not.toContain(destinoDe(redDe(suya.red)));
    },
  );
});

describe('cómo se cuenta', () => {
  it('los tres caminos y el corte', () => {
    expect(historia(AGUA).dichos).toEqual([
      '3 litros por Arco y Dique. Ya llegan 3.',
      '1 litro por Arco y Balsa. Ya llegan 4.',
      '2 litros por Canal, Dique, Arco y Balsa. El tubo de Arco a Dique se recorre al revés, y lleva 2 menos. Ya llegan 6.',
      'No queda ningún camino, y desde Presa solo se llega a Arco, Canal y Dique. Los tubos que pasan al otro lado van llenos, y en ellos caben 6, lo mismo que llega.',
    ]);
    expect(historia(mala(1, 1, 'el-mas-largo')).dichos).toEqual([
      '1 litro por Alto y Bajo. Ya llega 1.',
      '1 litro por Bajo y Alto. El tubo de Alto a Bajo se recorre al revés, y lleva uno menos. Ya llegan 2.',
      'No queda ningún camino, y desde Fuente no se llega ya a ningún nudo. Los tubos que pasan al otro lado van llenos, y en ellos caben 2, lo mismo que llega.',
    ]);
  });

  it('lo que no se puede hacer', () => {
    const inicio = motor.iniciar(AGUA);
    const { estado: final } = historia(AGUA);
    const intentos: readonly (readonly [Estado, Accion, string])[] = [
      [inicio, { tipo: 'mirar-hasta-donde' }, 'Todavía queda algún camino por el que cabe agua.'],
      [inicio, { tipo: 'llenar', por: 'Presa-Villa' }, 'Por ese camino ya no cabe nada.'],
      [final, { tipo: 'mirar-hasta-donde' }, 'Ya no cabe más agua.'],
    ];
    for (const [estado, accion, dicho] of intentos) {
      const { estado: despues, sucesos } = motor.reducir(estado, accion);
      expect(despues).toBe(estado);
      expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([dicho]);
    }
    expect(motor.describir({ tipo: 'llenar', por: 'Presa-Villa' }, inicio)).toBe('Por ahí ya no cabe nada');
  });

  it('antes de cada paso se ofrecen todos los caminos, los más cortos primero', () => {
    const inicio = motor.iniciar(AGUA);
    expect(motor.alternativas?.(inicio).map((accion) => motor.describir(accion, inicio))).toEqual([
      '3 litros por Arco y Dique',
      '3 litros por Arco y Balsa',
      '3 litros por Canal y Dique',
      '2 litros por Arco, Balsa y Dique',
    ]);
  });
});

describe('las piezas', () => {
  const inicio = motor.iniciar(AGUA);
  const { estado: final } = historia(AGUA);
  const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

  it('los nudos dicen lo que pasa por ellos y de qué lado del corte están', () => {
    expect(['nudo-presa', 'nudo-arco', 'nudo-villa'].map((id) => valor(inicio, id))).toEqual([
      ...['salen 0', 'pasan 0', 'llegan 0'],
    ]);
    expect(['nudo-presa', 'nudo-arco', 'nudo-villa'].map((id) => valor(final, id))).toEqual([
      'salen 6, de este lado del corte',
      'pasan 4, de este lado del corte',
      'llegan 6, del otro lado del corte',
    ]);
    const uno = historia(mala(1, 1, 'el-mas-largo')).estado;
    expect(valor({ ...uno, lado: null }, 'nudo-alto')).toBe('pasa 1');
  });

  it('los tubos, lo que llevan y lo que se les puede quitar', () => {
    expect(motor.examinar(inicio, 'tubo-0')).toMatchObject({
      ...{ nombre: 'El tubo de Presa a Arco', valor: '0 de 4' },
      explicacion: 'Aún caben 4. Al revés no sirve, porque no lleva agua que quitarle.',
    });
    expect(motor.examinar(final, 'tubo-0')?.explicacion).toBe(
      'Va lleno. Recorrido al revés, se le pueden quitar 4.',
    );
    expect(motor.examinar(final, 'tubo-2')?.explicacion).toBe(
      'Aún caben 3. Recorrido al revés, se le puede quitar 1.',
    );
    expect(motor.examinar(final, 'tubo-1')?.explicacion).toMatch(/^Aún cabe 1\./u);
    expect(['tubo-3', 'tubo-5'].map((id) => valor(final, id))).toEqual([
      '3 de 3, cruza el corte',
      '0 de 2, cruza el corte al revés',
    ]);
  });

  it('lo que llega y el corte', () => {
    expect(['llega', 'corte'].map((id) => valor(inicio, id))).toEqual([
      ...['0 litros, con 0 caminos', 'sin mirar'],
    ]);
    expect(['llega', 'corte'].map((id) => valor(final, id))).toEqual(['6 litros, con 3 caminos', 'caben 6']);
    expect(['tubo-8', 'tubo-', 'nudo-alto', 'nada'].map((id) => motor.examinar(inicio, id))).toEqual([
      ...[null, null, null, null],
    ]);
  });
});

it('las escenas son tres', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['otros-caminos', 'mala-suerte', 'libre']);
});
