/**
 * Los grafos de la lámina se calculan aquí de verdad. Se lee lo que hay dibujado en un paso, con sus nodos y sus cables,
 * se le aplica la regla del caso y tiene que acabar como lo que se dibuja en el último, con las mismas sumas y los mismos
 * productos.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-reduccion-de-grafos/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-reduccion-de-grafos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-reduccion-de-grafos/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-reduccion-de-grafos/relatos.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { esquinasDelLetrero, letrerosDe } from '#dominio/libro/legible.ts';
import { miradaDe } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import type { V3 } from '#dominio/montaje/montaje.ts';
import maquina from '../../ejemplos/evaluacion-perezosa/maquina/resultados.json';

const capitulo = readFileSync('contenido/v5/evaluacion-perezosa.mdx', 'utf8');
const LADOS = ['izq', 'der'] as const;
const ES_NUMERO = /^\d+$/u;

const pasosDe = (id: string): readonly Estado[] =>
  lamina.recorridos
    .filter((uno) => uno.id === id)
    .flatMap(({ pasos }) => pasos.map((_, i) => estadoDelPaso(id, i)));
const elPaso = (id: string, cual: number): Estado => {
  const estado = pasosDe(id).at(cual);
  if (estado === undefined) throw new RangeError(`«${id}» no tiene el paso ${String(cual)}`);
  return estado;
};
const CASOS = lamina.recorridos.map(({ id }) => id);

/** Lo que dice ahora un nodo, que es lo de su última ficha. */
const diceAhora = ({ nodos }: Estado, id: string): string | undefined => nodos[id]?.fichas.at(-1)?.dice;
const enLaPila = ({ pila }: Estado): readonly string[] => pila.map(({ dice }) => dice);
const textos = (estado: Estado): readonly string[] =>
  montaje(estado).solidos.flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));

interface Nodo {
  dice: string;
  van: readonly string[];
}
type Grafo = Map<string, Nodo>;
const grafoDe = ({ nodos, cables }: Estado): Grafo =>
  new Map(
    Object.entries(nodos).flatMap(([id, nodo]): readonly [string, Nodo][] =>
      nodo === null
        ? []
        : [
            [
              id,
              {
                dice: nodo.fichas.at(-1)?.dice ?? '',
                van: LADOS.flatMap((lado) => cables[`${id}/${lado}`]?.a ?? []),
              },
            ],
          ],
    ),
  );

interface Reglas {
  /** El resultado se escribe en el nodo de la cuenta. */
  readonly escribe?: boolean;
  /** Cada uso de un argumento se lleva su copia. */
  readonly copia?: boolean;
}
interface Cuentas {
  readonly valen: readonly number[];
  readonly sumas: number;
  readonly productos: number;
  /** Las veces que se ha cambiado una llamada por lo que hace. */
  readonly llamadas: number;
  /** Las que han llegado a estar esperando a la vez. */
  readonly esperan: number;
}

