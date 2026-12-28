import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cuaternion, girar, suma } from './algebra.ts';
import { anchoDeLetra, camaraDe, proyectar } from './camara.ts';
import {
  atril,
  bandeja,
  caja,
  carrete,
  cartela,
  celdas,
  conCamara,
  dePie,
  enCuesta,
  enFila,
  flecha,
  flechaConCodos,
  letra,
  limites,
  medidaDe,
  pasosDe,
  sitiosDelArbol,
  tarjeta,
  verTodo,
} from './formas.ts';
import type { Rama } from './formas.ts';
import type { Solido, V3 } from './montaje.ts';

const unidadV3 = fc.tuple(
  fc.integer({ min: -40, max: 40 }),
  fc.integer({ min: 0, max: 20 }),
  fc.integer({ min: -40, max: 40 }),
);
const mide = fc.tuple(
  fc.integer({ min: 1, max: 30 }),
  fc.integer({ min: 1, max: 10 }),
  fc.integer({ min: 1, max: 30 }),
);
const cajas = fc
  .array(fc.tuple(unidadV3, mide), { minLength: 1, maxLength: 8 })
  .map((unas) => unas.map(([en, m], i) => caja(`c${String(i)}`, null, en, m, 'papel')));

describe('caja y letra', () => {
  it('sin pieza no lleva `pieza`, y lo que se añade manda', () => {
    expect(caja('a', null, [0, 0, 0], [1, 2, 3], 'papel')).not.toHaveProperty('pieza');
    expect(caja('a', 'p', [0, 0, 0], [1, 2, 3], 'papel', { luz: 1, turno: 0.5 })).toEqual({
      id: 'a',
      pieza: 'p',
      forma: 'caja',
      en: [0, 0, 0],
      mide: [1, 2, 3],
      material: 'papel',
      luz: 1,
      turno: 0.5,
    });
  });

  it('la letra es de código si no se dice otra', () => {
    expect(letra('x', 1)).toEqual({ texto: 'x', en: [0, 0], cuerpo: 1, letra: 'codigo' });
    expect(letra('x', 1, [2, 3], { letra: 'interfaz', tinta: 'claro' })).toEqual({
      texto: 'x',
      en: [2, 3],
      cuerpo: 1,
      letra: 'interfaz',
      tinta: 'claro',
    });
  });
});

describe('dePie', () => {
  it('se apoya en su canto de abajo y crece hacia arriba, con el grueso hacia quien lee', () => {
    const [de, a] = limites([dePie('p', null, [2, 1, -3], [8, 5, 0.5], 'papel')]);
    [-2, 1, -3].forEach((borde, eje) => {
      expect(de[eje]).toBeCloseTo(borde);
    });
    [6, 6, -2.5].forEach((borde, eje) => {
      expect(a[eje]).toBeCloseTo(borde);
    });
  });

  it('echada hacia atrás no se hunde en lo que la sostiene, y se queda donde se apoya', () => {
    fc.assert(
      fc.property(unidadV3, mide, fc.integer({ min: 0, max: 90 }), (en, [ancho, grueso, alto], echada) => {
        const [de, a] = limites([dePie('p', null, en, [ancho, alto, grueso], 'papel', { echada })]);
        expect(de[1]).toBeCloseTo(en[1]);
        expect(a[2]).toBeGreaterThanOrEqual(en[2] - 1e-9);
        expect(a[1]).toBeLessThanOrEqual(en[1] + alto + grueso + 1e-9);
      }),
    );
  });

  it('lleva los renglones de una tarjeta, y lo que se añade manda', () => {
    const { impresos, luz, giro } = dePie('p', 'q', [0, 0, 0], [8, 5, 0.5], 'laca', {
      renglones: ['uno', '', 'dos'],
      cuerpo: 0.8,
      letra: 'interfaz',
      tinta: 'claro',
      luz: 1,
    });
    expect(impresos).toEqual(
      tarjeta('t', null, [0, 0, 0], {
        renglones: ['uno', '', 'dos'],
        cuerpo: 0.8,
        letra: 'interfaz',
        tinta: 'claro',
      }).impresos,
    );
    expect(luz).toBe(1);
    expect(giro).toEqual([90, 0, 0]);
  });
});

