import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { PASOS } from '#contenido/laminas/lam-isa-frente-a-microarquitectura/casos.ts';
import type { Estado } from '#contenido/laminas/lam-isa-frente-a-microarquitectura/casos.ts';
import lamina from '#contenido/laminas/lam-isa-frente-a-microarquitectura/lamina.ts';
import { CUANTO, montaje, REPOSO } from '#contenido/laminas/lam-isa-frente-a-microarquitectura/montaje.ts';
import {
  acabadas,
  casillasDe,
  CON_CACHE,
  correr,
  registrosEn,
  SENCILLO,
  ZEN_4,
} from '#contenido/laminas/lam-isa-frente-a-microarquitectura/nucleos.ts';
import type { Corrida, Nucleo } from '#contenido/laminas/lam-isa-frente-a-microarquitectura/nucleos.ts';
import { PROGRAMAS, segunLaIsa } from '#contenido/laminas/lam-isa-frente-a-microarquitectura/programas.ts';
import type {
  Instruccion,
  NombreDePrograma,
  Programa,
} from '#contenido/laminas/lam-isa-frente-a-microarquitectura/programas.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const [RAX, RCX, RDX, RBX, RSI, RDI, R8, R9] = [0, 1, 2, 3, 6, 7, 8, 9];
const TODOS = Object.entries<Programa>(PROGRAMAS);

describe('los programas', () => {
  it.each([
    ['ocho', { [RAX]: 24, [RCX]: 29, [RDX]: 16, [RSI]: 9 }],
    ['sueltas', { [RAX]: 1, [RCX]: 2, [RDX]: 3, [RSI]: 4, [RDI]: 5, [R8]: 6, [R9]: 7, [RBX]: 8 }],
    ['cadena', { [RAX]: 128 }],
    ['parejas', { [RAX]: 9, [RCX]: 3, [RDX]: 5, [RSI]: 7, [RDI]: 9 }],
    ['lecturas', { [RAX]: 12, [RCX]: 7, [RDX]: 9 }],
    ['nulo', { [RAX]: 0, [RCX]: 0, [RDX]: 0 }],
    ['salto', { [RAX]: 12, [RDI]: 9, [RCX]: 0, [RDX]: 0, [RSI]: 0 }],
    ['nueva', { [RAX]: 7, [RCX]: 10, [RDX]: 1 }],
  ] as const)('«%s» deja lo que dice la ISA', (programa, quedan) => {
    const alFinal = segunLaIsa(PROGRAMAS[programa]).registros.at(-1) ?? [];
    expect(
      Object.fromEntries(Object.keys(quedan).map((cual) => [cual, Number(alFinal[Number(cual)])])),
    ).toEqual(quedan);
  });
  it.each(TODOS)('en «%s», cada instrucción cambia solo el registro que dice que escribe', (_, programa) => {
    const { cuentan, registros } = segunLaIsa(programa);
    for (const [i, cual] of cuentan.entries()) {
      const escribe = programa.instrucciones[cual]?.escribe;
      const cambian = (registros[i + 1] ?? []).flatMap((valor, registro) =>
        valor === registros[i]?.[registro] ? [] : [registro],
      );
      expect(cambian.filter((registro) => registro !== escribe)).toEqual([]);
    }
  });
  it('el salto va de la tercera a la séptima, y en «nulo» falla la segunda', () => {
    expect(segunLaIsa(PROGRAMAS.salto).cuentan).toEqual([0, 1, 2, 6, 7]);
    expect(segunLaIsa(PROGRAMAS.nulo)).toMatchObject({ cuentan: [0], falla: 1 });
  });
});

/** Lo que tarda cada uno. Los que se paran llevan el signo menos. */
const tardan = (nucleo: Nucleo, apuesta?: 'sigue'): Record<string, number> =>
  Object.fromEntries(
    TODOS.map(([nombre, programa]) => {
      const { final, seHaParado } = correr(programa, nucleo, apuesta);
      return [nombre, seHaParado ? -final : final];
    }),
  );

