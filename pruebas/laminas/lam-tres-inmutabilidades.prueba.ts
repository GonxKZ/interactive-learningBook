/**
 * Las tres mesas, contra los programas del capítulo. Lo que lleva una chincheta en un paso tiene que decir lo mismo en el
 * siguiente, y los nodos de la tercera mesa son los que hace una lista enlazada de verdad, que se escribe aquí.
 */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-tres-inmutabilidades/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  NOTAS,
  REPOSO,
} from '#contenido/laminas/lam-tres-inmutabilidades/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-tres-inmutabilidades/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-tres-inmutabilidades/relatos.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { altoDeLetra, esquinasDelLetrero, LEGIBLE, letrerosDe } from '#dominio/libro/legible.ts';
import { miradaDe } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import { limites } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import masLarga from '../../ejemplos/inmutabilidad/mas-larga/resultados.json';
import mediana from '../../ejemplos/inmutabilidad/mediana/resultados.json';
import sinRastro from '../../ejemplos/inmutabilidad/sin-rastro/resultados.json';
import soloElNombre from '../../ejemplos/inmutabilidad/solo-el-nombre/resultados.json';
import tupla from '../../ejemplos/inmutabilidad/tupla/resultados.json';
import unaCopia from '../../ejemplos/inmutabilidad/una-copia/resultados.json';

interface Resultados {
  readonly pasos: readonly { readonly id: string; readonly salida: string; readonly errores: string }[];
}
const elDe = ({ pasos }: Resultados, id: string) => {
  const paso = pasos.find((uno) => uno.id === id);
  if (paso === undefined) throw new RangeError(`No hay ningún paso «${id}»`);
  return paso;
};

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
const TODOS = [
  { donde: 'en el papel', estado: REPOSO },
  ...CASOS.flatMap((caso) =>
    pasosDe(caso).map((estado, i) => ({ donde: `${caso} ${String(i + 1)}`, estado })),
  ),
];

/** Lo que mide el papel estrecho en una pantalla de 390 píxeles de ancho. */
const PANTALLA_DEL_TELEFONO = { ancho: 340, alto: 323 } as const;

/* ---- Lo que se ve ---- */

const solidosDe = (estado: Estado): readonly Solido[] => montaje(estado).solidos;
const elSolido = (estado: Estado, id: string): Solido | undefined =>
  solidosDe(estado).find((uno) => uno.id === id);
const textoDe = ({ impresos = [] }: Solido): string => impresos.map(({ texto }) => texto).join(' ');
const textos = (estado: Estado): readonly string[] => solidosDe(estado).map(textoDe).filter(Boolean);
/** Adónde llega el hilo que sale de algo. */
const adonde = (estado: Estado, id: string): V3 | null => {
  const hilo = elSolido(estado, `${id}/hilo`);
  return hilo?.forma === 'hilo' ? hilo.hasta : null;
};
/** Las notas de una fila, de izquierda a derecha. */
const fila = (estado: Estado, cual: 'lista' | 'otra' | 'dentro'): readonly number[] =>
  solidosDe(estado)
    .filter(({ id }) => new RegExp(`^${cual}/\\d+$`, 'u').test(id))
    .toSorted((a, b) => a.en[0] - b.en[0])
    .map((uno) => Number(textoDe(uno)));

/** Si el hilo que sale de algo acaba en una bandeja: sobre ella, o en lo alto de su lomo. */
const llevaA = (estado: Estado, id: string, bandeja: string): boolean => {
  const llega = adonde(estado, id);
  const suya = solidosDe(estado).filter((uno) => [`${bandeja}/bandeja`, `${bandeja}/lomo`].includes(uno.id));
  if (llega === null || suya.length === 0) return false;
  const [minimo, maximo] = limites(suya);
  return llega.every((v, eje) => v > (minimo[eje] ?? 0) - 0.4 && v < (maximo[eje] ?? 0) + 0.4);
};