describe('tarjeta', () => {
  it('la letra cabe siempre, a lo ancho y a lo hondo, y los renglones no se pisan', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ maxLength: 40 }), { minLength: 1, maxLength: 6 }),
        fc.double({ min: 0.2, max: 4, noNaN: true }),
        (renglones, cuerpo) => {
          const una = tarjeta('t', null, [0, 0, 0], { renglones, cuerpo });
          if (una.forma !== 'caja') throw new Error('Una tarjeta es una caja');
          const zs = (una.impresos ?? []).map(({ en: [, z] }) => z);
          for (const { texto, en, cuerpo: suyo } of una.impresos ?? []) {
            expect(anchoDeLetra(texto, suyo)).toBeLessThan(una.mide[0]);
            expect(Math.abs(en[1]) + suyo / 2).toBeLessThan(una.mide[2] / 2 + 1e-9);
          }
          zs.slice(1).forEach((z, i) => {
            expect(z - (zs[i] ?? 0)).toBeGreaterThanOrEqual(cuerpo * 1.25 - 1e-9);
          });
        },
      ),
    );
  });

  it('un renglón vacío deja su sitio y no se imprime', () => {
    const una = tarjeta('t', 'p', [0, 0, 0], { renglones: ['a', '', 'b'] });
    expect(una.impresos?.map(({ texto, en }) => [texto, en[1]])).toEqual([
      ['a', -1.25],
      ['b', 1.25],
    ]);
  });

  it('crece por encima de lo que se le pide solo si hace falta', () => {
    expect(medidaDe({ renglones: ['a'], ancho: 9, fondo: 5 })).toEqual([9, 5]);
    expect(medidaDe({ renglones: ['abcdefghij'], ancho: 2 })[0]).toBeCloseTo(6.2 + 1.2);
  });

  it('acepta otra letra, otra tinta y otro material', () => {
    const una = tarjeta('t', null, [0, 0, 0], {
      renglones: ['a'],
      letra: 'interfaz',
      tinta: 'acento',
      material: 'cobre',
      grosor: 2,
    });
    expect(una).toMatchObject({ material: 'cobre', mide: [expect.any(Number), 2, expect.any(Number)] });
    expect(una.impresos).toEqual([{ texto: 'a', en: [0, 0], cuerpo: 1, letra: 'interfaz', tinta: 'acento' }]);
  });
});

describe('cartela', () => {
  it('no se hunde en lo que la sostiene, y el pie llega del suelo a la placa', () => {
    fc.assert(
      fc.property(
        unidadV3,
        fc.string({ minLength: 1, maxLength: 20 }),
        fc.double({ min: 0.4, max: 3, noNaN: true }),
        fc.double({ min: 0, max: 5, noNaN: true }),
        (en, texto, cuerpo, alza) => {
          const [placa, pie] = cartela('c', null, en, { renglones: [texto], cuerpo, alza });
          if (placa === undefined || pie?.forma !== 'caja') throw new Error('Una cartela son dos cajas');
          // El borde que baja es el de delante.
          const borde = girar(
            [0, 0, medidaDe({ renglones: [texto], cuerpo })[1] / 2],
            cuaternion(placa.giro ?? [0, 0, 0]),
          );
          expect(placa.en[1] + borde[1]).toBeCloseTo(en[1] + alza, 9);
          expect(pie.en[1]).toBe(en[1]);
          expect(pie.en[1] + pie.mide[1]).toBeCloseTo(placa.en[1], 9);
        },
      ),
    );
  });

  it('se inclina hacia quien lee, y la luz es de la placa', () => {
    const [placa, pie] = cartela('c', 'p', [0, 0, 0], { renglones: ['x'] }, { luz: 1, aparte: [0, 1, 0] });
    expect(placa).toMatchObject({ id: 'c', pieza: 'p', giro: [35, 0, 0], luz: 1, aparte: [0, 1, 0] });
    expect(pie).toMatchObject({ id: 'c/pie', pieza: 'p', luz: 0, aparte: [0, 1, 0], impresos: [] });
  });
});

