/**
 * Lo que toca cada operación, comprobado contra direcciones calculadas a mano.
 *
 * El primer nodo rojinegro que da el asignador empieza en 0x10010, y cada uno ocupa un trozo de 48 bytes. Un
 * nodo: color en 0, madre en 8, izquierda en 16, derecha en 24 y clave en 32. Los del B-tree empiezan en
 * 0x100000 y miden 16 bytes por hijo: cuenta en 0, marca de hoja en 4, claves desde 8 e hijos detrás.
 */
import { describe, expect, it } from 'vitest';
import type { Hecho } from './hechos.ts';
import { CLAVES_COMO_MUCHO, CLAVE_MAXIMA, NADA, clavesDe, iniciarArbol, normalizar } from './modelo.ts';
import type { EstadoDelArbol, Estrategia, Forma, Operacion } from './modelo.ts';
import { aplicarPlan, dondeSeEncuentra, montar, motivoParaNoHacer, planear } from './planes.ts';

const forma = (estrategia: Estrategia, hijos = 4): Forma => ({
  estrategia,
  hijos,
  recambios: 0,
  semilla: 0,
  principio: 16,
});

const A = 0x10010;
const nodo = (orden: number): number => A + 48 * orden;

function traza(estado: EstadoDelArbol, tipo: Operacion['tipo'], clave = 0) {
  const plan = planear(estado, { tipo, clave });
  const accesos = plan.pasos.flatMap((paso) => paso.accesos);
  return {
    despues: aplicarPlan(estado, plan),
    resultado: plan.resultado,
    hechos: plan.pasos.map(({ hecho }) => hecho),
    comparaciones: plan.pasos.reduce((suma, paso) => suma + paso.comparaciones, 0),
    saltos: accesos.filter(({ salto }) => salto).length,
    accesos: accesos.map(
      ({ tipo: que, direccion, bytes }) =>
        `${que === 'lectura' ? 'L' : 'E'} ${direccion.toString(16)},${bytes}`,
    ),
  };
}
const tipos = (hechos: readonly Hecho[]): readonly string[] => hechos.map(({ tipo }) => tipo);
const L = (direccion: number, bytes = 8): string => `L ${direccion.toString(16)},${bytes}`;
const E = (direccion: number, bytes = 8): string => `E ${direccion.toString(16)},${bytes}`;

