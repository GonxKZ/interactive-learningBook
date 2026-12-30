import { describe, expect, it } from 'vitest';
import lamina from '../../contenido/laminas/lam-modos-del-procesador-y-puertas-de-entrada/lamina.ts';
import {
  DEL_PROGRAMA,
  estadoDelPaso,
  huecoDe,
  montaje,
  REPOSO,
} from '../../contenido/laminas/lam-modos-del-procesador-y-puertas-de-entrada/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-modos-del-procesador-y-puertas-de-entrada/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { letrasQueSeSalen } from './solidos.ts';

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ pieza }, paso) => ({ recorrido: id, paso, pieza })),
);
const TODOS: readonly Estado[] = [
  REPOSO,
  ...PASOS.map(({ recorrido, paso }) => estadoDelPaso(recorrido, paso)),
];
const buscar = (estado: Estado, id: string): Solido => {
  const hallado = montaje(estado).solidos.find((solido) => solido.id === id);
  if (hallado === undefined) throw new Error(`No está ${id}`);
  return hallado;
};
/** Los pasos se cuentan desde 1, como en la lámina. */
const en = (recorrido: string, paso: number): Estado => estadoDelPaso(recorrido, paso - 1);
const alto = (solido: Solido): number => ('mide' in solido ? solido.mide[1] : 0);
/** El núcleo está detrás de la pared y encima de ella. El resto, delante. */
const estaEnElNucleo = ([, y, z]: V3): boolean => z < 0 && y > 8;

describe('el montaje de los modos del procesador', () => {
  it('conserva los mismos sólidos en todos los pasos, para que se muevan y no aparezcan', () => {
    const [reposo, ...otros] = TODOS.map((estado) => montaje(estado).solidos.map(({ id }) => id));
    expect(new Set(reposo).size).toBe(reposo?.length);
    for (const otro of otros) expect(otro).toEqual(reposo);
  });

  it('en cada paso se enciende la pieza de la que se habla', () => {
    for (const { recorrido, paso, pieza } of PASOS) {
      const suyos = montaje(estadoDelPaso(recorrido, paso)).solidos.filter((uno) => uno.pieza === pieza);
      expect(
        suyos.some(({ luz }) => (luz ?? 0) >= 0.8),
        `${recorrido} ${String(paso + 1)}`,
      ).toBe(true);
    }
  });

  it('en cada paso cambia de sitio, de tamaño o de texto algo más que la luz', () => {
    const sinLuz = (estado: Estado): string =>
      JSON.stringify(montaje(estado).solidos.map(({ luz: _, pieza: __, ...resto }) => resto));
    for (const { id, pasos } of lamina.recorridos)
      pasos.slice(1).forEach((_, i) => {
        expect(sinLuz(estadoDelPaso(id, i + 1)), `${id} ${String(i + 2)}`).not.toBe(
          sinLuz(estadoDelPaso(id, i)),
        );
      });
  });

  it('la letra cabe en su papel', () => {
    for (const estado of TODOS) expect(letrasQueSeSalen(montaje(estado).solidos)).toEqual([]);
  });
});