describe('enFila', () => {
  it('reparte a la misma distancia y deja el centro donde se pide', () => {
    expect(enFila(3, 2, [10, 1, 5])).toEqual([
      [8, 1, 5],
      [10, 1, 5],
      [12, 1, 5],
    ]);
    expect(enFila(2, 4, [0, 0, 1], 'z')).toEqual([
      [0, 0, -1],
      [0, 0, 3],
    ]);
    expect(enFila(0, 2)).toEqual([]);
  });
});

describe('celdas', () => {
  it('ninguna pisa a la de al lado, por larga que sea su letra', () => {
    fc.assert(
      fc.property(fc.array(fc.string({ maxLength: 20 }), { minLength: 2, maxLength: 12 }), (textos) => {
        const fila = celdas('f', 'p', { celdas: textos.map((texto) => ({ texto })), centro: [0, 0, 0] });
        const bordes = fila.map((una) => limites([una]));
        bordes.slice(1).forEach(([de], i) => {
          expect(de[0]).toBeGreaterThan(bordes[i]?.[1][0] ?? Infinity);
        });
      }),
    );
  });

  it('cada una puede ser su propia pieza, con su luz y su letrero al pie', () => {
    const fila = celdas(
      'f',
      'fila',
      {
        celdas: [{ texto: '7f', pieza: 'fila/primera', luz: 1 }, {}],
        centro: [0, 0, 0],
        alPie: (i) => `+${String(i)}`,
      },
      { aparte: [0, 2, 0] },
    );
    expect(fila.map(({ id, pieza, luz }) => [id, pieza, luz])).toEqual([
      ['f/0', 'fila/primera', 1],
      ['f/0/pie', 'fila/primera', undefined],
      ['f/1', 'fila', 0],
      ['f/1/pie', 'fila', undefined],
    ]);
    expect(fila[0]?.impresos?.[0]?.texto).toBe('7f');
    expect(fila[1]?.impresos?.[0]?.texto).toBe('+0');
    expect(fila[2]?.impresos).toEqual([]);
    expect(fila.every(({ aparte }) => aparte?.[1] === 2)).toBe(true);
    // El pie va delante de su celda, sin tocarla.
    expect(limites(fila.slice(1, 2))[0][2]).toBeGreaterThan(limites(fila.slice(0, 1))[1][2]);
  });
});

describe('limites y bandeja', () => {
  it('cuenta las copias, los hilos y lo que no tiene medida', () => {
    const copias: Solido = {
      ...caja('a', null, [0, 0, 0], [2, 1, 2], 'papel'),
      copias: { cuantas: [3, 1, 2], paso: [4, 0, 5] },
    };
    expect(limites([copias])).toEqual([
      [-1, 0, -1],
      [9, 1, 6],
    ]);
    expect(limites(flecha('f', null, [0, 0, 0], [5, 1, -3]).slice(0, 1))).toEqual([
      [0, 0, -3],
      [5, 1, 0],
    ]);
  });

  it('lo que gira ocupa lo que ocupa girado, y sus copias se apartan sin girar', () => {
    const [de, a] = limites([
      {
        ...caja('a', null, [10, 0, 0], [6, 1, 2], 'papel', { giro: [0, 90, 0] }),
        copias: { cuantas: [2, 1, 1], paso: [8, 0, 0] },
      },
    ]);
    // Cada una gira un cuarto de vuelta en su sitio y su largo va hacia el fondo. La fila sigue yendo hacia la derecha.
    [9, 0, -3].forEach((borde, eje) => {
      expect(de[eje]).toBeCloseTo(borde);
    });
    [19, 1, 3].forEach((borde, eje) => {
      expect(a[eje]).toBeCloseTo(borde);
    });
  });

  it('la bandeja los rodea a todos y queda justo debajo', () => {
    fc.assert(
      fc.property(cajas, (unas) => {
        const [de, a] = limites(unas);
        const [suDe, suA] = limites([bandeja('b', null, unas, { margen: 0.5, grosor: 0.3 })]);
        expect(suDe[0]).toBeCloseTo(de[0] - 0.5);
        expect(suA[2]).toBeCloseTo(a[2] + 0.5);
        expect(suA[1]).toBeCloseTo(de[1]);
        expect(suDe[1]).toBeCloseTo(de[1] - 0.3);
      }),
    );
  });
});