/* ---- La lista enlazada ---- */

interface Eslabon {
  readonly vale: number;
  readonly sigue: Lista;
}
type Lista = Eslabon | null;
const recorrer = (lista: Lista): readonly Eslabon[] => {
  const pasados: Eslabon[] = [];
  for (let va = lista; va !== null; va = va.sigue) pasados.push(va);
  return pasados;
};
const enlazar = (notas: readonly number[], detras: Lista = null): Lista =>
  notas.reduceRight<Lista>((sigue, vale) => ({ vale, sigue }), detras);
/** Otra lista con una nota cambiada. Se rehace lo que hay delante y se aprovecha lo de detrás. */
const cambiar = (lista: Lista, cual: number, vale: number): Lista => {
  const eslabones = recorrer(lista);
  return enlazar([...eslabones.slice(0, cual).map((uno) => uno.vale), vale], eslabones[cual]?.sigue ?? null);
};
const deMenorAMayor = (notas: readonly number[]): readonly number[] => notas.toSorted((a, b) => a - b);
/** Cuántos nodos estrena una lista y cuántos aprovecha de otra. */
const cuentas = (nueva: Lista, vieja: Lista) => {
  const habia = new Set(recorrer(vieja));
  const suyos = recorrer(nueva);
  const comunes = suyos.filter((uno) => habia.has(uno)).length;
  return { nuevos: suyos.length - comunes, comunes };
};

type Nombre = keyof Estado['estructura']['nombres'];
/** Los nodos por los que se pasa siguiendo un nombre en el dibujo. */
function desde({ estructura: { nodos, nombres } }: Estado, nombre: Nombre): readonly string[] {
  const pasados: string[] = [];
  for (let va = nombres[nombre] ?? null; va !== null; va = nodos[va]?.sigue ?? null) {
    if (!(va in nodos)) throw new RangeError(`«${nombre}» lleva a «${va}», que no está`);
    pasados.push(va);
  }
  return pasados;
}
const valores = (estado: Estado, nombre: Nombre): readonly (number | undefined)[] =>
  desde(estado, nombre).map((id) => estado.estructura.nodos[id]?.vale);

/* ---- Las pruebas ---- */

