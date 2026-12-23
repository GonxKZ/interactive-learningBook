import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { planDe } from './estado.ts';
import { motor } from './motor.ts';
import { examinar, piezas } from './piezas.ts';

const configuracion: Configuracion = {
  efectos: ['sombras', 'oclusion', 'particulas', 'suavizado', 'brillos'],
  reparto: 'grandes-primero',
  antesDe: [],
  sinBarreras: [],
  historiaOlvidada: false,
  desde: 'declarar',
  fotogramas: 1,
};
const SEGUIR: Accion = { tipo: 'seguir' };
function hasta(fase: Estado['fase'], cambios: Partial<Configuracion> = {}, mas = 0): Estado {
  let estado = motor.iniciar({ ...configuracion, ...cambios });
  while (estado.fase !== fase) estado = motor.reducir(estado, SEGUIR).estado;
  for (let paso = 0; paso < mas; paso += 1) estado = motor.reducir(estado, SEGUIR).estado;
  return estado;
}
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = examinar(estado, id);
  if (suya === null) throw new Error(`No existe «${id}»`);
  return suya;
}
const cifras = (estado: Estado, id: string): Readonly<Record<string, string>> =>
  Object.fromEntries((pieza(estado, id).cifras ?? []).map(({ nombre, valor }) => [nombre, valor]));
const hacia = (estado: Estado, id: string, tipo: string): readonly string[] =>
  pieza(estado, id).relaciones.flatMap((una) => (una.tipo === tipo ? [una.hacia] : []));

describe('el grafo', () => {
  it('crece según se declaran los pases', () => {
    const inicial = motor.iniciar(configuracion);
    expect(pieza(inicial, 'grafo')).toMatchObject({ valor: '0 pases', partes: [] });
    const uno = motor.reducir(inicial, SEGUIR).estado;
    expect(pieza(uno, 'grafo')).toMatchObject({ valor: '1 pase', partes: ['pase/mapa-de-sombras'] });
    expect(examinar(uno, 'pase/profundidad')).toBeNull();
    expect(pieza(hasta('descartar'), 'grafo').valor).toBe('12 pases');
  });

  it('cuenta los que van sobrando, de uno en uno', () => {
    const efectos: Configuracion['efectos'] = ['oclusion', 'revision'];
    const valor = (mas: number) => pieza(hasta('descartar', { efectos }, mas), 'grafo').valor;
    expect([valor(0), valor(1), valor(2)]).toEqual(['8 pases', '8 pases, 1 de más', '8 pases, 2 de más']);
    const estado = hasta('repartir', { efectos });
    expect(pieza(estado, 'pase/tono')).toMatchObject({
      valor: 'Quitado: nadie mira lo que hace',
      relaciones: [],
    });
    expect(pieza(hasta('ejecutar', { efectos }), 'grafo').valor).toBe('8 pases, 4 de más');
  });
});

describe('un pase', () => {
  it('dice qué lee, qué escribe y cuánto tarda desde que se declara', () => {
    const estado = hasta('descartar');
    expect(pieza(estado, 'pase/oclusion')).toMatchObject({ valor: 'Declarado', relaciones: [] });
    expect(cifras(estado, 'pase/oclusion')).toEqual({
      Lee: 'la profundidad y las normales',
      Escribe: 'la oclusión con grano',
      'Lo que tarda': '0,9 ms',
    });
    expect(cifras(estado, 'pase/mapa-de-sombras')['Lee']).toBe('nada');
    expect(cifras(estado, 'pase/presentar')['Escribe']).toBe('nada');
  });

  it('compilado, dice a quién espera, una vez a cada uno', () => {
    const estado = hasta('ejecutar');
    expect(hacia(estado, 'pase/iluminar', 'necesita')).toEqual([
      'recurso/profundidad',
      'recurso/color',
      'recurso/normales',
      'recurso/material',
      'recurso/sombras',
      'recurso/oclusion-suave',
    ]);
    expect(hacia(estado, 'pase/iluminar', 'alimenta')).toEqual(['recurso/luz']);
    const espera = hacia(estado, 'pase/iluminar', 'espera');
    expect(espera).toContain('pase/geometria');
    expect(new Set(espera).size).toBe(espera.length);
    // Las partículas escriben encima de la misma luz que leen.
    expect(hacia(estado, 'pase/particulas', 'alimenta')).toEqual([]);
  });

  it('al ejecutarse enseña cuándo, y si ha leído algo mal, qué', () => {
    const bien = hasta('acabado');
    expect(pieza(bien, 'pase/geometria').valor).toBe('De 0,5 ms a 2,3 ms');
    const mal = hasta('acabado', { sinBarreras: ['geometria/oclusion/normales'] });
    expect(pieza(mal, 'pase/oclusion').explicacion).toContain('lee las normales cuando el pase «Geometría»');
    expect(pieza(bien, 'pase/oclusion').explicacion).not.toContain('cuando');
  });
});

