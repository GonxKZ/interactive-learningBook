import { describe, expect, it } from 'vitest';
import { IDA_Y_VUELTA, mesaDePropiedades, RECORTE, RECORTE_ESTRICTO, RESTO } from './instrumento.ts';
import { motor, sorteados } from './motor.ts';
import type { Configuracion } from './motor.ts';
import { casoAlAzar, comprobar, masPequenos, tamanoDe, veredictos } from './propiedad.ts';

const MENOR = '-9223372036854775808';
const fuenteDe = ({ funcion, regla }: Configuracion): string => `${funcion}\n${regla}`;

const hastaElFinal = (configuracion: Configuracion) => {
  let estado = motor.iniciar(configuracion);
  let pasos = 0;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
    pasos += 1;
  }
  return { estado, pasos };
};

describe('comprobar una regla escrita en L', () => {
  it('distingue el caso que la cumple, el que no y el que hace fallar a la función', () => {
    expect(comprobar(fuenteDe(RESTO), ['-7', '3'])).toBe('cumple');
    expect(comprobar(fuenteDe(RESTO), [MENOR, '-1'])).toBe('desbordamiento');
    expect(comprobar(fuenteDe(RECORTE_ESTRICTO), ['5', '3'])).toBe('no-cumple');
    expect(veredictos(fuenteDe(RESTO), [MENOR, '-1'])).toEqual(['desbordamiento', 'desbordamiento']);
  });

  it('avisa si lo que se le da no es de L', () => {
    expect(() => comprobar('fn propiedad(', ['1'])).toThrow('no son de L');
  });
});

describe('los casos al azar', () => {
  const muchos = (generador: 'parejo' | 'bordes'): readonly bigint[] => {
    let azar = 1;
    return Array.from({ length: 2000 }, () => {
      const [[texto = ''], sigue] = casoAlAzar(generador, azar, 1);
      azar = sigue;
      return BigInt(texto);
    });
  };

  it('repartidos por igual casi todos son enormes, y con los bordes hay de todos los tamaños', () => {
    const pequenos = (lista: readonly bigint[]): number =>
      lista.filter((n) => n > -1000n && n < 1000n).length;
    expect(pequenos(muchos('parejo'))).toBe(0);
    expect(pequenos(muchos('bordes'))).toBeGreaterThan(600);
  });

  it('caben en 64 bits, y los hay de los dos signos', () => {
    for (const lista of [muchos('parejo'), muchos('bordes')]) {
      expect(lista.every((n) => BigInt.asIntN(64, n) === n)).toBe(true);
      expect(lista.some((n) => n < 0n) && lista.some((n) => n > 0n)).toBe(true);
    }
  });
});

describe('encoger', () => {
  it('propone solo casos más pequeños, y ninguno si ya es cero', () => {
    expect(masPequenos(['0', '0'])).toEqual([]);
    expect(masPequenos(['3', '0']).map((caso) => caso[0])).toEqual(['0', '1', '-1', '2', '-2']);
    for (const caso of masPequenos([MENOR, '12']))
      expect(tamanoDe(caso)).toBeLessThan(tamanoDe([MENOR, '12']));
  });

  it('llega al primer entero que un `Num` no puede guardar', () => {
    const { estado, pasos } = hastaElFinal(IDA_Y_VUELTA);
    expect(estado.primero?.caso).toEqual(['227482547932825992']);
    expect(estado.menor).toEqual({ caso: [String(2n ** 53n + 1n)], veredicto: 'no-cumple' });
    expect(pasos).toBeLessThan(60);
    // El que salió, uno por cada paso en el que encoge, y ninguno en el último, que solo mira que no quede otro.
    expect(estado.camino).toHaveLength(pasos - 1);
    expect(estado.camino.at(-1)).toEqual(estado.menor?.caso);
  });
});

describe('los que han salido', () => {
  it('se vuelven a sacar con la semilla, sin los que propone el lector', () => {
    let estado = motor.iniciar(RESTO);
    expect(sorteados(estado)).toEqual([]);
    ({ estado } = motor.reducir(estado, { tipo: 'prueba' }));
    const cincuenta = sorteados(estado);
    expect(cincuenta).toHaveLength(RESTO.lote);
    expect(cincuenta.at(-1)).toEqual(estado.ultimo?.caso);
    ({ estado } = motor.reducir(estado, { tipo: 'propone', caso: ['7', '2'] }));
    expect(sorteados(estado)).toEqual(cincuenta);
    expect(estado.propuestos).toEqual([{ caso: ['7', '2'], veredicto: 'cumple' }]);
  });
});

describe('las escenas', () => {
  it('con los números repartidos por igual no sale el caso, y con los bordes sí', () => {
    const bordes = hastaElFinal(RESTO).estado;
    expect([bordes.probados, bordes.menor?.caso]).toEqual([213, [MENOR, '-1']]);
    const parejo = hastaElFinal({ ...RESTO, generador: 'parejo' }).estado;
    expect([parejo.probados, parejo.menor]).toEqual([2000, null]);
  });

  it('la regla floja da por buena una función que está mal', () => {
    expect(hastaElFinal(RECORTE).estado.menor).toBeNull();
    expect(hastaElFinal(RECORTE_ESTRICTO).estado.menor?.caso).toEqual(['2', '1']);
  });

  it('todas acaban antes de su horizonte', () => {
    for (const { configuracion, comparar, horizonte } of mesaDePropiedades.escenarios)
      for (const una of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])])
        expect(hastaElFinal(una).pasos).toBeLessThanOrEqual(horizonte);
  });
});

describe('proponer un caso', () => {
  it('sirve de punto de partida si no cumple la regla', () => {
    const estado = motor.iniciar({ ...RESTO, generador: 'parejo' });
    const paso = motor.reducir(estado, { tipo: 'propone', caso: [MENOR, '-1'] });
    expect(paso.estado.menor?.veredicto).toBe('desbordamiento');
    expect(motor.reducir(paso.estado, { tipo: 'prueba' }).estado.acabado).toBe(true);
  });

  it('no cambia nada si no es un entero de 64 bits', () => {
    const estado = motor.iniciar(RESTO);
    for (const caso of [['1'], ['1', 'dos'], ['9223372036854775808', '1']]) {
      const paso = motor.reducir(estado, { tipo: 'propone', caso });
      expect(paso.estado).toBe(estado);
      expect(paso.sucesos.map(({ tipo }) => tipo)).toEqual(['no-es-un-caso']);
    }
  });

  it('un caso peor que el que había no lo sustituye', () => {
    const { estado } = hastaElFinal(RECORTE_ESTRICTO);
    const { menor, acabado } = motor.reducir(estado, { tipo: 'propone', caso: ['900', '1'] }).estado;
    expect([menor?.caso, acabado]).toEqual([['2', '1'], true]);
  });
});