describe('flecha', () => {
  it('tendida llega con su bola, y recogida se queda en su principio casi sin verse', () => {
    const [hilo, punta] = flecha('f', 'p', [0, 1, 0], [5, 2, 0], { radio: 0.1, arco: 2 }, { turno: 1 });
    expect(hilo).toMatchObject({ forma: 'hilo', hasta: [5, 2, 0], arco: 2, luz: 1, pieza: 'p', turno: 1 });
    expect(punta).toMatchObject({ id: 'f/punta', forma: 'esfera', mide: [0.4, 0.4, 0.4], en: [5, 1.8, 0] });
    const [suelto, sinPunta] = flecha('f', null, [0, 1, 0], [5, 2, 0], { tendida: false });
    expect(suelto).toMatchObject({ hasta: [0, 1.01, 0], arco: 0, luz: 0, radio: 0.001 });
    expect(suelto).not.toHaveProperty('pieza');
    expect(sinPunta).toMatchObject({ mide: [0.002, 0.002, 0.002] });
  });
});

describe('flechaConCodos', () => {
  const camino = fc.array(unidadV3, { minLength: 2, maxLength: 7 });

  it('pasa por todos los puntos en orden, y la bola grande está en el último', () => {
    fc.assert(
      fc.property(camino, (puntos) => {
        const solidos = flechaConCodos('f', 'p', puntos, { radio: 0.1 });
        const tramos = solidos.flatMap((uno) => (uno.forma === 'hilo' ? [[uno.en, uno.hasta]] : []));
        expect(tramos).toEqual(puntos.slice(1).map((a, i) => [puntos[i], a]));
        const bolas = solidos.flatMap((uno) => (uno.forma === 'esfera' ? [[uno.id, uno.mide[0]]] : []));
        expect(bolas.at(-1)).toEqual(['f/punta', 0.4]);
        expect(bolas.slice(0, -1).every(([, ancha]) => ancha === 0.2)).toBe(true);
      }),
    );
  });

  it('recogida son los mismos sólidos, juntos donde acaba y casi sin verse', () => {
    fc.assert(
      fc.property(camino, (puntos) => {
        const recogida = flechaConCodos('f', null, puntos, { tendida: false }, { turno: 1 });
        expect(recogida.map(({ id }) => id)).toEqual(flechaConCodos('f', null, puntos).map(({ id }) => id));
        const [desde, hasta] = limites(recogida);
        const [x, y, z] = puntos.at(-1) ?? [0, 0, 0];
        [
          [x, desde[0], hasta[0]],
          [y - 0.1, desde[1], hasta[1]],
          [z, desde[2], hasta[2]],
        ].forEach(([donde = 0, de, a]) => {
          expect(de).toBeCloseTo(donde, 1);
          expect(a).toBeCloseTo(donde, 1);
        });
        expect(recogida.every(({ luz, turno }) => luz === 0 && turno === 1)).toBe(true);
      }),
    );
  });
});