/** Calcula las raíces que se le dicen, por orden, y cambia el grafo según lo va haciendo. */
function calcular(
  grafo: Grafo,
  raices: readonly string[],
  { escribe = true, copia = false }: Reglas = {},
): Cuentas {
  const hechas = { '+': 0, '*': 0, llamadas: 0 };
  const enEllo = new Set<string>();
  let [ahora, esperan, copias] = [0, 0, 0];

  const elNodo = (id: string): Nodo => {
    const nodo = grafo.get(id);
    if (nodo === undefined) throw new RangeError(`No hay ningún nodo «${id}»`);
    return nodo;
  };
  const copiar = (id: string): string => {
    const { dice, van } = elNodo(id);
    copias += 1;
    const nuevo = `${id}~${String(copias)}`;
    grafo.set(nuevo, { dice, van: van.map(copiar) });
    return nuevo;
  };
  const operar = (signo: string, a: number, b: number): number => {
    if (signo === '+') hechas['+'] += 1;
    else if (signo === '*') hechas['*'] += 1;
    if (signo === '/' && b === 0) throw new RangeError('no se puede dividir entre 0');
    return signo === '+' ? a + b : signo === '*' ? a * b : a / b;
  };
  /** Los números que lleva escritos, y por cada hueco, lo que valga el nodo al que va su cable. */
  const reducir = ({ dice, van }: Nodo): number => {
    const [, a = '', signo = '', b = ''] = /^(\S+) +([+*/]) +(\S+)$/u.exec(dice) ?? [];
    if (signo === '') throw new RangeError(`No sé calcular «${dice}»`);
    let usados = 0;
    const [uno = 0, otro = 0] = [a, b].map((parte) => {
      if (ES_NUMERO.test(parte)) return Number(parte);
      const destino = van[usados];
      usados += 1;
      if (destino === undefined) throw new RangeError(`A «${dice}» le falta un cable`);
      if (ES_NUMERO.test(elNodo(destino).dice)) return Number(elNodo(destino).dice);
      ahora += 1;
      esperan = Math.max(esperan, ahora);
      const sale = valor(destino);
      ahora -= 1;
      return sale;
    });
    return operar(signo, uno, otro);
  };
  const valor = (id: string): number => {
    const nodo = elNodo(id);
    const [primero = '', segundo = primero] = nodo.van;
    if (ES_NUMERO.test(nodo.dice)) return Number(nodo.dice);
    if (nodo.dice === 'está allí') return valor(primero);
    if (enEllo.has(id)) throw new RangeError('se necesita a sí misma');
    if (nodo.dice === 'primero' || nodo.dice === 'segundo') {
      hechas.llamadas += 1;
      nodo.van = [nodo.dice === 'primero' ? primero : segundo];
      nodo.dice = 'está allí';
      return valor(id);
    }
    if (nodo.dice === 'cuadrado') {
      hechas.llamadas += 1;
      nodo.dice = 'x * x';
      nodo.van = [primero, copia ? copiar(primero) : primero];
    }
    enEllo.add(id);
    const sale = reducir(nodo);
    enEllo.delete(id);
    if (escribe) nodo.dice = String(sale);
    return sale;
  };

  const valen = raices.map(valor);
  return { valen, sumas: hechas['+'], productos: hechas['*'], llamadas: hechas.llamadas, esperan };
}

/** Lo que se ha hecho entre un paso y el último, según el marcador de la lámina. */
function hechoDesde(caso: string, paso: number): { sumas: number; productos: number } {
  const [antes, luego] = [elPaso(caso, paso).hechas, elPaso(caso, -1).hechas];
  return { sumas: luego[0] - antes[0], productos: luego[1] - antes[1] };
}

interface Prueba {
  readonly caso: string;
  /** Desde qué paso se calcula, contado desde 0. */
  readonly desde: number;
  readonly raices: readonly string[];
  readonly reglas?: Reglas;
  readonly sale: string;
}
const CALCULADOS: readonly Prueba[] = [
  { caso: 'tres-pasos', desde: 0, raices: ['r'], sale: 'print(49)' },
  { caso: 'copiada', desde: 0, raices: ['r'], sale: 'print(49)' },
  { caso: 'sin-escribirlo', desde: 0, raices: ['r'], reglas: { escribe: false }, sale: 'print(49)' },
  { caso: 'cuadrado-de-cuadrado', desde: 0, raices: ['r'], sale: 'print(2401)' },
  { caso: 'cuatro-que-esperan', desde: 0, raices: ['t4'], sale: 'print(10)' },
  { caso: 'por-la-indireccion', desde: 0, raices: ['p'], sale: 'print(16)' },
  { caso: 'la-cuenta-copiada', desde: 1, raices: ['p', 'q'], sale: 'print(16, 17)' },
  { caso: 'dos-seguidas', desde: 0, raices: ['p'], sale: 'print(16)' },
];