describe('la pared', () => {
  it('tiene 256 puertas, contando las cuatro que se abren', () => {
    const { solidos } = montaje(REPOSO);
    const cuantas = solidos
      .filter(({ id }) => id.startsWith('puertas-de-'))
      .map(({ copias }) => {
        const [x, y, z] = copias?.cuantas ?? [1, 1, 1];
        return x * y * z - (copias?.menos === undefined ? 0 : 1);
      });
    const sueltas = solidos.filter(({ id }) => /^puerta-(?:8|13|14|reloj)$/u.test(id));
    expect(cuantas.reduce((total, una) => total + una, 0) + sueltas.length).toBe(256);
  });

  it('cada fallo tiene la suya en la fila de Intel, contando desde el 0, y la del reloj está en otra', () => {
    const [ocho, trece, catorce, reloj] = (['8', '13', '14', 'reloj'] as const).map(huecoDe);
    expect(ocho?.base).toBe(catorce?.base);
    expect(trece?.base).toBe(catorce?.base);
    expect(reloj?.base).toBeLessThan(trece?.base ?? 0);
    const primeras = buscar(REPOSO, 'puertas-de-fallos');
    const paso = primeras.copias?.paso[0] ?? 0;
    expect(ocho?.x).toBeCloseTo(primeras.en[0] + 8 * paso);
    expect(trece?.x).toBeCloseTo(primeras.en[0] + 13 * paso);
    expect(catorce?.x).toBeCloseTo(primeras.en[0] + 14 * paso);
  });

  it('solo se abre la puerta por la que se entra, y con `syscall` ninguna', () => {
    const abiertas = (estado: Estado): readonly string[] =>
      ['8', '13', '14', 'reloj'].filter((cual) => (buscar(estado, `puerta-${cual}`).giro?.[1] ?? 0) !== 0);
    expect(abiertas(en('tropezar', 3))).toEqual(['13']);
    expect(abiertas(en('colarse', 3))).toEqual(['14']);
    expect(abiertas(en('interrumpir', 2))).toEqual(['reloj']);
    for (const paso of [1, 2, 3, 4, 5]) expect(abiertas(en('pedir', paso))).toEqual([]);
    for (const paso of [1, 2, 3, 4]) expect(abiertas(en('volver', paso))).toEqual([]);
    for (const paso of [1, 2, 3, 4, 5]) expect(abiertas(en('sin-tabla', paso))).toEqual([]);
  });

  it('llamar con `int` a la 14 no la abre: se mira su nivel y se abre la 13', () => {
    const abiertas = [1, 2, 3, 4].map((paso) => en('llamar-con-int', paso).puerta);
    expect(abiertas).toEqual([null, null, null, '13']);
    const nivel = (paso: number): number => alto(buscar(en('llamar-con-int', paso), 'quien-llama'));
    expect(nivel(3)).toBeGreaterThan(nivel(2));
  });

  it('con una tabla que no mide nada, el hilo de `IDTR` no llega a la pared', () => {
    const llega = (estado: Estado): boolean => {
      const suyo = buscar(estado, 'de-idtr-a-la-tabla');
      return suyo.forma === 'hilo' && Math.abs(suyo.hasta[1] - suyo.en[1]) > 1;
    };
    expect(llega(REPOSO)).toBe(true);
    for (const paso of [1, 2, 3, 4]) expect(llega(en('sin-tabla', paso))).toBe(false);
    expect(buscar(en('sin-tabla', 2), 'lo-que-dice-idtr').impresos?.[0]?.texto).toBe('tabla · 0');
  });
});

describe('quién entra, y con qué permiso', () => {
  it('la bola no está en el núcleo sin el permiso, y mientras lo tiene lo lleva puesto', () => {
    for (const estado of TODOS) {
      const [bola, permiso] = [buscar(estado, 'bola').en, buscar(estado, 'permiso').en];
      expect(bola[0] === permiso[0] && bola[2] === permiso[2]).toBe(estado.nivel === 0);
      if (estaEnElNucleo(bola)) expect(estado.nivel).toBe(0);
    }
  });

  it('el número del nivel que vale es el que está levantado', () => {
    for (const estado of TODOS) {
      const [tres, cero] = [buscar(estado, 'placa-del-3'), buscar(estado, 'placa-del-0')];
      expect(alto(tres) > alto(cero)).toBe(estado.nivel === 3);
    }
  });

  it('un salto al núcleo se queda en la pared, y el nivel no cambia', () => {
    const topa = en('colarse', 2);
    expect(topa.nivel).toBe(3);
    expect(estaEnElNucleo(buscar(topa, 'bola').en)).toBe(false);
    const salto = buscar(topa, 'salto-al-nucleo');
    expect(salto.forma === 'hilo' ? salto.hasta[2] : -1).toBeGreaterThan(0);
  });
});