describe('los dos núcleos', () => {
  it('tardan lo que cuenta la lámina', () => {
    expect(tardan(SENCILLO)).toEqual({
      ocho: 10,
      sueltas: 10,
      cadena: 10,
      parejas: 10,
      lecturas: 15,
      nulo: -7,
      salto: 8,
      nueva: -3,
    });
    expect(tardan(ZEN_4)).toEqual({
      ocho: 6,
      sueltas: 4,
      cadena: 10,
      parejas: 5,
      lecturas: 7,
      nulo: -7,
      salto: 5,
      nueva: 5,
    });
    // Con lo ya descifrado entran antes, pero la cadena de sumas mide lo mismo.
    expect(correr(PROGRAMAS.ocho, CON_CACHE).final).toBe(6);
    expect(correr(PROGRAMAS.salto, ZEN_4, 'sigue').final).toBe(8);
  });
  it('si Zen 4 apuesta mal, tira cinco y las dos que hacían falta vuelven a entrar', () => {
    const { viajes } = correr(PROGRAMAS.salto, ZEN_4, 'sigue');
    expect(viajes.filter(({ seTira }) => seTira === 5).map(({ cual }) => cual + 1)).toEqual([4, 5, 6, 7, 8]);
    expect(viajes.slice(-2).map(({ cual, entra }) => [cual + 1, entra])).toEqual([
      [7, 5],
      [8, 5],
    ]);
  });
  it('el sencillo no mete nada después de haberse parado', () => {
    expect(correr(PROGRAMAS.nulo, SENCILLO).viajes.map(({ cual, falla }) => [cual + 1, falla])).toEqual([
      [1, false],
      [2, true],
      [3, false],
    ]);
    expect(correr(PROGRAMAS.nueva, SENCILLO).viajes.map(({ cual }) => cual + 1)).toEqual([1, 2]);
  });
});

describe('las cuentas de los relatos', () => {
  const con = (unidades: Partial<Nucleo['unidades']>): Nucleo => ({
    ...ZEN_4,
    unidades: { ...ZEN_4.unidades, ...unidades },
  });
  it('con un solo decodificador o una sola ALU, las ocho sueltas tardan como en el sencillo', () => {
    expect(correr(PROGRAMAS.sueltas, { ...ZEN_4, ancho: 1 }).final).toBe(10);
    expect(correr(PROGRAMAS.sueltas, con({ alu: 1 })).final).toBe(10);
  });
  it('con ocho ALU, el programa del principio tarda lo mismo que con cuatro', () => {
    expect(correr(PROGRAMAS.ocho, con({ alu: 8 })).final).toBe(6);
  });
  it('el programa del principio ocupa cuatro ALU, luego dos y luego una', () => {
    const ocupadas = (programa: Programa): readonly number[] =>
      [2, 3, 4, 5].map(
        (ciclo) => correr(programa, ZEN_4).viajes.filter(({ calcula }) => calcula === ciclo).length,
      );
    expect(ocupadas(PROGRAMAS.ocho)).toEqual([4, 2, 1, 1]);
    expect(ocupadas(PROGRAMAS.sueltas)).toEqual([4, 4, 0, 0]);
    expect(ocupadas(PROGRAMAS.cadena)).toEqual([1, 1, 1, 1]);
  });
  it('en el ciclo 2 de las sueltas, Zen 4 tiene ocho en marcha y el sencillo dos', () => {
    const enMarcha = (nucleo: Nucleo): number =>
      correr(PROGRAMAS.sueltas, nucleo).viajes.filter(({ entra, acaba }) => entra <= 2 && (acaba ?? 99) > 2)
        .length;
    expect([enMarcha(ZEN_4), enMarcha(SENCILLO)]).toEqual([8, 2]);
    expect([ZEN_4, SENCILLO].map((nucleo) => acabadas(correr(PROGRAMAS.sueltas, nucleo), 4))).toEqual([8, 2]);
  });
  it('con las tres lecturas, la ALU del sencillo trabaja cuatro ciclos de quince y espera nueve', () => {
    const { viajes, final } = correr(PROGRAMAS.lecturas, SENCILLO);
    const trabaja = viajes.map(({ calcula }) => calcula);
    expect(trabaja).toEqual([2, 6, 10, 14]);
    // Fuera quedan el primer ciclo, en el que se descifra, y el último, en el que se apunta.
    expect(final - trabaja.length - 2).toBe(9);
  });
  it('en el ciclo 3 de la cadena hay seis esperando, y en el 3 de las parejas, cuatro `rax`', () => {
    const cadena = correr(PROGRAMAS.cadena, ZEN_4).viajes;
    expect(cadena.filter(({ entra, calcula }) => entra < 3 && calcula > 3)).toHaveLength(6);
    const parejas = correr(PROGRAMAS.parejas, ZEN_4);
    const { pedidas } = casillasDe(PROGRAMAS.parejas, parejas, 3);
    expect(pedidas.filter(({ registro }) => registro === RAX)).toHaveLength(4);
  });
  it('un reloj más lento gana con el programa del principio y pierde con la cadena', () => {
    const [a5GHz, a4GHz] = [0.2, 0.25];
    const nanosegundos = (programa: Programa): readonly number[] => [
      correr(programa, SENCILLO).final * a5GHz,
      correr(programa, ZEN_4).final * a4GHz,
    ];
    expect(nanosegundos(PROGRAMAS.ocho)).toEqual([2, 1.5]);
    expect(nanosegundos(PROGRAMAS.cadena)).toEqual([2, 2.5]);
  });
});