describe('enCuesta', () => {
  const grados = fc.integer({ min: 1, max: 89 });

  it('apoya su borde de delante donde se pide, y desde ahí sube hacia atrás', () => {
    fc.assert(
      fc.property(unidadV3, mide, grados, (en, medida, cuanto) => {
        const puesta = enCuesta(caja('a', 'p', en, medida, 'papel'), cuanto);
        const borde = (lado: number): V3 =>
          suma(puesta.en, girar([0, 0, (lado * medida[2]) / 2], cuaternion(puesta.giro ?? [0, 0, 0])));
        borde(1).forEach((donde, eje) => {
          expect(donde).toBeCloseTo(en[eje] ?? NaN, 6);
        });
        expect(borde(-1)[1]).toBeGreaterThan(en[1]);
        expect(borde(-1)[2]).toBeLessThan(en[2]);
      }),
    );
  });

  it('lo demás se queda como estaba, y si no se dice cuánto, se inclina 35 grados', () => {
    const suya = tarjeta('a', 'p', [0, 0, 0], { renglones: ['hola'] }, { luz: 1 });
    expect(enCuesta(suya)).toEqual({ ...suya, en: enCuesta(suya).en, giro: [35, 0, 0] });
  });

  it('un hilo no tiene cara que inclinar', () => {
    const [hilo] = flecha('a', 'p', [0, 0, 0], [1, 0, 0]);
    expect(() => enCuesta(hilo ?? caja('b', 'p', [0, 0, 0], [1, 1, 1], 'papel'))).toThrow(RangeError);
  });
});

describe('sitiosDelArbol', () => {
  const { arbol } = fc.letrec<{ arbol: Rama }>((tie) => ({
    arbol: fc.record({
      id: fc.uuid(),
      hijos: fc.oneof(
        { maxDepth: 4 },
        fc.constant<readonly Rama[]>([]),
        fc.array(tie('arbol'), { maxLength: 3 }),
      ),
    }),
  }));
  const nodos = ({ id, hijos = [] }: Rama): readonly string[] => [id, ...hijos.flatMap(nodos)];

  it('dos nodos del mismo nivel nunca están más cerca que dos hojas', () => {
    fc.assert(
      fc.property(arbol, (raiz) => {
        const sitios = sitiosDelArbol(raiz, { entreHojas: 3, entreNiveles: 4 });
        expect([...sitios.keys()].sort()).toEqual([...nodos(raiz)].sort());
        const porNivel = Map.groupBy(sitios.values(), ([, , z]) => z);
        for (const fila of porNivel.values()) {
          const xs = fila.map(([x]) => x).sort((a, b) => a - b);
          xs.slice(1).forEach((x, i) => {
            expect(x - (xs[i] ?? 0)).toBeGreaterThanOrEqual(3 - 1e-9);
          });
        }
      }),
    );
  });

  it('el padre queda en medio, la raíz al fondo, y todo alrededor del centro', () => {
    const sitios = sitiosDelArbol(
      { id: 'r', hijos: [{ id: 'a' }, { id: 'b', hijos: [{ id: 'c' }, { id: 'd' }] }] },
      { entreHojas: 2, entreNiveles: 3, centro: [10, 1, 0] },
    );
    expect(Object.fromEntries(sitios)).toEqual({
      a: [8, 1, 0],
      b: [11, 1, 0],
      c: [10, 1, 3],
      d: [12, 1, 3],
      r: [9.5, 1, -3],
    });
  });

  it('no admite dos nodos con el mismo nombre', () => {
    expect(() =>
      sitiosDelArbol({ id: 'r', hijos: [{ id: 'r' }] }, { entreHojas: 1, entreNiveles: 1 }),
    ).toThrow('«r»');
  });
});