describe('lo que se guarda del programa', () => {
  const cruzan = (estado: Estado): readonly string[] =>
    [...DEL_PROGRAMA.map((cual) => `valor-de-${cual}`), 'codigo-de-error'].filter((id) =>
      estaEnElNucleo(buscar(estado, id).en),
    );
  it('por la tabla cruzan cinco registros a la pila, y el código de error solo si es un fallo', () => {
    const cinco = DEL_PROGRAMA.map((cual) => `valor-de-${cual}`);
    expect(cruzan(en('tropezar', 4))).toEqual([]);
    expect(cruzan(en('tropezar', 5))).toEqual([...cinco, 'codigo-de-error']);
    expect(cruzan(en('colarse', 4))).toEqual([...cinco, 'codigo-de-error']);
    expect(cruzan(en('interrumpir', 4))).toEqual(cinco);
  });
  it('en la pila queda más arriba lo último que se apila', () => {
    const alturas = DEL_PROGRAMA.map((cual) => buscar(en('tropezar', 5), `valor-de-${cual}`).en[1]);
    expect(alturas).toEqual(alturas.toSorted((a, b) => a - b));
    expect(new Set(alturas).size).toBe(5);
  });
  it('con `syscall` no cruza nada: la dirección de vuelta va a `rcx` y las banderas, a `r11`', () => {
    const dentro = en('pedir', 5);
    expect(cruzan(dentro)).toEqual([]);
    for (const [copia, registro] of [
      ['valor-de-copia-de-rip', 'casilla-de-rcx'],
      ['valor-de-copia-de-rflags', 'casilla-de-r11'],
    ] as const)
      expect(buscar(dentro, copia).en[0]).toBe(buscar(dentro, registro).en[0]);
  });
  it('se apagan las banderas marcadas, y entre ellas la de las interrupciones', () => {
    expect(bajas(en('pedir', 3))).toEqual([]);
    const apagadas = bajas(en('pedir', 4));
    expect(DE_INTERRUPCIONES).toHaveLength(1);
    expect(apagadas).toEqual(expect.arrayContaining(DE_INTERRUPCIONES));
    const marcas = [0, 1, 2].map((i) => buscar(REPOSO, `marca-${String(i)}`).en[0]);
    expect(apagadas.map((i) => buscar(REPOSO, `bandera-${String(i)}`).en[0])).toEqual(marcas);
  });
});

it('la dirección de la rutina sale de los tres trozos de su puerta', () => {
  const junta = en('colarse', 4);
  const trozos = ['alto', 'medio', 'bajo'].map((cual) => buscar(junta, `trozo-${cual}`));
  expect(new Set(trozos.map((uno) => uno.en[2])).size).toBe(1);
  // De los bits de más peso a los de menos, y uno al lado de otro.
  expect(trozos.map(({ impresos }) => impresos?.[0]?.texto)).toEqual(['63…32', '31…16', '15…0']);
  const bordes = trozos.map((uno) =>
    'mide' in uno ? [uno.en[0] - uno.mide[0] / 2, uno.en[0] + uno.mide[0] / 2] : [],
  );
  expect((bordes[1]?.[0] ?? 0) - (bordes[0]?.[1] ?? 0)).toBeCloseTo(0.12);
  expect((bordes[2]?.[0] ?? 0) - (bordes[1]?.[1] ?? 0)).toBeCloseTo(0.12);
});

it('la señal cae sobre la instrucción que la ha causado, y el reloj no manda ninguna', () => {
  for (const [recorrido, paso, texto] of [
    ['tropezar', 6, 'señal'],
    ['colarse', 5, 'SIGSEGV'],
  ] as const) {
    const estado = en(recorrido, paso);
    const senal = buscar(estado, 'senal');
    expect(senal.impresos?.[0]?.texto).toBe(texto);
    expect(senal.en[0]).toBe(buscar(estado, `instruccion-${estado.instruccion}`).en[0]);
  }
  expect(buscar(en('interrumpir', 5), 'senal').impresos).toEqual([]);
});