describe.each(CALCULADOS)('$caso, calculado', ({ caso, desde, raices, reglas, sale }) => {
  const grafo = grafoDe(elPaso(caso, desde));
  const cuentas = calcular(grafo, raices, reglas);

  it('hace las sumas y los productos que apunta el marcador', () => {
    const { sumas, productos } = cuentas;
    expect({ sumas, productos }).toEqual(hechoDesde(caso, desde));
  });

  it('acaba con lo que se imprime', () => {
    expect(`print(${cuentas.valen.join(', ')})`).toBe(sale);
    expect(enLaPila(elPaso(caso, -1))).toEqual([sale]);
  });

  it('da en cada nodo el número que se ha escrito en su ficha', () => {
    const final = elPaso(caso, -1);
    const escritos = Object.keys(final.nodos).flatMap((id) => {
      const dice = diceAhora(final, id) ?? '';
      return ES_NUMERO.test(dice) && grafo.has(id) ? [[id, dice]] : [];
    });
    expect(escritos.length).toBeGreaterThan(0);
    expect(escritos).toEqual(
      escritos.map(([id = '']) => [id, String(calcular(grafo, [id], reglas).valen[0])]),
    );
  });
});

describe('lo que cambia de un caso a otro', () => {
  const total = (caso: string): readonly [number, number] => elPaso(caso, -1).hechas;

  it('para sumar una sola vez hacen falta la flecha y escribir encima', () => {
    expect(total('tres-pasos')).toEqual([1, 1]);
    expect(total('copiada')).toEqual([2, 1]);
    expect(total('sin-escribirlo')).toEqual([2, 1]);
  });

  it('con un cuadrado dentro de otro son cinco pasos, y copiando, diez', () => {
    const pasos = (reglas: Reglas): number => {
      const grafo = grafoDe(elPaso('cuadrado-de-cuadrado', 0));
      const { sumas, productos, llamadas } = calcular(grafo, ['r'], reglas);
      return sumas + productos + llamadas;
    };
    expect([pasos({}), pasos({ copia: true })]).toEqual([5, 10]);
  });

  it('con la indirección se multiplica una vez, y con la cuenta copiada, dos', () => {
    const productos = [0, 1].map(
      (paso) => calcular(grafoDe(elPaso('la-cuenta-copiada', paso)), ['p', 'q']).productos,
    );
    expect(productos).toEqual([1, 2]);
  });

  it('si se calcula todo antes de entrar, la división se intenta', () => {
    const [primero, , , ultimo] = pasosDe('por-valor');
    if (primero === undefined || ultimo === undefined) throw new Error('Le faltan pasos');
    // Los argumentos están hechos y las dos llamadas siguen sin tocar.
    expect(['r', 's'].map((id) => diceAhora(primero, id))).toEqual(['cuadrado', '7']);
    expect(['p', 'c', 'd'].map((id) => diceAhora(ultimo, id))).toEqual(['primero', '16', 'error']);
    expect(() => calcular(grafoDe(elPaso('por-la-indireccion', 0)), ['d'])).toThrow('entre 0');
  });

  it('y si es la división la que se pide, falla sin que se haya multiplicado nada', () => {
    const grafo = grafoDe(elPaso('pedir-la-division', 0));
    expect(() => calcular(grafo, ['p'])).toThrow('entre 0');
    expect(total('pedir-la-division')).toEqual([0, 0]);
  });
});

describe('los que se señalan a sí mismos', () => {
  it('la suma vuelve a entrar en ella antes de acabar, y llena la pila', () => {
    const [primero, segundo] = pasosDe('se-necesita-a-si-misma');
    if (primero === undefined || segundo === undefined) throw new Error('Le faltan pasos');
    expect(() => calcular(grafoDe(primero), ['a'])).toThrow('a sí misma');
    const mayor = Math.max(...CASOS.flatMap((caso) => pasosDe(caso).map(({ pila }) => pila.length)));
    expect(segundo.pila).toHaveLength(mayor);
  });

  it('la lista da un 1 cada vez, y siempre es el mismo nodo', () => {
    const grafo = grafoDe(elPaso('lista-de-unos', 0));
    expect(grafo.get('u')).toEqual({ dice: '1, resto', van: ['u'] });
    expect(enLaPila(elPaso('lista-de-unos', -1))).toEqual(['print(1, 1, 1)']);
  });
});