describe('las notas de Ana', () => {
  const [antes = '', , despues = ''] = elDe(mediana, 'lista').salida.split('\n');
  const notasDe = (linea: string): readonly number[] =>
    [...linea.matchAll(/'\w+': (\d+)/gu)].map(([, nota = '']) => Number(nota));

  it('son las del primer programa, y ella va la primera', () => {
    expect(NOTAS).toEqual(notasDe(antes));
    expect(antes).toMatch(/^\{'Ana': 7,/u);
    expect(despues).toMatch(/^\{'Ana': 4,/u);
  });

  it('al ordenarlas, en dos mesas quedan como dice el programa, y en la tercera hay de las dos', () => {
    const final = elPaso('ordenar-en-las-tres', -1);
    expect(fila(final, 'lista')).toEqual(notasDe(despues));
    expect(fila(final, 'dentro')).toEqual(notasDe(despues));
    expect(valores(final, 'antes')).toEqual(notasDe(antes));
    expect(valores(final, 'ahora')).toEqual(notasDe(despues));
  });

  it('es la misma lista la que se ordena, porque las fichas son las mismas', () => {
    const fichas = (estado: Estado): readonly string[] =>
      solidosDe(estado)
        .map(({ id }) => id)
        .filter((id) => /^(?:lista|dentro)\/\d+$/u.test(id))
        .toSorted();
    expect(fichas(elPaso('ordenar-en-las-tres', -1))).toEqual(fichas(REPOSO));
    expect(fichas(elPaso('la-funcion-ordena', -1))).toEqual(fichas(REPOSO));
  });

  it('la función las ordena, porque su nombre lleva a la misma lista', () => {
    const estados = pasosDe('la-funcion-ordena');
    expect(estados.map((estado) => fila(estado, 'lista'))).toEqual([
      NOTAS,
      notasDe(despues),
      notasDe(despues),
    ]);
    expect(estados.map((estado) => llevaA(estado, 'mediana', 'lista'))).toEqual([true, true, false]);
    expect(estados.map((estado) => llevaA(estado, 'notas', 'lista'))).toEqual([true, true, true]);
  });

  it('ordenando una copia, la lista de verdad acaba como empezó', () => {
    const estados = pasosDe('ordenar-una-copia');
    expect(estados.map((estado) => fila(estado, 'lista'))).toEqual(estados.map(() => NOTAS));
    expect(estados.map((estado) => fila(estado, 'otra'))).toEqual([NOTAS, notasDe(despues), []]);
  });

  it.each(TODOS)('$donde: su banderín está sobre el primer sitio', ({ estado }) => {
    for (const [banderin, primero] of [
      ['lista/ana', `lista/${String(fila(estado, 'lista')[0])}`],
      ['dentro/ana', `dentro/${String(fila(estado, 'dentro')[0])}`],
      ['estructura/ana', 'viejo/0'],
    ] as const) {
      const [suyo, nota] = [banderin, primero].map((id) => elSolido(estado, id));
      expect(suyo === undefined).toBe(nota === undefined);
      if (suyo === undefined || nota === undefined) continue;
      expect(Math.abs(suyo.en[0] - nota.en[0])).toBeLessThan(0.5);
      expect(suyo.en[2]).toBeLessThan(nota.en[2]);
    }
  });
});

describe('lo que lleva chincheta', () => {
  const SUJETO = /^(?<id>.+)\/chincheta$/u;
  const sujetos = (estado: Estado): ReadonlySet<string> =>
    new Set(solidosDe(estado).flatMap(({ id }) => SUJETO.exec(id)?.groups?.['id'] ?? []));
  const contenido = (estado: Estado, id: string) => {
    const solido = elSolido(estado, id);
    return solido === undefined ? null : { dice: textoDe(solido), va: adonde(estado, id) };
  };

  it('en el papel, son la dirección de `notas`, los huecos de la tupla y todos los nodos', () => {
    const nodos = Object.keys(REPOSO.estructura.nodos);
    expect([...sujetos(REPOSO)].filter((id) => !id.startsWith('clave/')).toSorted()).toEqual(
      ['notas', 'corta/0', 'corta/direccion', ...nodos].toSorted(),
    );
  });

  it.each(CASOS)('en %s, lo que cambia por dentro no la lleva', (caso) => {
    const estados = pasosDe(caso);
    for (const [i, estado] of estados.entries()) {
      const anterior = estados[i - 1];
      if (anterior === undefined) continue;
      for (const id of sujetos(estado)) {
        const habia = contenido(anterior, id);
        if (habia !== null) expect([id, contenido(estado, id)]).toEqual([id, habia]);
      }
    }
  });

  it('para mudar el nombre fijo o escribir en un nodo hay que quitársela', () => {
    const [, fijo, suelto] = pasosDe('otra-lista-para-el-nombre');
    const [, escrito] = pasosDe('escribir-en-un-nodo');
    if (fijo === undefined || suelto === undefined || escrito === undefined)
      throw new Error('Le faltan pasos');
    expect([sujetos(fijo).has('notas'), sujetos(suelto).has('notas')]).toEqual([true, false]);
    expect([llevaA(fijo, 'notas', 'lista'), llevaA(suelto, 'notas', 'otra')]).toEqual([true, true]);
    expect(sujetos(escrito).has('viejo/0')).toBe(false);
    expect([valores(escrito, 'antes')[0], valores(escrito, 'ahora')[1]]).toEqual([4, 4]);
  });
});

describe('lo que contesta cada lenguaje', () => {
  it('el compilador de Java no admite otro valor', () => {
    const { errores } = elDe(soloElNombre, 'java-otra-vez');
    expect(errores).toContain('cannot assign a value to final variable');
    expect(textos(elPaso('otra-lista-para-el-nombre', 1))).toContain('no compila');
  });

  it('la tupla se queja con el elemento ya dentro', () => {
    const { salida } = elDe(tupla, 'dentro');
    expect(salida).toContain("TypeError: 'tuple' object does not support item assignment");
    expect(salida).toContain('([1, 2, 3, 4], 5)');
    const final = elPaso('sumar-desde-el-hueco', -1);
    expect(textos(final)).toContain('TypeError');
    expect(fila(final, 'dentro')).toEqual([...NOTAS, 6]);
    expect(adonde(final, 'corta/direccion')).toEqual(adonde(REPOSO, 'corta/direccion'));
  });

  it('y con las notas en otra tupla no hay manera de ordenarlas', () => {
    expect(elDe(mediana, 'tupla').errores).toContain(
      "AttributeError: 'tuple' object has no attribute 'sort'",
    );
    const final = elPaso('notas-en-otra-tupla', -1);
    expect(textos(final)).toContain('AttributeError');
    expect(elDe(unaCopia, 'ordenar').salida).toContain(`('3B', (${fila(final, 'dentro').join(', ')}))`);
  });

  it('por su otro nombre se ordena lo que lleva la tupla, y en ella no se ha tocado nada', () => {
    const [dosNombres, ordenada] = pasosDe('ordenarla-por-fuera');
    if (dosNombres === undefined || ordenada === undefined) throw new Error('Le faltan pasos');
    for (const estado of [dosNombres, ordenada])
      expect([llevaA(estado, 'de-fuera', 'dentro'), llevaA(estado, 'corta/direccion', 'dentro')]).toEqual([
        true,
        true,
      ]);
    expect(textos(dosNombres)).toContain('notas');
    expect(fila(dosNombres, 'dentro')).toEqual(NOTAS);
    const [conLaLista = ''] = elDe(unaCopia, 'ordenar').salida.split('\n');
    expect(conLaLista).toBe(`('3B', [${fila(ordenada, 'dentro').join(', ')}])`);
    expect(adonde(ordenada, 'corta/direccion')).toEqual(adonde(REPOSO, 'corta/direccion'));
  });

  it('alargar la tupla hace otra, que lleva la misma lista', () => {
    const [primero, segundo, ultimo] = pasosDe('una-tupla-mas-larga');
    if (primero === undefined || segundo === undefined || ultimo === undefined)
      throw new Error('Le faltan pasos');
    const { salida } = elDe(masLarga, 'alargar');
    expect(salida).toContain(`clase: ('3B', [${fila(ultimo, 'dentro').join(', ')}], 22)`);
    expect(salida).toContain('llevan la misma lista: True');
    for (const cual of ['corta', 'larga'])
      expect([cual, llevaA(primero, `${cual}/direccion`, 'dentro')]).toEqual([cual, true]);
    expect([llevaA(primero, 'clase', 'corta'), llevaA(segundo, 'clase', 'larga')]).toEqual([true, true]);
  });
});

describe('las versiones', () => {
  const vieja = enlazar(NOTAS);
  const HECHAS = [
    { caso: 'una-nota-mas', nombre: 'ahora', lista: enlazar([6], vieja) },
    { caso: 'corregir-la-tercera', nombre: 'ahora', lista: cambiar(vieja, 2, 10) },
    { caso: 'ordenar-en-las-tres', nombre: 'ahora', lista: enlazar(deMenorAMayor(NOTAS)) },
    { caso: 'dos-siguientes', nombre: 'ahora', lista: enlazar([6], vieja) },
    { caso: 'dos-siguientes', nombre: 'otra', lista: enlazar([10], vieja) },
    { caso: 'dos-hilos-a-la-vez', nombre: 'ahora', lista: enlazar([10], vieja) },
    { caso: 'mirar-antes-de-guardar', nombre: 'ahora', lista: enlazar([10, 6], vieja) },
  ] as const;

  it.each(HECHAS)('en $caso, `$nombre` estrena los nodos que hacen falta', ({ caso, nombre, lista }) => {
    const final = elPaso(caso, -1);
    expect(valores(final, nombre)).toEqual(recorrer(lista).map(({ vale }) => vale));
    expect(valores(final, 'antes')).toEqual(NOTAS);
    const habia = new Set(desde(final, 'antes'));
    const suyos = desde(final, nombre);
    const comunes = suyos.filter((id) => habia.has(id)).length;
    expect({ nuevos: suyos.length - comunes, comunes }).toEqual(cuentas(lista, vieja));
  });

  it('una nota delante es un nodo, la tercera son tres, y al ordenar no se aprovecha ninguno', () => {
    const [delante, tercera, ordenadas] = HECHAS.map(({ lista }) => cuentas(lista, vieja));
    expect([delante, tercera, ordenadas]).toEqual([
      { nuevos: 1, comunes: 5 },
      { nuevos: 3, comunes: 2 },
      { nuevos: 5, comunes: 0 },
    ]);
  });

  it.each(TODOS)('$donde: el contador dice cuántos hay nuevos', ({ estado }) => {
    const nuevos = Object.keys(estado.estructura.nodos).filter((id) => id.startsWith('nuevo/')).length;
    expect(textos(estado)).toContain(`nuevos: ${String(nuevos)}`);
  });

  it('al deshacer se vuelve a tener una sola, con los nodos de siempre', () => {
    const final = elPaso('deshacer', -1);
    expect(desde(final, 'ahora')).toEqual(desde(REPOSO, 'antes'));
    expect(Object.keys(final.estructura.nodos)).toEqual(desde(REPOSO, 'antes'));
  });

  it('si dos hilos guardan sin mirar, la nota del primero no está en ninguna versión', () => {
    const [preparan, primero, segundo] = pasosDe('dos-hilos-a-la-vez');
    if (preparan === undefined || primero === undefined || segundo === undefined)
      throw new Error('Le faltan pasos');
    expect(desde(preparan, 'ahora')).toEqual(desde(preparan, 'antes'));
    expect(Object.keys(preparan.estructura.nodos)).toHaveLength(7);
    expect([valores(primero, 'ahora'), valores(segundo, 'ahora')]).toEqual([
      [6, ...NOTAS],
      [10, ...NOTAS],
    ]);
    const alcanzables = new Set([...desde(segundo, 'antes'), ...desde(segundo, 'ahora')]);
    const perdidos = Object.entries(segundo.estructura.nodos).filter(([id]) => !alcanzables.has(id));
    expect(perdidos.map(([, { vale }]) => vale)).toEqual([6]);
  });

  it('si el segundo mira antes, rehace su nodo y no se pierde ninguna', () => {
    const [sinGuardar, guardada] = pasosDe('mirar-antes-de-guardar');
    if (sinGuardar === undefined || guardada === undefined) throw new Error('Le faltan pasos');
    expect(valores(sinGuardar, 'ahora')).toEqual([6, ...NOTAS]);
    expect(valores(guardada, 'ahora')).toEqual([10, 6, ...NOTAS]);
    expect(desde(guardada, 'ahora')).toHaveLength(Object.keys(guardada.estructura.nodos).length);
  });

  it('al soltar la de antes se van los nodos que eran solo suyos', () => {
    const [soltada, final] = pasosDe('soltar-la-de-antes');
    if (soltada === undefined || final === undefined) throw new Error('Le faltan pasos');
    const quedan = desde(soltada, 'ahora');
    expect(Object.keys(soltada.estructura.nodos)).toHaveLength(8);
    expect(Object.keys(final.estructura.nodos).toSorted()).toEqual(quedan.toSorted());
    expect(quedan).toHaveLength(5);
  });
});

describe('los hilos', () => {
  const cerca = (punto: V3, solido: Solido | undefined): boolean => {
    if (solido === undefined) return false;
    const [minimo, maximo] = limites([solido]);
    return punto.every((v, eje) => v > (minimo[eje] ?? 0) - 0.4 && v < (maximo[eje] ?? 0) + 0.4);
  };
  const DEL_NOMBRE = { antes: 'antes', ahora: 'ahora', otra: 'otra-version' } as const;

  it.each(TODOS)('$donde: los de la tercera mesa acaban en el nodo que dicen', ({ estado }) => {
    const { nodos, nombres } = estado.estructura;
    const cables = [
      ...Object.entries(nodos).map(([id, { sigue }]) => ({ id, hasta: sigue })),
      ...(['antes', 'ahora', 'otra'] as const).map((cual) => ({
        id: DEL_NOMBRE[cual],
        hasta: nombres[cual] ?? null,
      })),
    ];
    for (const { id, hasta } of cables) {
      const llega = adonde(estado, id);
      expect([id, llega === null]).toEqual([id, hasta === null]);
      if (llega !== null && hasta !== null)
        expect([id, cerca(llega, elSolido(estado, hasta))]).toEqual([id, true]);
    }
  });

  it.each(TODOS)('$donde: está apagado lo que no señala nadie, y nada más', ({ estado }) => {
    const { nombre, objeto, estructura } = estado;
    const llegan = new Set((['antes', 'ahora', 'otra'] as const).flatMap((cual) => desde(estado, cual)));
    const sobran = [
      ...Object.keys(estructura.nodos).filter((id) => !llegan.has(id)),
      ...(nombre.senala === 'otra' && !nombre.mediana ? NOTAS.map((nota) => `lista/${String(nota)}`) : []),
      ...(objeto.senala === 'larga' && objeto.tuplas.includes('corta') ? ['corta/0', 'corta/direccion'] : []),
    ];
    const apagados = solidosDe(estado)
      .filter(({ id, tono = 0 }) => tono < -0.3 && !/(?:hilo|punta|taco|chincheta|cabeza)$/u.test(id))
      .map(({ id }) => id)
      .filter((id) => !/^(?:viejo|nuevo)\/\d+\/direccion$/u.test(id));
    expect(apagados.toSorted()).toEqual(sobran.toSorted());
  });
});

describe('las cifras que se cuentan de cada pieza', () => {
  const contado = (pieza: string): string =>
    (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join('\n');
  const ocupa = Object.fromEntries(
    [...elDe(masLarga, 'tamanos').salida.matchAll(/^(.+): (\d+) bytes$/gmu)].map(
      ([, que = '', bytes = '']) => [que, Number(bytes)],
    ),
  );
  const son = (que: string): number => {
    const bytes = ocupa[que];
    if (bytes === undefined) throw new RangeError(`El programa no dice lo que ocupa «${que}»`);
    return bytes;
  };

  it('los bytes son los que imprime el programa', () => {
    expect(contado('objeto')).toContain(
      `una tupla de dos ocupa ${String(son('una tupla con dos huecos'))} bytes y una de tres, ${String(son('con tres'))}.`,
    );
    expect(son('con seis')).toBe(son('con cinco notas'));
    expect(son('con siete')).toBeGreaterThan(son('con seis'));
    expect(contado('dentro')).toContain(
      `la lista ocupa ${String(son('con seis'))} bytes con cinco y con seis`,
    );
    expect(contado('comun')).toContain(
      `ocupan ${String(son('cinco notas en una lista enlazada'))} bytes puestas así, y en una lista corriente ocupaban ${String(son('con cinco notas'))}.`,
    );
  });

  it('los sitios de la lista son los que ha reservado CPython', () => {
    const DIRECCION = 8;
    const reservados = (son('con cinco notas') - son('una lista vacía')) / DIRECCION;
    const vacios = solidosDe(REPOSO).filter(({ id }) => id.startsWith('dentro/libre-')).length;
    expect(fila(REPOSO, 'dentro').length + vacios).toBe(reservados);
  });

  it('compilado con `final` y sin él sale lo mismo', () => {
    expect(elDe(sinRastro, 'comparar').salida).toBe('iguales\n');
    expect(contado('nombre')).toContain('da dos archivos iguales byte a byte');
  });

  it('dos tuplas iguales dejan de serlo', () => {
    expect(elDe(unaCopia, 'iguales').salida).toBe('iguales: True\niguales: False\n');
    expect(contado('objeto')).toContain('pueden dejar de serlo');
  });

  it('alargar una tupla de uno en uno copia lo que se dice', () => {
    const copiadas = (huecos: number): number => (huecos * (huecos - 1)) / 2;
    expect(Math.round(copiadas(100_000) / 1e6)).toBe(5000);
    expect(copiadas(100_000)).toBeLessThan(5e9);
    expect(contado('clase')).toContain('casi 5000 millones de copias');
    expect(copiadas(200_000) / copiadas(100_000)).toBeCloseTo(4, 3);
  });

  it('en una lista de cien mil, tocar la de en medio son 50 000 nodos', () => {
    const larga = enlazar(Array.from({ length: 100_000 }, (_, i) => i));
    const { nuevos } = cuentas(cambiar(larga, 49_999, -1), larga);
    expect(contado('version-nueva')).toContain(
      `${new Intl.NumberFormat('es').format(nuevos).replace(/\D/u, '\u202F')} nodos`,
    );
  });

  it('once notas a la vista y seis nodos en la memoria', () => {
    expect(desde(REPOSO, 'antes').length + desde(REPOSO, 'ahora').length).toBe(11);
    expect(Object.keys(REPOSO.estructura.nodos)).toHaveLength(6);
    expect(contado('comun')).toContain('Suman once, pero en la memoria hay seis nodos');
  });
});

describe('lo que se enciende', () => {
  const leido = leerMontaje({ montaje, REPOSO, estadoDelPaso });
  const { casos, reposo } = planoDe(lamina, leido);

  it('en el papel del teléfono se leen todos los rótulos', () => {
    const { ancho, alto } = PANTALLA_DEL_TELEFONO;
    const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(reposo.estrecho), ancho, alto));
    const pequenos = letrerosDe(leido.enReposo.solidos)
      .map((uno) => ({ texto: uno.texto, mide: altoDeLetra(uno, mirada) }))
      .filter(({ mide }) => mide < LEGIBLE);
    expect(pequenos).toEqual([]);
  });

  it.each(CASOS)('en %s cabe entero en el papel, también en el del teléfono', (caso) => {
    const seSalen = (casos[caso] ?? []).flatMap(({ pose, poseEstrecha = pose }, paso) =>
      (
        [
          ['ancho', pose],
          ['estrecho', poseEstrecha],
        ] as const
      ).flatMap(([tamano, desdeAqui]) => {
        if (desdeAqui === undefined) throw new Error(`El paso ${String(paso + 1)} no tiene cámara`);
        const { ancho, alto } = PAPELES[tamano];
        const { proyector } = miradaDe(camaraDeEstampa(conPasoAdelante(desdeAqui), ancho, alto));
        const fuera = (lugar: V3): boolean => {
          const { x, y } = proyector(lugar);
          return x < 0 || y < 0 || x > ancho || y > alto;
        };
        return letrerosDe(leido.enElPaso(caso, paso).solidos.filter(({ luz = 0 }) => luz === 1))
          .filter((uno) => esquinasDelLetrero(uno).some(fuera))
          .map(({ texto }) => `${String(paso + 1)} (${tamano}): ${texto}`);
      }),
    );
    expect(seSalen).toEqual([]);
  });
});