/** Si una caja está entera dentro de otra. El suelo de cada una es su base. */
const cabeDentro = (una: Solido, otra: Solido): boolean => {
  if (!('mide' in una) || !('mide' in otra)) return false;
  const [ancho, alta, fondo] = una.mide;
  return (
    Math.abs(una.en[0] - otra.en[0]) + ancho / 2 <= otra.mide[0] / 2 &&
    Math.abs(una.en[2] - otra.en[2]) + fondo / 2 <= otra.mide[2] / 2 &&
    una.en[1] >= otra.en[1] &&
    una.en[1] + alta <= otra.en[1] + otra.mide[1]
  );
};
/** Las banderas que están bajas, por su sitio. */
const bajas = (estado: Estado): readonly number[] =>
  Array.from({ length: 8 }, (_, i) => i).filter((i) => alto(buscar(estado, `bandera-${String(i)}`)) < 0.2);
const DE_INTERRUPCIONES = Array.from({ length: 8 }, (_, i) => i).filter(
  (i) => buscar(REPOSO, `bandera-${String(i)}`).impresos?.[0]?.texto === 'IF',
);
/** Adónde llega el hilo que dice qué pila se está usando. */
const pilaEnUso = (estado: Estado): V3 => {
  const suyo = buscar(estado, 'pila-en-uso');
  if (suyo.forma !== 'hilo') throw new Error('La pila en uso se dice con un hilo');
  return suyo.hasta;
};

describe('la vuelta de una petición', () => {
  it('la pila la cambia el núcleo antes de salir, y el nivel y la dirección, `sysret` a la vez', () => {
    const antes = en('volver', 1);
    expect(estaEnElNucleo(pilaEnUso(antes))).toBe(true);
    const conSuPila = en('volver', 2);
    expect(estaEnElNucleo(pilaEnUso(conSuPila))).toBe(false);
    expect(estaEnElNucleo(buscar(conSuPila, 'bola').en)).toBe(true);
    expect(bajas(conSuPila)).toEqual(expect.arrayContaining(DE_INTERRUPCIONES));
    const fuera = en('volver', 3);
    expect(fuera.nivel).toBe(3);
    expect(estaEnElNucleo(buscar(fuera, 'bola').en)).toBe(false);
  });
  it('al acabar no queda nada en los registros ni en la pila, y las banderas son las de antes', () => {
    const fin = en('volver', 4);
    expect(bajas(fin)).toEqual([]);
    expect(buscar(fin, 'valor-de-copia-de-rip').en).toEqual(buscar(REPOSO, 'valor-de-copia-de-rip').en);
    expect(buscar(fin, 'de-antes-0').en).toEqual(buscar(REPOSO, 'de-antes-0').en);
  });
});

it('un fallo que se arregla no manda ninguna señal, y se vuelve a la misma instrucción', () => {
  const pasos = [1, 2, 3, 4, 5, 6].map((paso) => en('arreglar', paso));
  for (const estado of pasos) expect(buscar(estado, 'senal').impresos).toEqual([]);
  const bola = (estado: Estado | undefined): V3 | undefined => estado && buscar(estado, 'bola').en;
  expect(bola(pasos[4])).toEqual(bola(pasos[0]));
  expect(estaEnElNucleo(buscar(en('arreglar', 3), 'pagina-del-disco').en)).toBe(false);
  expect(estaEnElNucleo(buscar(en('arreglar', 4), 'pagina-del-disco').en)).toBe(true);
});

it('el código de error dice a qué puerta se llamaba: 14 por 8, más 2', () => {
  const texto = (estado: Estado): string | undefined =>
    buscar(estado, 'codigo-de-error').impresos?.[0]?.texto;
  expect(texto(en('llamar-con-int', 4))).toBe('114');
  expect(texto(en('tropezar', 5))).toBe('error');
});