describe('la pila', () => {
  /** Los casos en los que la raíz se calcula por el orden de siempre. */
  const DE_FUERA_ADENTRO = CALCULADOS.filter(({ desde }) => desde === 0);

  it.each(DE_FUERA_ADENTRO)(
    'en $caso llega tan hondo como cuentas hay esperando',
    ({ caso, raices, reglas }) => {
      const { esperan } = calcular(grafoDe(elPaso(caso, 0)), raices, reglas);
      expect(Math.max(...pasosDe(caso).map(({ pila }) => pila.length))).toBe(esperan + 1);
    },
  );

  it('cada ficha se dibuja en su escalón, y es de la cuenta que espera en él. La de arriba, de quien pide', () => {
    for (const estado of [REPOSO, ...CASOS.flatMap(pasosDe)]) {
      const altos = estado.pila.map(({ dice, pieza }, i) => {
        const una = montaje(estado).solidos.find(({ id }) => id === `pila/${String(i)}`);
        expect(una?.impresos?.map(({ texto }) => texto)).toEqual([dice]);
        expect(una?.pieza).toBe(pieza);
        return una?.en[1] ?? 0;
      });
      expect(altos).toEqual([...altos].sort((a, b) => b - a));
      expect(estado.pila.map(({ pieza }, i) => (pieza === 'quien-pide') === (i === 0))).not.toContain(false);
    }
  });
});

describe('en todos los pasos', () => {
  const TODOS = [
    { donde: 'en el papel', estado: REPOSO },
    ...CASOS.flatMap((caso) =>
      pasosDe(caso).map((estado, i) => ({ donde: `${caso} ${String(i + 1)}`, estado })),
    ),
  ];

  it.each(TODOS)('$donde: cada cable va de una ficha que está a un nodo que está', ({ estado }) => {
    const hay = (id: string): boolean => (id === 'pila' ? estado.pila.length > 0 : Boolean(estado.nodos[id]));
    const sueltos = Object.entries(estado.cables).filter(
      ([id, cable]) => cable !== null && !(hay(id.split('/')[0] ?? '') && hay(cable.a)),
    );
    expect(sueltos).toEqual([]);
  });

  it.each(TODOS)('$donde: sobra el nodo al que no se llega desde la pila, y ningún otro', ({ estado }) => {
    const grafo = grafoDe(estado);
    const llegan = new Set<string>();
    const seguir = (id: string): void => {
      if (llegan.has(id)) return;
      llegan.add(id);
      grafo.get(id)?.van.forEach(seguir);
    };
    for (const [id, cable] of Object.entries(estado.cables))
      if (cable !== null && id.startsWith('pila/')) seguir(cable.a);
    const sobran = Object.entries(estado.nodos).flatMap(([id, nodo]) => (nodo?.suelto === true ? [id] : []));
    expect(sobran).toEqual([...grafo.keys()].filter((id) => !llegan.has(id)));
  });

  it.each(CASOS)('en %s las fichas se ponen encima, y detrás de un valor no va nada', (caso) => {
    const estados = pasosDe(caso);
    for (const [i, { nodos }] of estados.entries())
      for (const [id, nodo] of Object.entries(nodos)) {
        if (nodo === null) continue;
        const antes = estados[i - 1]?.nodos[id];
        const habia = antes?.fichas.map(({ dice }) => dice) ?? [];
        // Solo se vacía el sitio de un nodo que ya sobraba, y eso lo hace el recolector.
        if (nodo.fichas.length === 0) expect([id, antes?.suelto]).toEqual([id, true]);
        else expect(nodo.fichas.map(({ dice }) => dice).slice(0, habia.length)).toEqual(habia);
        expect(nodo.fichas.slice(0, -1).filter(({ clase }) => clase === 'valor')).toEqual([]);
        expect(nodo.fichas.length).toBeLessThanOrEqual(nodo.caben);
      }
  });
});