describe('el rojinegro', () => {
  const tres = montar(forma('rojinegro'), [20, 10, 30]);

  it('el primer nodo es la raíz: se escribe entero y se pinta de negro', () => {
    const { accesos, hechos, despues } = traza(iniciarArbol(forma('rojinegro')), 'poner', 20);
    expect(accesos).toEqual([E(A + 32), E(A + 8), E(A + 16), E(A + 24), E(A, 4), E(A, 4)]);
    expect(tipos(hechos)).toEqual(['confirma', 'cuelga', 'raiz-negra']);
    expect(despues.cabecera).toMatchObject({ raiz: A, n: 1 });
  });

  it('buscar baja hasta el fondo aunque pase por la clave, y la confirma al final', () => {
    const { accesos, comparaciones, saltos, resultado, hechos } = traza(tres, 'buscar', 20);
    // La 20, la 10, y otra vez la 20: es la primera que no es menor.
    expect(accesos).toEqual([L(A + 32), L(A + 16), L(nodo(1) + 32), L(nodo(1) + 24), L(A + 32)]);
    expect([comparaciones, saltos]).toEqual([3, 1]);
    expect(resultado).toEqual({ tipo: 'esta' });
    expect(hechos[0]).toMatchObject({ lado: 'izquierda', hijo: nodo(1) });
    expect(hechos[1]).toMatchObject({ lado: 'derecha', hijo: NADA });
  });

  it('si todas son menores no hay nada que confirmar', () => {
    const { hechos, comparaciones, resultado } = traza(tres, 'buscar', 99);
    expect(hechos.at(-1)).toEqual({ tipo: 'confirma', clave: 99, candidato: null, n: 3 });
    expect(comparaciones).toBe(2);
    expect(resultado).toEqual({ tipo: 'no-esta' });
  });

  it('con la tía roja repinta, y la raíz vuelve a negro', () => {
    const { hechos } = traza(tres, 'poner', 40);
    expect(tipos(hechos.slice(3))).toEqual(['cuelga', 'repinta', 'raiz-negra']);
    expect(hechos[4]).toMatchObject({
      hijo: { clave: 40 },
      padre: { clave: 30 },
      tio: { clave: 10 },
      abuelo: { clave: 20 },
    });
    expect(hechos[5]).toMatchObject({ raiz: { clave: 20 }, sola: false });
  });

  it.each([
    [[10, 20], 30, ['acaba'], 20],
    [[30, 20], 10, ['acaba'], 20],
    [[10, 30], 20, ['poner-en-fila', 'acaba'], 20],
    [[30, 10], 20, ['poner-en-fila', 'acaba'], 20],
  ])('con %j dentro, poner la %i gira para: %j', (inicial, clave, propositos, arriba) => {
    const { hechos, despues } = traza(montar(forma('rojinegro'), inicial), 'poner', clave);
    expect(hechos.flatMap((hecho) => (hecho.tipo === 'gira' ? [hecho.para] : []))).toEqual(propositos);
    expect(despues.cabecera.raiz).toBe(dondeSeEncuentra(despues, arriba));
    expect(hechos.at(-1)).toMatchObject({ sube: { clave: arriba }, colorSube: 1, colorBaja: 0 });
  });

  it('quitar una con dos hijas no copia ninguna clave: su sucesora ocupa el sitio con su nodo', () => {
    const { hechos, despues } = traza(tres, 'quitar', 20);
    expect(tipos(hechos.slice(-2))).toEqual(['busca-sucesor', 'descuelga']);
    expect(hechos.at(-1)).toMatchObject({ sustituto: { clave: 30 }, conSucesor: true, faltaUno: false });
    expect(despues.cabecera.raiz).toBe(nodo(2));
    expect(dondeSeEncuentra(despues, 10)).toBe(nodo(1));
    // El hueco que deja es el primero que se vuelve a dar.
    expect(dondeSeEncuentra(traza(despues, 'poner', 25).despues, 25)).toBe(A);
  });

  it('recorrer pasa por todas en orden, y cada vuelta a un nodo es otro salto', () => {
    const { hechos, resultado, accesos, saltos } = traza(tres, 'recorrer');
    expect(resultado).toEqual({ tipo: 'recorrido', claves: [10, 20, 30] });
    expect(tipos(hechos)).toEqual(['primer-nodo', 'recorre', 'recorre', 'recorre', 'fin-del-recorrido']);
    expect(hechos.flatMap((hecho) => (hecho.tipo === 'recorre' ? [hecho.viene] : []))).toEqual([
      'baja',
      'sube',
      'baja',
    ]);
    expect(accesos).toHaveLength(14);
    expect(saltos).toBe(4);
  });
});