describe('la memoria', () => {
  it('no existe hasta que se reparte', () => {
    const antes = hasta('repartir');
    expect(pieza(antes, 'memoria')).toMatchObject({ valor: 'Sin repartir', cifras: [], partes: [] });
    expect(pieza(antes, 'aparte')).toMatchObject({ valor: 'Nada', partes: [] });
    expect(pieza(antes, 'barreras')).toMatchObject({ valor: '0 barreras', partes: [] });
    expect(examinar(antes, 'recurso/luz')).toBeNull();
    expect(examinar(antes, 'barrera/geometria/oclusion/normales')).toBeNull();
  });

  it('dice lo que ocupa y lo que ocuparía', () => {
    const estado = hasta('ejecutar');
    expect(pieza(estado, 'memoria').valor).toBe('65,6 MiB');
    expect(cifras(estado, 'memoria')).toEqual({
      'Hace falta a la vez, en el peor momento': '65,6 MiB',
      'Si cada uno tuviera la suya': '87,5 MiB',
      'Aparte, lo que sobrevive': '15,9 MiB',
    });
    expect(pieza(estado, 'memoria').partes).toHaveLength(10);
  });

  it('cada recurso, su tamaño, su vida y con quién comparte', () => {
    const estado = hasta('ejecutar');
    expect(pieza(estado, 'recurso/profundidad')).toMatchObject({
      nombre: 'La profundidad',
      padre: 'memoria',
      valor: '7,9 MiB',
    });
    expect(cifras(estado, 'recurso/profundidad')).toMatchObject({
      Tamaño: '1920 × 1080',
      Desde: 'Profundidad',
      Hasta: 'Partículas',
    });
    const conSitio = planDe(estado).estancias.flatMap(({ recurso }) =>
      hacia(estado, `recurso/${recurso}`, 'compite').map((otro) => [`recurso/${recurso}`, otro]),
    );
    expect(conSitio.length).toBeGreaterThan(0);
    // Compartir va en los dos sentidos.
    for (const [uno = '', otro = ''] of conSitio) expect(hacia(estado, otro, 'compite')).toContain(uno);
    const sueltos = hasta('ejecutar', { reparto: 'sin-compartir' });
    expect(hacia(sueltos, 'recurso/luz', 'compite')).toEqual([]);
  });

  it('la historia y la imagen van aparte, y si se olvida, la historia, con los demás', () => {
    const estado = hasta('ejecutar');
    expect(pieza(estado, 'aparte')).toMatchObject({
      valor: 'la historia y la imagen',
      partes: ['recurso/historia', 'recurso/imagen'],
    });
    expect(pieza(estado, 'recurso/historia')).toMatchObject({ padre: 'aparte' });
    expect(cifras(estado, 'recurso/historia')['Empieza en']).toBeUndefined();
    const mal = hasta('ejecutar', { historiaOlvidada: true });
    expect(pieza(mal, 'recurso/historia').padre).toBe('memoria');
    expect(pieza(mal, 'recurso/historia').explicacion).toContain('nadie lo ha dicho');
    expect(examinar(hasta('ejecutar', { efectos: [] }), 'recurso/historia')).toBeNull();
  });
});

describe('las barreras', () => {
  it('se cuentan las que están puestas, y las quitadas se siguen viendo', () => {
    const id = 'geometria/oclusion/normales';
    const [con, sin] = [hasta('ejecutar'), hasta('ejecutar', { sinBarreras: [id] })];
    const cuantas = planDe(con).barreras.length;
    expect(pieza(con, 'barreras').valor).toBe(`${cuantas} barreras`);
    expect(pieza(sin, 'barreras').valor).toBe(`${cuantas - 1} barreras`);
    expect(pieza(sin, 'barreras').partes).toHaveLength(cuantas);
    expect([pieza(con, `barrera/${id}`).valor, pieza(sin, `barrera/${id}`).valor]).toEqual([
      'Puesta',
      'No está',
    ]);
    expect(pieza(con, `barrera/${id}`)).toMatchObject({
      nombre: '«Oclusión ambiental» espera a «Geometría»',
      explicacion:
        'El pase «Oclusión ambiental» espera a que el pase «Geometría» acabe de escribir las normales.',
    });
  });

  it('las de leer protegen lo que se lee, y las de sitio, lo que estaba antes', () => {
    const estado = hasta('ejecutar');
    expect(hacia(estado, 'barrera/geometria/oclusion/normales', 'protege')).toEqual(['recurso/normales']);
    const { barreras: todas, estancias } = planDe(estado);
    const deSitio = todas.filter(({ motivo }) => motivo === 'sitio');
    expect(deSitio.length).toBeGreaterThan(0);
    for (const { id, recurso } of deSitio) {
      expect(hacia(estado, `barrera/${id}`, 'controla')).toEqual([`recurso/${recurso}`]);
      const protege = hacia(estado, `barrera/${id}`, 'protege');
      expect(protege.length).toBeGreaterThan(0);
      const llega = estancias.find((una) => una.recurso === recurso);
      for (const una of estancias.filter((otra) => protege.includes(`recurso/${otra.recurso}`)))
        expect(una.hasta).toBeLessThan(llega?.desde ?? 0);
    }
  });
});

describe('la tarjeta', () => {
  it('cuenta los pases hechos de este fotograma', () => {
    const estado = hasta('ejecutar', {}, 2);
    expect(pieza(estado, 'tarjeta').valor).toBe('Fotograma 1, 0,9 ms');
    expect(cifras(estado, 'tarjeta')).toEqual({ 'Pases hechos': '2 de 12', 'Lecturas estropeadas': '0' });
    expect(hacia(estado, 'tarjeta', 'transforma')).toEqual(['pase/mapa-de-sombras', 'pase/profundidad']);
  });
});

describe('lo que no existe', () => {
  it.each([
    'nada',
    'grafo/x',
    'tarjeta/x',
    'memoria/x',
    'aparte/x',
    'barreras/x',
    'pase/nada',
    'pase/revisar',
    'recurso/nada',
    'barrera/nada',
  ])('%s', (id) => {
    expect(examinar(hasta('ejecutar'), id)).toBeNull();
  });

  it('las de primer nivel son siempre las mismas', () => {
    expect(piezas()).toEqual(['grafo', 'tarjeta', 'memoria', 'aparte', 'barreras']);
  });
});
