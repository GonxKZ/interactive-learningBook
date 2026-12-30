import { describe, expect, it } from 'vitest';
import * as sr from '#contenido/laminas/lam-biestable-sr-con-nand/montaje.ts';
import laminaSr from '#contenido/laminas/lam-biestable-sr-con-nand/lamina.ts';
import * as sram from '#contenido/laminas/lam-celda-sram-de-seis-transistores/montaje.ts';
import laminaSram from '#contenido/laminas/lam-celda-sram-de-seis-transistores/lamina.ts';
import * as cpu from '#contenido/laminas/lam-cpu-minima/montaje.ts';
import laminaCpu from '#contenido/laminas/lam-cpu-minima/lamina.ts';
import * as estados from '#contenido/laminas/lam-maquina-de-estados-en-hardware/montaje.ts';
import laminaEstados from '#contenido/laminas/lam-maquina-de-estados-en-hardware/lamina.ts';
import * as edvac from '#contenido/laminas/lam-organos-del-edvac/montaje.ts';
import laminaEdvac from '#contenido/laminas/lam-organos-del-edvac/lamina.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { NAND_DE_UNA_CIFRA } from '#dominio/instrumentos/ins-cpu-minima/alu.ts';
import { cuaternion, girar, por, punto, resta, suma } from '#dominio/montaje/algebra.ts';
import { anchoDeLetra, camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Una lámina, con el montaje de reposo y el de cada paso de sus recorridos. */
const preparar = (lamina: Lamina, modulo: Exportado) => {
  const { enReposo, enElPaso } = leerMontaje(modulo);
  return {
    lamina,
    reposo: enReposo,
    pasos: lamina.recorridos.map(({ id, pasos }) => ({
      recorrido: id,
      montajes: pasos.map((_, paso) => enElPaso(id, paso)),
    })),
  };
};

const TODAS = [
  preparar(laminaSr, sr),
  preparar(laminaSram, sram),
  preparar(laminaEstados, estados),
  preparar(laminaCpu, cpu),
  preparar(laminaEdvac, edvac),
];

const todos = (montaje: Montaje): readonly Solido[] => niveles(montaje).flatMap(({ solidos }) => solidos);
const luzDe = (montaje: Montaje, id: string): number | undefined =>
  todos(montaje).find((solido) => solido.id === id)?.luz;

/** Dónde están las copias de las puntas, o el propio sólido si no se repite. */
function sitios({ en, copias }: Solido): readonly V3[] {
  if (copias === undefined) return [en];
  const [x, y, z] = copias.cuantas.map((cuantas) => [0, cuantas - 1]);
  const [ancho, alto, fondo] = copias.paso;
  return (x ?? []).flatMap((i) =>
    (y ?? []).flatMap((j) => (z ?? []).map((k) => suma(en, [i * ancho, j * alto, k * fondo]))),
  );
}

/** Los puntos que más sobresalen de un sólido, contados desde donde se apoya. */
function puntas(solido: Solido): readonly V3[] {
  switch (solido.forma) {
    case 'hilo':
      return [[0, 0, 0], resta(solido.hasta, solido.en)];
    case 'hoja':
      return solido.hoja.contorno.flatMap(([x, z]): V3[] => [
        [x, 0, z],
        [x, solido.grosor ?? 0, z],
      ]);
    case 'nube':
      return [[0, 0, 0]];
    case 'caja':
    case 'cilindro':
    case 'esfera':
    case 'vaso': {
      const [ancho, alto, fondo] = solido.mide;
      const giro = cuaternion(solido.giro ?? [0, 0, 0]);
      return [-0.5, 0.5].flatMap((x) =>
        [0, 1].flatMap((y) => [-0.5, 0.5].map((z) => girar([x * ancho, y * alto, z * fondo], giro))),
      );
    }
  }
}

const extremos = (solido: Solido): readonly V3[] =>
  sitios(solido).flatMap((sitio) => puntas(solido).map((punta) => suma(sitio, punta)));

/** Puntos por los que pasa un hilo, bastante juntos para que no se salte una letra. */
function recorrido({ en, hasta, arco = 0 }: Extract<Solido, { forma: 'hilo' }>): readonly V3[] {
  const va = resta(hasta, en);
  const tramos = Math.ceil(Math.hypot(...va) / 0.05);
  return Array.from({ length: tramos + 1 }, (_, k) => {
    const t = k / tramos;
    return suma(suma(en, por(va, t)), [0, 4 * arco * t * (1 - t), 0]);
  });
}

/** Lo impreso encima de un sólido, o en su hoja si es un recorte: su centro, sus ejes y lo que ocupa a cada lado. */
function letreros(solido: Solido) {
  const giro = cuaternion(solido.giro ?? [0, 0, 0]);
  const alto = 'mide' in solido ? solido.mide[1] : solido.forma === 'hoja' ? (solido.grosor ?? 0) : 0;
  const enSuHoja = solido.forma === 'hoja' ? (solido.hoja.impresos ?? []) : [];
  return [...(solido.impresos ?? []), ...enSuHoja].flatMap(({ texto, en: [x, z], cuerpo }) =>
    sitios(solido).map((sitio) => ({
      nombre: `${solido.id} «${texto}»`,
      centro: suma(sitio, girar([x, alto, z], giro)),
      ejes: [girar([1, 0, 0], giro), girar([0, 0, 1], giro)] as const,
      normal: girar([0, 1, 0], giro),
      semi: [anchoDeLetra(texto, cuerpo) / 2, cuerpo * 0.4] as const,
    })),
  );
}

/** Los letreros que quedan detrás de un cable para quien mira desde la pose de su nivel. */
const tachados = (montaje: Montaje): readonly string[] =>
  niveles(montaje).flatMap(({ pose, solidos }) => {
    const { ojo } = camaraDe(pose, { ancho: 4, alto: 3 });
    const hilos = solidos.filter((solido) => solido.forma === 'hilo');
    return solidos.flatMap(letreros).flatMap(({ nombre, centro, ejes: [u, v], normal, semi }) => {
      const hastaElPlano = punto(normal, resta(centro, ojo));
      // De espaldas no se lee, así que tampoco se tapa.
      if (hastaElPlano >= 0) return [];
      const cruza = ({ radio }: { readonly radio: number }, donde: V3): boolean => {
        const rayo = resta(donde, ojo);
        const veces = hastaElPlano / punto(normal, rayo);
        const enElLetrero = resta(suma(ojo, por(rayo, veces)), centro);
        return (
          veces > 1 &&
          Math.abs(punto(enElLetrero, u)) < semi[0] + radio &&
          Math.abs(punto(enElLetrero, v)) < semi[1] + radio
        );
      };
      return hilos
        .filter((hilo) => recorrido(hilo).some((donde) => cruza(hilo, donde)))
        .map(({ id }) => `${nombre} detrás de ${id}`);
    });
  });

it('las láminas solo remiten a otras que existen', () => {
  expect(defectosDeLaminas(TODAS.map(({ lamina }) => lamina))).toEqual([]);
});

describe.each(TODAS)('$lamina.id', ({ lamina, reposo, pasos }) => {
  it('no tiene defectos de anatomía', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('dibuja todas sus piezas y ninguna que no exista', () => {
    const dibujadas = new Set(todos(reposo).flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
    expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('de un paso al siguiente siempre cambia algo', () => {
    const iguales = pasos.flatMap(({ recorrido, montajes }) =>
      montajes.flatMap((montaje, i) =>
        JSON.stringify(montaje) === JSON.stringify(montajes[i - 1]) ? [`${recorrido} ${String(i + 1)}`] : [],
      ),
    );
    expect(iguales).toEqual([]);
  });

  it('cada sólido conserva su nombre de un paso a otro, y no hay dos con el mismo', () => {
    const nombres = (montaje: Montaje) => niveles(montaje).map(({ solidos }) => solidos.map(({ id }) => id));
    for (const nivel of nombres(reposo)) expect(new Set(nivel).size).toBe(nivel.length);
    for (const { montajes } of pasos)
      for (const montaje of montajes) expect(nombres(montaje)).toEqual(nombres(reposo));
  });

  it.each([
    ['armada', 0],
    ['descompuesta', 1],
  ])('%s, cabe en la pantalla de un móvil en todos los pasos', (_, despiece) => {
    for (const { pose, solidos } of [reposo, ...pasos.flatMap(({ montajes }) => montajes)]) {
      // Al levantarse del papel, el motor se acerca un 5 %.
      const camara = camaraDe({ ...pose, distancia: pose.distancia * 0.95 }, { ancho: 4, alto: 3 });
      const fuera = solidos.filter(
        (solido) =>
          solido.pieza !== undefined &&
          extremos(solido).some((punto) => {
            const { x, y } = proyectar(camara, suma(punto, por(solido.aparte ?? [0, 0, 0], despiece)));
            return Math.min(x, y) < 0 || Math.max(x, y) > 1;
          }),
      );
      expect(fuera.map(({ id }) => id)).toEqual([]);
    }
  });

  it('ningún cable pasa por delante de un letrero', () => {
    const suyos = [reposo, ...pasos.flatMap(({ montajes }) => montajes)].flatMap(tachados);
    expect([...new Set(suyos)]).toEqual([]);
  });

  it('las medidas son positivas y la luz va de 0 a 1', () => {
    for (const montaje of [reposo, ...pasos.flatMap(({ montajes }) => montajes)])
      for (const solido of todos(montaje)) {
        if ('mide' in solido) expect(Math.min(...solido.mide), solido.id).toBeGreaterThan(0);
        expect(solido.luz ?? 0, solido.id).toBeGreaterThanOrEqual(0);
        expect(solido.luz ?? 0, solido.id).toBeLessThanOrEqual(1);
        expect(solido.en.every(Number.isFinite), solido.id).toBe(true);
      }
  });
});

describe('el biestable de dos NAND', () => {
  const finales = (recorrido: keyof typeof sr.PASOS) => sr.PASOS[recorrido].at(-1);

  it('al soltar los mandos se queda con lo último que se le mandó', () => {
    expect(finales('poner')).toEqual({ pone: 1, quita: 1, q: 1, qBarra: 0, vuelveQ: 1, vuelveQBarra: 0 });
    expect(finales('quitar')).toEqual(sr.REPOSO);
  });

  it('un cable de vuelta no cambia hasta que lo que sale de su puerta ha llegado a la otra', () => {
    const vistos = sr.PASOS.poner.map((estado) => {
      const vista = sr.montaje(estado);
      return ['q-0', 'vuelta-de-q-0', 'q-barra-0', 'vuelta-de-q-barra-0'].map((id) => luzDe(vista, id));
    });
    expect(vistos).toEqual([
      [0, 0, 1, 1],
      [1, 0, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 0, 1],
      [1, 1, 0, 0],
      [1, 1, 0, 0],
    ]);
  });

  it('una vez suelto y decidido, deja pasar el tiempo sin cambiar', () => {
    for (const recorrido of ['poner', 'quitar'] as const) {
      const final = finales(recorrido) ?? sr.REPOSO;
      expect(sr.unaPuertaDespues(final)).toEqual(final);
      expect(sr.unCableDespues(final)).toEqual(final);
    }
  });

  it('si se sueltan los dos a la vez, no dice quién gana', () => {
    expect(finales('soltar-los-dos')).toMatchObject({ q: 0.5, qBarra: 0.5 });
  });

  it('la tecla se hunde al empujar, que es con un 0', () => {
    const altura = (pone: number): number =>
      sr.montaje({ ...sr.REPOSO, pone }).solidos.find(({ id }) => id === 'poner-tecla')?.en[1] ?? 0;
    expect(altura(0)).toBeLessThan(altura(1));
  });
});

describe('la celda de seis transistores', () => {
  const abiertos = (estado: sram.Estado): readonly string[] =>
    sram.TRANSISTORES.filter((cual) => sram.conduce(cual, estado) === 1).map(({ id }) => id);

  it('aislada, conducen dos transistores y ninguno es de los de acceso', () => {
    expect(abiertos(sram.REPOSO)).toEqual(['m1', 'm4']);
    expect(abiertos({ ...sram.REPOSO, q: 0, qBarra: 1 })).toEqual(['m2', 'm3']);
  });

  it('al subir la línea de palabra se abren los dos accesos', () => {
    expect(abiertos({ ...sram.REPOSO, palabra: 1 })).toEqual(['m5', 'm1', 'm4', 'm6']);
  });

  it('al leer, primero está aislada y después se abren los accesos', () => {
    expect(sram.PASOS.leer.map((estado) => abiertos(estado).length)).toEqual([2, 4, 4, 4, 2]);
  });

  it('leer deja el bit como estaba, y escribir le da la vuelta', () => {
    expect(sram.PASOS.leer.at(-1)).toMatchObject({ palabra: 0, q: 1, qBarra: 0 });
    expect(sram.PASOS.escribir.at(-1)).toMatchObject({ palabra: 0, q: 0, qBarra: 1 });
  });

  it('las líneas de bit quedan por encima del silicio y la de palabra, por encima de ellas', () => {
    const altura = (pieza: string): number =>
      sram.montaje(sram.REPOSO).solidos.find(({ id }) => id === pieza)?.en[1] ?? 0;
    expect(altura('m1-canal')).toBeLessThan(altura('m1-puerta'));
    expect(altura('m1-puerta')).toBeLessThan(altura('linea-de-bit'));
    expect(altura('linea-de-bit')).toBeLessThan(altura('linea-de-palabra'));
  });
});

describe('el contador del aparcamiento', () => {
  it('nunca pasa de 3 ni baja de 0, y si entra uno y sale otro se queda igual', () => {
    for (const coches of [0, 1, 2, 3])
      for (const sube of [0, 1] as const)
        for (const baja of [0, 1] as const) {
          const { siguiente } = estados.logica({ coches, sube, baja });
          const pedido = sube === baja ? coches : coches + sube - baja;
          expect(siguiente).toBe(Math.min(3, Math.max(0, pedido)));
        }
  });

  it('la barrera se levanta antes de que lo sepa la cuenta, y «completo» se enciende después del flanco', () => {
    const vistos = estados.PASOS['entra-un-coche'].map((estado) => {
      const { abierta, mas, siguiente, completo } = estados.sePuedeLeer(estado);
      return [abierta, mas, siguiente, estado.ahora.coches, completo];
    });
    expect(vistos).toEqual([
      [0, 0, 2, 2, 0],
      [0, 0, 2, 2, 0],
      [1, 0, 2, 2, 0],
      [1, 1, 2, 2, 0],
      [1, 1, 3, 2, 0],
      [1, 1, 3, 2, 0],
      [1, 1, 3, 3, 0],
      [0, 0, 3, 3, 1],
    ]);
  });

  it('la cámara de la entrada tiene su cable hasta la barrera, y el estado vuelve a la lógica', () => {
    const { solidos } = estados.montaje(estados.estadoDelPaso('entra-un-coche', 2));
    const ultimo = (cable: string): Solido | undefined =>
      solidos.findLast(({ id, forma }) => forma === 'hilo' && id.startsWith(`${cable}-`));
    const llega = (cable: string): V3 | undefined => {
      const hilo = ultimo(cable);
      return hilo?.forma === 'hilo' ? hilo.hasta : undefined;
    };
    const donde = (pieza: string): V3 | undefined => solidos.find(({ id }) => id === pieza)?.en;
    expect(ultimo('sube-a-barrera')?.luz).toBe(1);
    expect(llega('sube-a-barrera')?.[2]).toBe(donde('barrera-poste')?.[2]);
    // La cartulina de «estado siguiente» mide 16 por 16 y medio de alto, con el centro en x = -6.
    for (const cual of ['e0-vuelve', 'e1-vuelve']) {
      const [x, y, z] = llega(cual) ?? [Infinity, Infinity, Infinity];
      expect(y).toBe(0.5);
      expect(Math.abs(x + 6)).toBeLessThan(8);
      expect(Math.abs(z)).toBeLessThan(8);
    }
  });

  it('con los dos a la vez el registro copia lo que tenía', () => {
    expect(estados.PASOS['dos-a-la-vez'].map(({ ahora }) => ahora.coches)).toEqual([2, 2, 2, 2]);
  });

  it('con los dos a la vez, las dos señales llegan a `mas` y después a `menos`, y ninguno contesta un 1', () => {
    const vistos = estados.PASOS['dos-a-la-vez'].map((estado) => {
      const vista = estados.montaje(estado);
      return ['sube-a-mas-0', 'baja-a-mas-0', 'mas', 'sube-a-menos-0', 'baja-a-menos-0', 'menos'].map((id) =>
        luzDe(vista, id),
      );
    });
    expect(vistos).toEqual([
      [0, 0, 0, 0, 0, 0],
      [1, 1, 0, 0, 0, 0],
      [1, 1, 0, 1, 1, 0],
      [1, 1, 0, 1, 1, 0],
    ]);
  });
});

describe('la CPU mínima', () => {
  const instante = (recorrido: string, paso: number): Montaje =>
    cpu.montaje(cpu.estadoDelPaso(recorrido, paso));
  const abiertos = (montaje: Montaje): readonly string[] =>
    montaje.solidos.filter(({ id, luz = 0 }) => /^cajon-\d+$/.test(id) && luz > 0).map(({ id }) => id);

  /** Los cables de la mesa por los que pasa algo. */
  const encendidos = ({ solidos }: Montaje): readonly string[] =>
    solidos
      .filter(({ id, forma, luz = 0 }) => forma === 'hilo' && id.endsWith('-0') && luz > 0)
      .map(({ id }) => id);

  it('la dirección llega primero y el cajón se abre después', () => {
    const pasos = cpu.PASOS['un-load'].map((estado) => cpu.montaje(estado));
    expect(pasos.map(abiertos)).toEqual([[], ['cajon-0'], [], [], [], ['cajon-10'], [], []]);
    const [delContador, deLaOrden] = [
      ['contador-a-elige-0', 'elige-a-memoria-0'],
      ['direccion-a-elige-0', 'elige-a-memoria-0', 'codigo-a-control-0'],
    ];
    expect(pasos.map(encendidos)).toEqual([
      delContador,
      [...delContador, 'memoria-a-instruccion-0'],
      [],
      ['codigo-a-control-0'],
      deLaOrden,
      ['direccion-a-elige-0', 'elige-a-memoria-0', 'memoria-a-dato-0', 'codigo-a-control-0'],
      ['dato-a-alu-0', 'alu-a-acumulador-0', 'codigo-a-control-0'],
      [],
    ]);
  });

  it('el control pregunta por el cero solo en un salto', () => {
    const pregunta = (recorrido: keyof typeof cpu.PASOS): readonly boolean[] =>
      cpu.PASOS[recorrido].map((estado) => encendidos(cpu.montaje(estado)).includes('acumulador-a-cero-0'));
    expect(pregunta('un-salto')).toEqual([false, true, true, true, true]);
    expect(pregunta('un-load')).not.toContain(true);
    expect(pregunta('hasta-las-puertas')).not.toContain(true);
  });

  it('cada NAND contesta siempre a lo que llevan sus dos cables, se use la ALU o no', () => {
    for (const estado of [cpu.REPOSO, ...Object.values(cpu.PASOS).flat()]) {
      const vista = cpu.montaje(estado);
      for (const { id } of NAND_DE_UNA_CIFRA) {
        const [arriba, abajo] = [luzDe(vista, `a-${id}-arriba-0`), luzDe(vista, `a-${id}-abajo-0`)];
        expect(luzDe(vista, `nand-${id}-burbuja`), id).toBe(arriba === 1 && abajo === 1 ? 0 : 1);
      }
    }
  });

  it('acaba el LOAD con un 5 en el acumulador', () => {
    const { maquina } = cpu.PASOS['un-load'].at(-1) ?? cpu.REPOSO;
    expect(maquina).toMatchObject({ acumulador: 5, dato: 5, contador: 1, fase: 'buscar' });
  });

  it('salta solo cuando el acumulador vale 0', () => {
    expect(luzDe(instante('un-salto', 2), 'salto-al-contador-0')).toBe(0);
    expect(luzDe(instante('un-salto', 4), 'salto-al-contador-0')).toBe(1);
    expect(luzDe(instante('un-salto', 1), 'cero')).toBe(0);
    expect(luzDe(instante('un-salto', 3), 'cero')).toBe(1);
  });

  it('en la cifra de las unidades de 5 + 3, la primera NAND da un 0 y el acarreo sale', () => {
    const sumando = instante('hasta-las-puertas', 3);
    const puertas = ['n1', 'acarreo', 'suma', 'y'].map((id) => luzDe(sumando, `nand-${id}-burbuja`));
    expect(puertas).toEqual([0, 1, 0, 1]);
    expect(luzDe(sumando, 'alu-acarreo-0')).toBe(1);
    expect(cpu.PASOS['hasta-las-puertas'].at(-1)?.maquina.acumulador).toBe(8);
  });

  it('en esa cifra se levanta lo que entra y lo que sale, y después las dos puertas del acarreo', () => {
    const alturas = (paso: number): ReadonlyMap<string, number> =>
      new Map(
        instante('hasta-las-puertas', paso).dentro?.montaje.solidos.map(
          ({ id, en: [, y] }) => [id, y] as const,
        ),
      );
    const levantadas = (paso: number): readonly string[] =>
      [...alturas(paso)].flatMap(([id, y]) =>
        /^(?:entra|nand)-(?!.*-burbuja$)/u.test(id) && y > (alturas(1).get(id) ?? y) ? [id] : [],
      );
    expect(levantadas(2)).toEqual(['entra-a', 'entra-b', 'nand-suma', 'nand-acarreo']);
    expect(levantadas(3)).toEqual(['nand-n1', 'nand-acarreo']);
    expect(levantadas(4)).toEqual([]);
  });

  it('lo que se levanta se lleva sus cables', () => {
    const cifra = instante('hasta-las-puertas', 3).dentro?.montaje.solidos ?? [];
    const tramos = cifra
      .filter((solido) => solido.forma === 'hilo')
      .filter(({ id }) => id.startsWith('a-acarreo-abajo-'));
    const [sale, llega] = [tramos.at(0), tramos.at(-1)];
    const [n1, acarreo] = ['nand-n1', 'nand-acarreo'].map((id) => cifra.find((uno) => uno.id === id));
    if (llega === undefined || sale === undefined || n1 === undefined || acarreo === undefined)
      throw new Error('Tiene que haber un cable de la primera NAND a la del acarreo');
    expect(sale.en[1] - n1.en[1]).toBeCloseTo(0.35);
    expect(llega.hasta[1] - acarreo.en[1]).toBeCloseTo(0.35);
  });

  it('la ALU tiene ocho pisos y el de las unidades lleva dentro diez NAND', () => {
    const { solidos, dentro } = cpu.montaje(cpu.REPOSO);
    expect(solidos.filter(({ id }) => /^alu-cifra-\d$/.test(id))).toHaveLength(8);
    expect(dentro?.montaje.solidos.filter(({ forma }) => forma === 'hoja')).toHaveLength(10);
  });
});

describe('los órganos del EDVAC', () => {
  it('la memoria tiene sus 8192 palabras de 32 cifras', () => {
    const { solidos } = edvac.montaje(edvac.REPOSO);
    const copias = (id: string) => solidos.find((solido) => solido.id === id)?.copias?.cuantas ?? [0, 0, 0];
    expect(copias('m-palabras').reduce((a, b) => a * b)).toBe(8192);
    expect(copias('m/orden-resto')[0] + 1).toBe(32);
  });

  it('las órdenes empiezan por 1 y los números por 0, y antes de cargar no hay nada', () => {
    const cargada = edvac.montaje({ por: [], cargada: true });
    expect([luzDe(cargada, 'm/orden-primera'), luzDe(cargada, 'm/numero-primera')]).toEqual([1, 0]);
    expect(luzDe(edvac.montaje(edvac.REPOSO), 'm/orden-primera')).toBe(0);
  });
});