describe('el B-tree', () => {
  const R = 0x10_0000;
  const lleno = montar(forma('b'), [10, 20, 30]);

  it('mira las claves de una en una y se para en la primera que no es menor', () => {
    const { accesos, comparaciones, saltos } = traza(lleno, 'buscar', 20);
    expect(accesos).toEqual([L(R, 4), L(R + 8), L(R + 16)]);
    // La 10, la 20 y si la 20 es la que se busca.
    expect([comparaciones, saltos]).toEqual([3, 0]);
  });

  it('parte la raíz llena: la de en medio sube a otra nueva', () => {
    const { hechos, despues } = traza(lleno, 'poner', 40);
    expect(tipos(hechos)).toEqual(['mira-nodo', 'raiz-nueva', 'parte', 'mete']);
    expect(hechos[2]).toMatchObject({ nodo: R, padre: R + 64, nuevo: R + 128, sube: 20, pasan: [30] });
    expect(hechos[3]).toMatchObject({ nodo: R + 128, orden: 1, corren: 0 });
    expect(despues.cabecera.raiz).toBe(R + 64);
    const buscar = traza(despues, 'buscar', 40);
    expect(buscar.saltos).toBe(1);
    expect(buscar.accesos.slice(0, 4)).toEqual([L(R + 64, 4), L(R + 72), L(R + 68, 4), L(R + 104)]);
  });

  it('la que se mete a la izquierda de la de en medio se queda en el nodo viejo', () => {
    const { hechos } = traza(lleno, 'poner', 15);
    expect(hechos[3]).toMatchObject({ nodo: R, orden: 1, corren: 0 });
  });

  it.each([
    [[10, 20, 30, 40], 10, ['mira-nodo', 'mira-nodo', 'saca', 'presta'], 30],
    [[20, 30, 40, 10], 40, ['mira-nodo', 'mira-nodo', 'saca', 'presta'], 20],
  ])('con %j dentro, al quitar la %i una hermana pasa una clave', (inicial, clave, pasos, separa) => {
    const { hechos, despues } = traza(montar(forma('b'), inicial), 'quitar', clave);
    expect(tipos(hechos)).toEqual(pasos);
    expect(hechos.at(-1)).toMatchObject({ sube: separa });
    expect(clavesDe(despues)).toEqual([10, 20, 30, 40].filter((una) => una !== clave));
  });

  it('cuando a nadie le sobran se juntan, y la raíz vacía se devuelve', () => {
    const justo = traza(montar(forma('b'), [10, 20, 30, 40]), 'quitar', 40).despues;
    const { hechos, despues } = traza(justo, 'quitar', 10);
    expect(tipos(hechos).slice(-3)).toEqual(['saca', 'funde', 'raiz-vacia']);
    expect(despues.cabecera).toMatchObject({
      raiz: R,
      n: 2,
      reserva: { siguiente: 3, libres: [R + 64, R + 128] },
    });
  });

  it('una clave de dentro se cambia por la anterior', () => {
    const { hechos } = traza(montar(forma('b'), [10, 20, 30, 40]), 'quitar', 20);
    expect(hechos[1]).toEqual({ tipo: 'cambia-por', clave: 20, nodo: R + 64, otra: 10, hoja: R });
    expect(hechos[2]).toMatchObject({ tipo: 'saca', clave: 10, quedan: 0, corto: true });
  });

  it('al quitar la última no queda ningún nodo', () => {
    const { despues, hechos } = traza(montar(forma('b'), [10]), 'quitar', 10);
    expect(hechos.at(-1)).toEqual({ tipo: 'raiz-vacia', nodo: R, nueva: NADA });
    expect(despues.cabecera).toMatchObject({ raiz: NADA, n: 0, reserva: { siguiente: 1, libres: [R] } });
  });
});