/** Un programa cualquiera de hasta doce sumas y copias, como los de la lámina. */
const instruccion: fc.Arbitrary<Instruccion> = fc
  .record({
    que: fc.constantFrom('pon', 'suma'),
    de: fc.constantFrom(RAX, RCX, RDX, RSI),
    a: fc.constantFrom(RAX, RCX, RDX, RSI),
    valor: fc.integer({ min: 0, max: 99 }),
  })
  .map(({ que, de, a, valor }): Instruccion => {
    const nombre = (cual: number): string => `%${['rax', 'rcx', 'rdx', '', '', '', 'rsi'][cual] ?? ''}`;
    return que === 'pon'
      ? { texto: `movq $${String(valor)}, ${nombre(a)}`, lee: [], escribe: a, usa: 'alu' }
      : { texto: `addq ${nombre(de)}, ${nombre(a)}`, lee: [de, a], escribe: a, usa: 'alu' };
  });
const programa: fc.Arbitrary<Programa> = fc
  .array(instruccion, { minLength: 1, maxLength: 12 })
  .map((instrucciones) => ({ instrucciones, lista: [] }));
const NUCLEOS = [SENCILLO, ZEN_4, CON_CACHE];

describe('con cualquier programa', () => {
  it('los tres dejan lo mismo, y cuentan en el orden del programa', () => {
    fc.assert(
      fc.property(programa, (uno) => {
        const corridas = NUCLEOS.map((nucleo) => correr(uno, nucleo));
        const finales = corridas.map((corrida) => registrosEn(corrida, corrida.final));
        expect(finales[1]).toEqual(finales[0]);
        expect(finales[2]).toEqual(finales[0]);
        for (const { viajes } of corridas) {
          const cuentan = viajes.map(({ acaba }) => acaba ?? 0);
          expect(cuentan).toEqual([...cuentan].sort((a, b) => a - b));
        }
      }),
    );
  });
  it('nadie calcula sin tener sus datos, ni hay dos en la misma unidad a la vez', () => {
    fc.assert(
      fc.property(programa, fc.constantFrom(...NUCLEOS), (uno, nucleo) => {
        const { viajes } = correr(uno, nucleo);
        for (const [i, viaje] of viajes.entries()) {
          const { lee = [] } = uno.instrucciones[viaje.cual] ?? {};
          expect(viaje.calcula).toBeGreaterThan(viaje.entra);
          for (const registro of lee) {
            const quien = viajes
              .slice(0, i)
              .findLast(({ cual }) => uno.instrucciones[cual]?.escribe === registro);
            expect(viaje.calcula).toBeGreaterThan(quien?.lista ?? 0);
          }
        }
        const sitios = viajes.map(
          ({ unidad, puesto, calcula }) => `${unidad} ${String(puesto)} ${String(calcula)}`,
        );
        expect(new Set(sitios).size).toBe(viajes.length);
        expect(Math.max(...viajes.map(({ puesto }) => puesto))).toBeLessThan(nucleo.unidades.alu);
      }),
    );
  });
  it('cada registro está en una casilla distinta, y al acabar vuelven a ser dieciséis', () => {
    fc.assert(
      fc.property(programa, (uno) => {
        const corrida = correr(uno, ZEN_4);
        for (let ciclo = 0; ciclo <= corrida.final; ciclo += 1) {
          const { deCadaRegistro, enUso } = casillasDe(uno, corrida, ciclo);
          expect(new Set(deCadaRegistro.values()).size).toBe(16);
          expect(enUso.size).toBeGreaterThanOrEqual(16);
        }
        expect(casillasDe(uno, corrida, corrida.final).enUso.size).toBe(16);
      }),
    );
  });
});