describe('verTodo', () => {
  const esquinas = (solidos: readonly Solido[]): readonly V3[] => {
    const [de, a] = limites(solidos);
    return [de[0], a[0]].flatMap((x) =>
      [de[1], a[1]].flatMap((y) => [de[2], a[2]].map((z): V3 => [x, y, z])),
    );
  };

  it('se ve todo, en el teléfono y en el libro abierto, y más cerca ya no se vería', () => {
    fc.assert(
      fc.property(cajas, (unas) => {
        const pose = verTodo(unas);
        const seVe = (distancia: number, marco: { ancho: number; alto: number }): boolean =>
          esquinas(unas).every((esquina) => {
            const { x, y } = proyectar(camaraDe({ ...pose, distancia }, marco), esquina);
            return x >= 0 && x <= 1 && y >= 0 && y <= 1;
          });
        const marcos = [
          { ancho: 340, alto: 323 },
          { ancho: 1108, alto: 324 },
        ];
        expect(marcos.every((marco) => seVe(pose.distancia, marco))).toBe(true);
        expect(marcos.every((marco) => seVe(pose.distancia * 0.8, marco))).toBe(false);
      }),
    );
  });

  it('deja elegir desde dónde, y `conCamara` la pone en el montaje', () => {
    const unas = [caja('a', null, [0, 0, 0], [4, 1, 4], 'papel')];
    expect(verTodo(unas, { grados: 10, altura: 60 })).toMatchObject({
      grados: 10,
      altura: 60,
      mira: [0, 0.5, 0],
    });
    expect(conCamara(unas)).toEqual({ metros: 1e-2, pose: verTodo(unas), solidos: unas });
    expect(conCamara(unas, { metros: 1, grados: 5 }).pose.grados).toBe(5);
    expect(conCamara(unas, { metros: 1 }).metros).toBe(1);
  });
});

describe('pasosDe', () => {
  it('da el estado de cada paso, y avisa del que no hay', () => {
    const estado = pasosDe({ ida: ['a', 'b'] });
    expect(estado('ida', 1)).toBe('b');
    expect(() => estado('ida', 2)).toThrow('El montaje no conoce el paso 3 de «ida»');
    expect(() => estado('vuelta', 0)).toThrow('«vuelta»');
  });
});

describe('un atril', () => {
  const { giro, punto } = atril([1, 2, 3], 30);

  it('empieza en su borde de delante y sube hacia atrás', () => {
    expect(punto(0, 0)).toEqual([1, 2, 3]);
    const [x, y, z] = punto(-4, 10);
    expect(x).toBe(-3);
    expect(y).toBeCloseTo(7);
    expect(z).toBeCloseTo(3 - 10 * Math.cos(Math.PI / 6));
  });

  it('lo que se apoya en él queda a ras, esté a la altura que esté de la cuesta', () => {
    const base = (sube: number, encima: number): Solido =>
      caja('a', null, punto(0, sube, encima), [2, 0.5, 2], 'papel', { giro });
    const gira = cuaternion(giro);
    for (const [sube, encima] of [
      [1, 0],
      [6, 0.4],
    ] as const) {
      const { en } = base(sube, encima);
      // Las cuatro esquinas de la base están en el plano que pasa por el borde, a `encima` de él.
      for (const esquina of [-1, 1].flatMap((x) => [-1, 1].map((z): V3 => [x, 0, z]))) {
        const [, y, z] = suma(en, girar(esquina, gira));
        const alPlano = (y - 2) * Math.cos(Math.PI / 6) + (z - 3) * Math.sin(Math.PI / 6);
        expect(alPlano).toBeCloseTo(encima);
      }
    }
  });
});

describe('un carrete', () => {
  it('de pie y tumbado ocupa lo que mide, y se apoya en el suelo', () => {
    const de = (tumbado: boolean) =>
      limites(carrete('a', null, 'A', [5, 1, 2], { ancho: 3, alto: 2, tumbado })).flat();
    [3.5, 1, 0.5, 6.5, 3, 3.5].forEach((borde, i) => {
      expect(de(false)[i]).toBeCloseTo(borde);
    });
    [3.5, 1, 1, 6.5, 4, 3].forEach((borde, i) => {
      expect(de(true)[i]).toBeCloseTo(borde);
    });
  });

  it('las vueltas caben entre las dos tapas', () => {
    for (const tumbado of [false, true]) {
      const [abajo, vueltas, arriba] = carrete('a', 'hilo', 'A', [0, 0, 0], { tumbado }).map((uno) =>
        limites([uno]),
      );
      const eje = tumbado ? 2 : 1;
      expect(vueltas?.[0][eje]).toBeGreaterThan(abajo?.[1][eje] ?? 9);
      expect(vueltas?.[1][eje]).toBeLessThan(arriba?.[0][eje] ?? 0);
    }
  });
});