describe('el array ordenado', () => {
  const cinco = montar(forma('ordenado'), [10, 20, 30, 40, 50]);

  it('parte por la mitad y confirma la que queda', () => {
    const { accesos, comparaciones, saltos, hechos } = traza(cinco, 'buscar', 40);
    expect(accesos).toEqual([L(A + 16), L(A + 32), L(A + 24), L(A + 24)]);
    expect([comparaciones, saltos]).toEqual([4, 0]);
    expect(hechos[0]).toEqual({ tipo: 'mira-medio', clave: 40, orden: 2, suya: 30, desde: 3, hasta: 5 });
  });

  it('para meter una corre las de detrás, de la última a la primera', () => {
    const { accesos, despues } = traza(cinco, 'poner', 35);
    expect(accesos.slice(-5)).toEqual([L(A + 32), E(A + 40), L(A + 24), E(A + 32), E(A + 24)]);
    expect(clavesDe(despues)).toEqual([10, 20, 30, 35, 40, 50]);
  });

  it('al llenarse pide otro del doble y devuelve el viejo', () => {
    const ocho = montar(forma('ordenado'), [1, 2, 3, 4, 5, 6, 7, 8]);
    expect(ocho.cabecera.capacidad).toBe(8);
    const { hechos, despues } = traza(ocho, 'poner', 9);
    expect(hechos.at(-2)).toMatchObject({ tipo: 'crece', viejo: A, capacidad: 16, n: 8 });
    expect(despues.cabecera).toMatchObject({ capacidad: 16, n: 9 });
    expect(despues.cabecera.raiz).not.toBe(A);
  });

  it('recorrer lee una línea en cada paso', () => {
    const nueve = montar(forma('ordenado'), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const { hechos, saltos } = traza(nueve, 'recorrer');
    expect(tipos(hechos)).toEqual(['recorre', 'recorre', 'fin-del-recorrido']);
    expect(hechos[1]).toEqual({ tipo: 'recorre', lugar: 8, claves: [9], viene: 'seguido' });
    expect(saltos).toBe(0);
  });
});

describe('lo que no se puede pedir', () => {
  const vacio = iniciarArbol(forma('rojinegro'));
  it.each([-1, 0.5, Number.NaN, CLAVE_MAXIMA + 1])('la clave %d', (clave) => {
    expect(motivoParaNoHacer(vacio, { tipo: 'buscar', clave })).toBe('clave-rara');
    expect(motivoParaNoHacer(vacio, { tipo: 'recorrer', clave })).toBeNull();
  });

  it('una clave más de las que admite la mesa, pero sí repetir una', () => {
    const todas = Array.from({ length: CLAVES_COMO_MUCHO }, (_, clave) => clave);
    const repleto = montar(forma('b', 32), [...todas, 5000]);
    expect(repleto.cabecera.n).toBe(CLAVES_COMO_MUCHO);
    expect(motivoParaNoHacer(repleto, { tipo: 'poner', clave: 5000 })).toBe('no-cabe-mas');
    expect(motivoParaNoHacer(repleto, { tipo: 'poner', clave: 7 })).toBeNull();
    expect(motivoParaNoHacer(repleto, { tipo: 'quitar', clave: 5000 })).toBeNull();
  });
});

describe('montar', () => {
  it('con recambios acaba con las mismas claves en otros sitios', () => {
    const claves = Array.from({ length: 50 }, (_, clave) => clave);
    const nuevo = montar(forma('rojinegro'), claves);
    const viejo = montar({ ...forma('rojinegro'), recambios: 200 }, claves);
    expect(clavesDe(viejo)).toEqual(claves);
    const quietas = claves.filter(
      (clave) => dondeSeEncuentra(nuevo, clave) === dondeSeEncuentra(viejo, clave),
    );
    expect(quietas.length).toBeLessThan(10);
  });

  it('no mete dos veces la misma, ni las que no son claves', () => {
    expect(clavesDe(montar(forma('ordenado'), [3, 3, -1, 2.5, 1]))).toEqual([1, 3]);
    expect(clavesDe(montar({ ...forma('b'), recambios: 9 }, [3]))).toEqual([3]);
  });

  it('normaliza lo que pide el lector', () => {
    expect(normalizar({ estrategia: 'b', hijos: 9, recambios: -3, semilla: 2.7, principio: 47 })).toEqual({
      estrategia: 'b',
      hijos: 8,
      recambios: 0,
      semilla: 2,
      principio: 32,
    });
    expect(
      normalizar({ estrategia: 'ordenado', hijos: 1000, recambios: 1e9, semilla: 0, principio: 99 }),
    ).toMatchObject({
      estrategia: 'ordenado',
      hijos: 32,
      recambios: 2000,
      principio: 48,
    });
  });
});