describe('las casillas de Zen 4', () => {
  const enUso = (nombre: NombreDePrograma, corrida: Corrida): readonly number[] =>
    Array.from(
      { length: corrida.final + 1 },
      (_, ciclo) => casillasDe(PROGRAMAS[nombre], corrida, ciclo).enUso.size,
    );
  it('se ocupan al entrar y se sueltan cuando el valor nuevo cuenta', () => {
    expect(enUso('ocho', correr(PROGRAMAS.ocho, ZEN_4))).toEqual([16, 20, 24, 20, 18, 17, 16]);
    expect(enUso('nulo', correr(PROGRAMAS.nulo, ZEN_4)).at(-1)).toBe(16);
  });
  it('el sencillo tiene dieciséis y no se mueven', () => {
    const { deCadaRegistro, pedidas } = casillasDe(PROGRAMAS.ocho, correr(PROGRAMAS.ocho, SENCILLO), 5);
    expect([...deCadaRegistro].every(([registro, casilla]) => registro === casilla)).toBe(true);
    expect(pedidas).toEqual([]);
  });
  it('al terminar, cuatro son otras y `rax` ya no está donde estaba', () => {
    const corrida = correr(PROGRAMAS.ocho, ZEN_4);
    const { deCadaRegistro } = casillasDe(PROGRAMAS.ocho, corrida, corrida.final);
    const otras = [...deCadaRegistro].filter(([registro, casilla]) => registro !== casilla);
    expect(otras.map(([registro]) => registro)).toEqual([RAX, RCX, RDX, RSI]);
  });
});

const solidos = (estado: Partial<Estado>): readonly Solido[] => montaje({ ...REPOSO, ...estado }).solidos;
const solido = (estado: Partial<Estado>, id: string): Solido | undefined =>
  solidos(estado).find((uno) => uno.id === id);
const dice = (estado: Partial<Estado>, id: string): readonly string[] =>
  (solido(estado, id)?.impresos ?? []).map(({ texto }) => texto);
const TODOS_LOS_PASOS = Object.entries<readonly Estado[]>(PASOS).flatMap(([caso, estados]) =>
  estados.map((estado, i) => ({ donde: `${caso} ${String(i + 1)}`, estado })),
);
/** Lo que pone en los papeles de las casillas, en su orden. */
const papeles = (estado: Partial<Estado>): readonly string[] =>
  solidos({ ...estado, conNombres: true })
    .filter(({ id }) => id.startsWith('z-papel-'))
    .map(
      ({ impresos = [], luz }) => `${impresos.map(({ texto }) => texto).join(' ')}${luz === 1 ? '*' : ''}`,
    );