describe('las cifras que se cuentan de cada pieza', () => {
  const contado = (pieza: string): string =>
    (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join('\n');

  it('lo que cuesta un cuadrado dentro de otro sale de calcularlos', () => {
    const anidados = (cuantos: number): Grafo =>
      new Map([
        ['0', { dice: '3 + 4', van: [] }],
        ...Array.from({ length: cuantos }, (_, i): [string, Nodo] => [
          String(i + 1),
          { dice: 'cuadrado', van: [String(i)] },
        ]),
      ]);
    const pasos = (cuantos: number, reglas: Reglas = {}): number => {
      const { sumas, productos, llamadas } = calcular(anidados(cuantos), [String(cuantos)], reglas);
      return sumas + productos + llamadas;
    };
    const copiando = (cuantos: number): string => String(pasos(cuantos, { copia: true }));
    expect(pasos(5) - pasos(4)).toBe(2);
    expect(contado('raiz')).toContain(`y con cinco se llega a ${String(pasos(5))}.`);
    expect(contado('raiz')).toContain(
      `Un cuadrado solo serían ${copiando(1)} pasos, dos serían ${copiando(2)}, y los cinco, ${copiando(5)}.`,
    );
  });

  it('y lo que ocupa un nodo, de la máquina en C del capítulo', () => {
    const salida = maquina.pasos.map((paso) => paso.salida).join('');
    const [, ocupa = ''] = /cada cierre ocupa (\d+) bytes/u.exec(salida) ?? [];
    expect(contado('raiz')).toContain(
      `En la versión en C que viene después en el capítulo son ${ocupa} bytes.`,
    );
  });
});

describe('lo que se ve', () => {
  const leido = leerMontaje({ montaje, REPOSO, estadoDelPaso });
  const { casos } = planoDe(lamina, leido);
  const { ancho, alto } = PAPELES.ancho;

  /** Los letreros encendidos que se salen del papel. Encenderlos sirve para que se lean. */
  it.each(CASOS)('en %s, lo que se enciende en cada paso cabe entero en el papel', (caso) => {
    const seSalen = (casos[caso] ?? []).flatMap(({ pose }, paso) => {
      if (pose === undefined) throw new Error(`El paso ${String(paso + 1)} no tiene cámara`);
      const { proyector } = miradaDe(camaraDeEstampa(conPasoAdelante(pose), ancho, alto));
      const fuera = (lugar: V3): boolean => {
        const { x, y } = proyector(lugar);
        return x < 0 || y < 0 || x > ancho || y > alto;
      };
      return letrerosDe(leido.enElPaso(caso, paso).solidos.filter(({ luz = 0 }) => luz === 1))
        .filter((uno) => esquinasDelLetrero(uno).some(fuera))
        .map(({ texto }) => `${String(paso + 1)}: ${texto}`);
    });
    expect(seSalen).toEqual([]);
  });
});

describe('lo que se lee', () => {
  it('son las dos llamadas del capítulo, y sus cuentas', () => {
    const { rotulos } = REPOSO;
    expect(textos(REPOSO)).toEqual(
      expect.arrayContaining([...Object.values(rotulos), '3 + 4', '2 * 8', '1 / 0', 'está allí']),
    );
    for (const texto of Object.values(rotulos)) expect(capitulo).toContain(`\`${texto}\``);
  });

  it('el marcador dice cuántas sumas y cuántos productos van', () => {
    for (const estado of CASOS.flatMap(pasosDe)) {
      const [sumas, productos] = estado.hechas;
      expect(textos(estado)).toEqual(
        expect.arrayContaining([`sumas: ${String(sumas)}`, `productos: ${String(productos)}`]),
      );
    }
  });
});