describe('un aviso que llega con las interrupciones apagadas', () => {
  it('no abre su puerta hasta que `IF` vuelve a estar encendida', () => {
    for (const paso of [1, 2, 3, 4, 5, 6]) {
      const estado = en('esperar', paso);
      const apagada = DE_INTERRUPCIONES.every((i) => bajas(estado).includes(i));
      if (apagada) expect(estado.puerta, `paso ${String(paso)}`).toBeNull();
    }
    expect(en('esperar', 2).suenaElReloj).toBe(true);
    expect(en('esperar', 4).puerta).toBe('reloj');
  });
  it('no cambia de pila ni de nivel: lo que se apunta va encima de lo que había', () => {
    const [antes, despues] = [en('esperar', 4), en('esperar', 5)];
    expect(antes.nivel).toBe(0);
    expect(pilaEnUso(despues)).toEqual(pilaEnUso(antes));
    const yaEstaba = buscar(despues, 'de-antes-0').en;
    for (const cual of DEL_PROGRAMA) {
      const { en: sitio } = buscar(despues, `valor-de-${cual}`);
      expect(sitio[0]).toBe(yaEstaba[0]);
      expect(sitio[1]).toBeGreaterThan(yaEstaba[1]);
    }
  });
});

describe('la pila del núcleo, llena', () => {
  it('los cinco valores no caben en sus escalones, que están todos ocupados', () => {
    const lleno = en('sin-sitio', 3);
    const ocupados = [0, 1, 2, 3, 4, 5].map((i) => buscar(lleno, `de-antes-${String(i)}`));
    expect(ocupados.every(({ impresos }) => impresos?.[0]?.texto === 'antes')).toBe(true);
    const bandeja = buscar(lleno, 'bandeja-de-la-pila');
    const borde = bandeja.en[2] - ('mide' in bandeja ? bandeja.mide[2] / 2 : 0);
    for (const cual of DEL_PROGRAMA) expect(buscar(lleno, `valor-de-${cual}`).en[2]).toBeLessThan(borde);
  });
  it('por la puerta 8 van a la pila aparte, y la otra se queda como estaba', () => {
    expect(en('sin-sitio', 4).puerta).toBe('8');
    const limpia = en('sin-sitio', 5);
    const x = buscar(limpia, 'escalon-aparte-0').en[0];
    for (const cual of DEL_PROGRAMA) expect(buscar(limpia, `valor-de-${cual}`).en[0]).toBe(x);
    expect(pilaEnUso(limpia)[0]).toBe(x);
    expect(buscar(limpia, 'de-antes-5').impresos?.[0]?.texto).toBe('antes');
    expect(buscar(limpia, 'que-pila').impresos?.[0]?.texto).toBe('IST 1');
    expect(buscar(REPOSO, 'que-pila').impresos?.[0]?.texto).toBe('IST 0');
  });
});

it('hasta que hay un programa no asoma nada suyo', () => {
  for (const paso of [1, 2, 3, 4]) {
    const estado = en('preparar', paso);
    const terrazas = ['terraza-del-nivel-3', 'terraza-de-los-aparatos'].map((id) => buscar(estado, id));
    const suyos = montaje(estado).solidos.filter(({ id }) =>
      /^(?:instruccion|casilla|bandeja-del-programa|pila-del-programa)/u.test(id),
    );
    expect(suyos.length).toBeGreaterThan(10);
    for (const suyo of suyos)
      expect(
        terrazas.some((terraza) => cabeDentro(suyo, terraza)),
        `${suyo.id}, paso ${String(paso)}`,
      ).toBe(true);
  }
});

it('sin tabla no se entra en ninguna rutina, y se acaba donde empieza el arranque', () => {
  const pasos = [1, 2, 3, 4, 5].map((paso) => en('sin-tabla', paso));
  expect(pasos.map(({ va }) => va)).not.toContain('rutina');
  expect(buscar(en('sin-tabla', 5), 'bola').en).toEqual(buscar(en('preparar', 1), 'bola').en);
});