describe('el montaje', () => {
  it('tiene algún sólido de cada pieza de la lámina y ninguno de otra', () => {
    expect(new Set(solidos({}).map(({ pieza }) => pieza))).toEqual(
      new Set(lamina.piezas.map(({ id }) => id)),
    );
  });
  it.each(TODOS_LOS_PASOS)('en $donde no repite nombres ni pone una ficha encima de otra', ({ estado }) => {
    const todos = montaje(estado).solidos;
    expect(new Set(todos.map(({ id }) => id)).size).toBe(todos.length);
    const donde = todos.filter(({ id }) => id.includes('-ficha-')).map(({ en }) => en.join());
    expect(new Set(donde).size).toBe(donde.length);
    expect(donde).toHaveLength(2 * PROGRAMAS[estado.programa].instrucciones.length);
  });
  it('al final los dos enseñan los mismos registros, y a mitad no', () => {
    const registros = (ciclo: number, letra: 's' | 'z'): readonly string[] =>
      Array.from({ length: 16 }, (_, cual) => dice({ ciclo }, `${letra}-registro-${String(cual)}`)[0] ?? '');
    expect(registros(10, 's')).toEqual(registros(10, 'z'));
    expect(registros(10, 's').slice(0, 3)).toEqual(['24', '29', '16']);
    expect(registros(5, 's')).not.toEqual(registros(5, 'z'));
  });
  it('de las direcciones dice de qué son', () => {
    expect(dice({ programa: 'lecturas', ciclo: 0 }, `s-registro-${String(RDI)}`)).toEqual(['→']);
    expect(dice({ programa: 'lecturas', ciclo: 0 }, 'z-registro-4')).toEqual(['→']);
  });
  it('las casillas, los puestos y las operaciones están contados', () => {
    const cuantos = ([a, b]: readonly [number, number]): number => a * b;
    expect(Object.values(CUANTO).map(cuantos)).toEqual([224, 320, 6912]);
    const conLuz = (ciclo: number, id: string): number =>
      solido({ ciclo }, id)?.copias?.luces?.filter((luz) => luz > 0).length ?? 0;
    expect(conLuz(2, 'z-casillas')).toBe(24);
    expect([0, 1, 2, 3].map((ciclo) => conLuz(ciclo, 'z-cache-de-operaciones'))).toEqual([0, 0, 4, 8]);
    // Las ocho caben en una línea, que es de nueve.
    expect(
      solidos({ yaDescifradas: true, ciclo: 0 })
        .find(({ id }) => id === 'z-cache-de-operaciones')
        ?.copias?.luces?.filter((luz) => luz > 0),
    ).toHaveLength(8);
  });
  it('se enciende la unidad que trabaja, y ninguna después de pararse', () => {
    const encendidas = (estado: Partial<Estado>): readonly string[] =>
      solidos(estado).flatMap(({ id, luz }) =>
        luz === 1 && /^[sz]-(?:decodificador|alu|agu|saltos)-\d$/u.test(id) ? [id] : [],
      );
    expect(encendidas({ ciclo: 2 })).toEqual([
      's-decodificador-0',
      's-alu-0',
      ...[0, 1, 2, 3].map((cual) => `z-decodificador-${String(cual)}`),
      ...[0, 1, 2, 3].map((cual) => `z-alu-${String(cual)}`),
    ]);
    expect(encendidas({ programa: 'cadena', ciclo: 5 })).toEqual(['s-decodificador-0', 's-alu-0', 'z-alu-0']);
    expect(encendidas({ programa: 'lecturas', ciclo: 2 })).toEqual([
      'z-agu-0',
      'z-agu-1',
      'z-agu-2',
      's-decodificador-0',
      's-alu-0',
    ]);
    // Mientras contesta la memoria no calcula nadie.
    expect(encendidas({ programa: 'lecturas', ciclo: 4 })).toEqual([]);
    expect(encendidas({ programa: 'salto', ciclo: 4 })).toEqual(['z-saltos-0', 's-alu-0', 'z-alu-0']);
    expect(encendidas({ programa: 'nulo', ciclo: 7 })).toEqual([]);
    expect(encendidas({ yaDescifradas: true, ciclo: 1 })).toEqual(['s-decodificador-0']);
  });
  it('los papeles dicen qué guarda cada casilla, y cuál ve el programa', () => {
    expect(papeles({ ciclo: 0 })).toEqual(['rax 0*']);
    expect(papeles({ ciclo: 6 })).toEqual(['rsi 9*', 'rdx 16*', 'rax 24*', 'rcx 29*']);
    expect(papeles({ programa: 'parejas', ciclo: 1 })).toEqual([
      'rax 0*',
      'rax ··',
      'rcx ··',
      'rax ··',
      'rdx ··',
    ]);
    expect(papeles({ programa: 'parejas', ciclo: 3 })).toEqual([
      'rax 3*',
      'rcx 3',
      'rax 5',
      'rdx 5',
      'rax 7',
      'rsi ··',
      'rax 9',
      'rdi ··',
    ]);
    // Lo de detrás de la que falla ya estaba calculado, y desaparece con ella.
    expect(papeles({ programa: 'nulo', ciclo: 5 })).toEqual(['rax 0*', 'rcx ··', 'rdx 9', 'rdx 18']);
    expect(papeles({ programa: 'nulo', ciclo: 7 })).toEqual(['rax 0*']);
  });
  it('la que no se puede hacer se queda donde estaba, y las de detrás vuelven al montón', () => {
    const material = (id: string): string | undefined => solido({ programa: 'nulo', ciclo: 7 }, id)?.material;
    expect(['z-ficha-1', 'z-ficha-2', 'z-ficha-3', 'z-ficha-4'].map(material)).toEqual([
      'dato',
      'carton',
      'carton',
      'carton',
    ]);
    const z = (ciclo: number, id: string): number | undefined =>
      solido({ programa: 'nulo', ciclo }, id)?.en[2];
    expect(z(7, 'z-ficha-2')).toBe(z(6, 'z-ficha-2'));
    expect(z(7, 'z-ficha-3')).toBe(z(0, 'z-ficha-3'));
    expect(dice({ programa: 'nulo', ciclo: 7 }, 'z-ciclos')).toEqual(['Zen 4', 'para en el 7']);
  });
  it('por las que se salta no ha pasado, y al final se nota', () => {
    const oscuras = (ciclo: number): readonly string[] =>
      solidos({ programa: 'salto', ciclo }).flatMap(({ id, material }) =>
        id.startsWith('instruccion-') && material === 'carton' ? [id] : [],
      );
    expect(oscuras(5)).toEqual([]);
    expect(oscuras(8)).toEqual(['instruccion-4', 'instruccion-5', 'instruccion-6']);
  });
});

describe('la lámina', () => {
  it('los registros dan los números a las AGU, y no al revés', () => {
    const conAgus = lamina.relaciones.filter(({ desde, hacia }) => [desde, hacia].includes('z-agus'));
    expect(conAgus.map(({ tipo, desde, hacia }) => [tipo, desde, hacia])).toEqual([
      ['alimenta', 'z-registros', 'z-agus'],
    ]);
  });
  it('hay un estado por cada paso de cada recorrido', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, estados]) => [id, estados.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });
  it('cuenta las instrucciones que llevan hechas', () => {
    expect(acabadas(correr(PROGRAMAS.ocho, SENCILLO), 6)).toBe(4);
    expect(acabadas(correr(PROGRAMAS.ocho, ZEN_4), 6)).toBe(8);
  });
});
