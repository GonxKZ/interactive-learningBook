import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, Pieza } from './anatomia.ts';
import { defectosDeAnatomia } from './defectos.ts';
import { defectosDeLaminas, laminasQueAbre } from './lamina.ts';
import type { Lamina } from './lamina.ts';
import { LECTURAS } from './relacion.ts';
import type { Relacion } from './relacion.ts';

const pieza = (id: string, padre: string | null = null, extra: Partial<Pieza> = {}): Pieza => ({
  id,
  padre,
  nombre: id,
  categoria: 'ilustracion',
  queEs: `Es ${id}`,
  porQue: 'Hacía falta',
  sinElla: 'Se para todo',
  ...extra,
});
const relacion = (
  desde: string,
  tipo: Relacion['tipo'],
  hacia: string,
  extra: Partial<Relacion> = {},
): Relacion => ({ desde, tipo, hacia, explicacion: 'Porque sí', ...extra });

const memoria: Anatomia = {
  piezas: [
    pieza('nucleo'),
    pieza('l1d', 'nucleo'),
    pieza('linea', 'l1d'),
    pieza('tlb', 'nucleo'),
    pieza('l2'),
    pieza('dram'),
  ],
  relaciones: [
    relacion('l2', 'alimenta', 'l1d'),
    relacion('l1d', 'necesita', 'tlb'),
    relacion('l2', 'necesita', 'dram'),
    relacion('l1d', 'necesita', 'l2'),
    relacion('linea', 'copia', 'dram'),
  ],
  recorridos: [
    {
      id: 'fallo',
      titulo: 'Un fallo en L1',
      pasos: [
        { pieza: 'l1d', texto: 'No está' },
        { pieza: 'l2', texto: 'Aquí sí' },
      ],
    },
  ],
};
const ids = (piezas: readonly Pieza[]): readonly string[] => piezas.map((p) => p.id);

describe('jerarquía de piezas', () => {
  const indice = indexarAnatomia(memoria);

  it('cada pieza dice cuál la contiene', () => {
    expect(ids(indice.ancestros('linea'))).toEqual(['l1d', 'nucleo']);
    expect(indice.ancestros('nucleo')).toEqual([]);
    expect(indice.ancestros('no-existe')).toEqual([]);
    expect(indice.pieza('tlb')?.padre).toBe('nucleo');
    expect(indice.pieza('no-existe')).toBeNull();
  });

  it('partes da solo las directas, y con null las de primer nivel', () => {
    expect(ids(indice.partes('nucleo'))).toEqual(['l1d', 'tlb']);
    expect(ids(indice.partes(null))).toEqual(['nucleo', 'l2', 'dram']);
    expect(indice.partes('linea')).toEqual([]);
  });

  it('una pieza cambia de sitio sin dejar de ser ella', () => {
    const enJoven = [pieza('joven'), pieza('vieja'), pieza('objeto', 'joven')];
    const enVieja = [pieza('joven'), pieza('vieja'), pieza('objeto', 'vieja')];
    const contenido = (piezas: readonly Pieza[], donde: string) =>
      ids(indexarAnatomia({ piezas, relaciones: [], recorridos: [] }).partes(donde));
    expect([contenido(enJoven, 'joven'), contenido(enVieja, 'joven')]).toEqual([['objeto'], []]);
    expect(contenido(enVieja, 'vieja')).toEqual(['objeto']);
  });
});

describe('vínculos', () => {
  const indice = indexarAnatomia(memoria);

  it('se ven desde los dos extremos', () => {
    expect(indice.vinculos('l2')[0]).toMatchObject({ otra: 'l1d', sentido: 'sale', lamina: null });
    expect(indice.vinculos('l1d').map((v) => [v.otra, v.sentido])).toEqual([
      ['l2', 'llega'],
      ['tlb', 'sale'],
      ['l2', 'sale'],
    ]);
    expect(indice.vinculos('nucleo')).toEqual([]);
  });

  it('pueden llevar a una pieza de otra lámina, que no se confunde con una de aquí', () => {
    const detalle = indexarAnatomia({
      ...memoria,
      relaciones: [relacion('linea', 'copia', 'dram', { enLamina: 'lam-placa' })],
    });
    expect(detalle.vinculos('linea')).toMatchObject([{ otra: 'dram', lamina: 'lam-placa', sentido: 'sale' }]);
    expect(detalle.vinculos('dram')).toEqual([]);
  });
});

describe('¿y si no existiera?', () => {
  it('cae lo que la necesita, en cadena, con todas sus partes', () => {
    expect([...indexarAnatomia(memoria).sin('dram')].sort()).toEqual(['l1d', 'l2', 'linea']);
  });

  it('recibir datos no es necesitar: quitar la L1 no tumba la L2', () => {
    expect([...indexarAnatomia(memoria).sin('l1d')]).toEqual(['linea']);
  });

  it('termina aunque dos piezas se necesiten mutuamente', () => {
    const circular = {
      piezas: [pieza('a'), pieza('b')],
      relaciones: [relacion('a', 'necesita', 'b'), relacion('b', 'necesita', 'a')],
      recorridos: [],
    };
    expect([...indexarAnatomia(circular).sin('a')]).toEqual(['b']);
  });

  describe('un líder de Raft que necesita tres de cinco réplicas', () => {
    const votantes = ['n1', 'n2', 'n3', 'n4', 'n5'];
    const mayoria = { grupo: 'mayoria', minimo: 3 };
    const raft: Anatomia = {
      piezas: [
        pieza('lider'),
        pieza('armario'),
        ...votantes.map((id) => pieza(id, id > 'n2' ? 'armario' : null)),
      ],
      relaciones: votantes.map((id) => relacion('lider', 'necesita', id, { quorum: mayoria })),
      recorridos: [],
    };

    it('sobrevive a una caída o a dos, pero no a tres', () => {
      const indice = indexarAnatomia(raft);
      expect(defectosDeAnatomia({ ...raft, recorridos: memoria.recorridos })).not.toContainEqual(
        expect.stringContaining('mayoria'),
      );
      for (const nodo of votantes) expect([...indice.sin(nodo)]).toEqual([]);
      expect([...indice.sin('n1', 'n4')]).toEqual([]);
      expect([...indice.sin('n1', 'n2', 'n4')]).toEqual(['lider']);
      expect([...indice.sin('armario')].sort()).toEqual(['lider', 'n3', 'n4', 'n5']);
    });

    it('las réplicas dibujadas en otra lámina siguen en pie y cuentan', () => {
      const enOtroCentro = new Set(['n4', 'n5']);
      const repartida: Anatomia = {
        piezas: raft.piezas.filter(({ id }) => !enOtroCentro.has(id)),
        relaciones: raft.relaciones.map((una) =>
          enOtroCentro.has(una.hacia) ? { ...una, enLamina: 'lam-otro-centro' } : una,
        ),
        recorridos: memoria.recorridos,
      };
      expect(defectosDeAnatomia(repartida)).not.toContainEqual(expect.stringContaining('mayoria'));
      const indice = indexarAnatomia(repartida);
      expect([...indice.sin('n1')]).toEqual([]);
      expect([...indice.sin('n1', 'n2')]).toEqual([]);
      expect([...indice.sin('n1', 'n2', 'n3')]).toEqual(['lider']);
    });
  });

  it('quitar varias a la vez no es sumar lo que cae al quitar cada una', () => {
    const indice = indexarAnatomia(memoria);
    expect([...indice.sin()]).toEqual([]);
    expect([...indice.sin('l1d', 'dram')].sort()).toEqual(['l2', 'linea']);
  });

  it('con los justos todavía se sostiene; con uno menos, ya no', () => {
    const conMinimo = (minimo: number) =>
      indexarAnatomia({
        piezas: ['cluster', 'a', 'b', 'c'].map((id) => pieza(id)),
        relaciones: ['a', 'b', 'c'].map((id) =>
          relacion('cluster', 'necesita', id, { quorum: { grupo: 'replicas', minimo } }),
        ),
        recorridos: [],
      });
    expect([...conMinimo(2).sin('a')]).toEqual([]);
    expect([...conMinimo(3).sin('a')]).toEqual(['cluster']);
  });

  it('lo que otra lámina necesite no se cuenta aquí', () => {
    const indice = indexarAnatomia({
      ...memoria,
      relaciones: [relacion('l2', 'necesita', 'dram', { enLamina: 'lam-placa' })],
    });
    expect([...indice.sin('dram')]).toEqual([]);
  });
});

describe('defectos', () => {
  const defectos = (cambios: Partial<Anatomia>) => defectosDeAnatomia({ ...memoria, ...cambios });
  const conPieza = (nueva: Pieza) => defectos({ piezas: [...memoria.piezas, nueva] });
  const conRelacion = (...nuevas: readonly Relacion[]) =>
    defectos({ relaciones: [...memoria.relaciones, ...nuevas] });

  it('una anatomía completa no tiene ninguno', () => {
    expect(defectos({})).toEqual([]);
  });

  it('señala piezas repetidas, huérfanas, circulares y con identificadores imposibles', () => {
    expect(conPieza(pieza('dram'))).toEqual(['La pieza «dram» está declarada dos veces']);
    expect(conPieza(pieza('via', 'conjunto'))).toEqual([
      '«via» forma parte de «conjunto», que no existe',
      '«via» no se relaciona con nada',
    ]);
    const circulares = [pieza('a', 'b'), pieza('b', 'a'), pieza('c', 'a')];
    expect(defectos({ piezas: [...memoria.piezas, ...circulares] })).toEqual([
      '«a» acaba siendo parte de sí misma',
      '«b» acaba siendo parte de sí misma',
      '«c» no se relaciona con nada',
    ]);
    for (const malo of ['', 'a b', 'x#y', 'pieza:z', 'Línea', '/a', 'a/', 'a//b', 'a-']) {
      expect(conPieza(pieza(malo, 'nucleo'))).toContain(`«${malo}» no es un identificador de pieza válido`);
    }
    for (const bueno of ['via-1/bloque-0', 'linea-de-cache', 'a-bc/de-fg-hi/j2', '0x10/ab']) {
      expect(conPieza(pieza(bueno, 'l1d'))).toEqual([`«${bueno}» no se relaciona con nada`]);
    }
  });

  it('cada pieza se explica y está unida a algo', () => {
    for (const hueca of [{ nombre: ' ' }, { queEs: '' }, { porQue: '\n' }]) {
      expect(conPieza(pieza('muda', 'nucleo', hueca))).toContain('«muda» no explica qué es o por qué existe');
    }
    expect(conPieza(pieza('isla'))).toEqual(['«isla» no se relaciona con nada']);
    expect(
      defectos({ piezas: memoria.piezas.map((p) => (p.id === 'dram' ? { ...p, sinElla: ' ' } : p)) }),
    ).toEqual(['Otras piezas necesitan «dram» y no se dice qué pasa sin ella']);
  });

  it('solo hace falta decir qué pasa sin una pieza si otra de aquí la necesita', () => {
    const { sinElla: _, ...sinDecirlo } = pieza('dram');
    const con = (...relaciones: readonly Relacion[]) =>
      defectos({ piezas: memoria.piezas.map((p) => (p.id === 'dram' ? sinDecirlo : p)), relaciones });
    const demas = [relacion('tlb', 'espera', 'l2'), relacion('linea', 'espera', 'l2')];
    expect(con(...demas, relacion('dram', 'alimenta', 'l2'))).toEqual([]);
    expect(con(...demas, relacion('l2', 'copia', 'dram'))).toEqual([]);
    expect(con(...demas, relacion('l2', 'necesita', 'dram'))).toEqual([
      'Otras piezas necesitan «dram» y no se dice qué pasa sin ella',
    ]);
    expect(con(...demas, relacion('l2', 'necesita', 'dram', { enLamina: 'lam-placa' }))).toEqual([
      '«dram» no se relaciona con nada',
    ]);
  });

  it('una familia son al menos dos piezas, y enteras', () => {
    const familia = (cuantas: number) =>
      defectos({
        piezas: memoria.piezas.map((p) =>
          p.id === 'linea' ? { ...p, familia: { cuantas, seDistinguenPor: 'la etiqueta' } } : p,
        ),
      });
    expect([familia(512), familia(2)]).toEqual([[], []]);
    expect(familia(1)).toEqual(['«linea» representa a una familia de 1']);
    expect(familia(2.5)).toEqual(['«linea» representa a una familia de 2.5']);
  });

  it('señala vínculos rotos, mudos, repetidos o consigo misma', () => {
    expect(conRelacion(relacion('l2', 'alimenta', 'z'), relacion('y', 'alimenta', 'l2'))).toEqual([
      'La relación l2 —alimenta→ z menciona la pieza inexistente «z»',
      'La relación y —alimenta→ l2 menciona la pieza inexistente «y»',
    ]);
    expect(conRelacion(relacion('l2', 'controla', 'l2'))).toEqual([
      'La relación l2 —controla→ l2 une una pieza consigo misma',
    ]);
    expect(conRelacion(relacion('l2', 'controla', 'tlb', { explicacion: ' ' }))).toEqual([
      'La relación l2 —controla→ tlb no explica qué une a las dos piezas',
    ]);
    expect(conRelacion(relacion('l2', 'alimenta', 'l1d'))).toEqual([
      'La relación l2 —alimenta→ l1d está repetida',
    ]);
  });

  it('un vínculo mutuo escrito en los dos sentidos es el mismo vínculo; uno con dirección, no', () => {
    expect(conRelacion(relacion('l2', 'compite', 'tlb'), relacion('tlb', 'compite', 'l2'))).toEqual([
      'La relación tlb —compite→ l2 está repetida',
    ]);
    expect(conRelacion(relacion('l2', 'espera', 'tlb'), relacion('tlb', 'espera', 'l2'))).toEqual([]);
  });

  it('dos láminas o dos matices distintos son dos vínculos distintos', () => {
    const copiaEn = (enLamina: Lamina['id']) => relacion('l2', 'copia', 'l3', { enLamina });
    expect(conRelacion(copiaEn('lam-a'), copiaEn('lam-b'))).toEqual([]);
    expect(conRelacion(copiaEn('lam-a'), copiaEn('lam-a'))).toEqual([
      'La relación l2 —copia→ l3 está repetida',
    ]);
    const matiz = (id: string) =>
      ({
        id,
        verbo: 'precede',
        directa: 'va antes que',
        inversa: 'va después de',
        queSignifica: 'Orden',
      }) as const;
    const con = (...ids: readonly string[]) =>
      defectos({
        matices: [matiz('sb'), matiz('mo')],
        relaciones: [
          ...memoria.relaciones,
          ...ids.map((id) => relacion('tlb', 'precede', 'l2', { matiz: id })),
        ],
      });
    expect(con('sb', 'mo')).toEqual([]);
    expect(con('sb', 'sb')).toEqual(['La relación tlb —sb→ l2 está repetida']);
  });

  it('una pieza de otra lámina no tiene que existir aquí, ni es la de aquí con el mismo nombre', () => {
    expect(conRelacion(relacion('l2', 'copia', 'l3', { enLamina: 'lam-placa' }))).toEqual([]);
    expect(conRelacion(relacion('l2', 'equivale', 'l2', { enLamina: 'lam-placa' }))).toEqual([]);
    expect(
      conRelacion(
        relacion('l2', 'compite', 'tlb', { enLamina: 'lam-placa' }),
        relacion('tlb', 'compite', 'l2', { enLamina: 'lam-placa' }),
      ),
    ).toEqual([]);
  });

  it('un matiz tiene que estar declarado, y para ese verbo', () => {
    const leeDe = {
      id: 'lee-de',
      verbo: 'alimenta',
      directa: 'es leído por',
      inversa: 'lee de',
      queSignifica: 'El valor procede de esa escritura',
    } as const;
    const con = (tipo: Relacion['tipo'], matiz: string) =>
      defectos({
        matices: [leeDe],
        relaciones: [...memoria.relaciones, relacion('tlb', tipo, 'l2', { matiz })],
      });
    expect(con('alimenta', 'lee-de')).toEqual([]);
    expect(con('precede', 'lee-de')).toEqual([
      'La relación tlb —lee-de→ l2 usa un matiz que no está declarado para «precede»',
    ]);
    expect(con('alimenta', 'otro')).toHaveLength(1);
    expect(conRelacion(relacion('tlb', 'alimenta', 'l2', { matiz: 'lee-de' }))).toHaveLength(1);
  });

  it('un quórum es posible, coherente y solo de lo que se necesita', () => {
    const grupo = (...minimos: readonly number[]) =>
      conRelacion(
        ...minimos.map((minimo, i) =>
          relacion('tlb', 'necesita', ['l2', 'dram', 'nucleo'][i] ?? '', { quorum: { grupo: 'g', minimo } }),
        ),
      );
    expect([grupo(1, 1), grupo(2, 2), grupo(3, 3, 3)]).toEqual([[], [], []]);
    expect(grupo(3, 3)).toEqual(['El grupo «g» de «tlb» exige 3 de 2']);
    expect(grupo(0, 0)).toEqual(['El grupo «g» de «tlb» exige 0 de 2']);
    expect(grupo(1.5, 1.5)).toEqual(['El grupo «g» de «tlb» exige 1.5 de 2']);
    expect(grupo(1, 2)).toEqual(['El grupo «g» de «tlb» declara mínimos distintos']);
    const deOtra = { quorum: { grupo: 'g', minimo: 1 } };
    expect(
      conRelacion(
        relacion('tlb', 'necesita', 'l2', { quorum: { grupo: 'g', minimo: 2 } }),
        relacion('tlb', 'necesita', 'dram', { quorum: { grupo: 'g', minimo: 2 } }),
        relacion('linea', 'necesita', 'tlb', deOtra),
        relacion('linea', 'necesita', 'l2', { quorum: { grupo: 'otro', minimo: 1 } }),
      ),
    ).toEqual([]);
    expect(conRelacion(relacion('tlb', 'espera', 'l2', { quorum: { grupo: 'g', minimo: 1 } }))).toEqual([
      'La relación tlb —espera→ l2 no puede llevar quórum: solo «necesita» lo admite',
    ]);
  });

  it('ocho rectángulos con nombre no son una lámina', () => {
    const nombres = ['alu', 'registros', 'l1d', 'l1i', 'l2', 'tlb', 'decodificador', 'reloj'];
    const mudas = nombres.map((id) => pieza(id, null, { queEs: '', porQue: '' }));
    expect(defectosDeAnatomia({ piezas: mudas, relaciones: [], recorridos: [] })).toHaveLength(8 * 2 + 1);
    expect(defectos({ recorridos: [] })).toEqual(['No cuenta ningún recorrido']);
  });

  it('los recorridos pasan por piezas que existen, se explican y no se repiten', () => {
    const paso = (id: string, texto = 'Aquí') => ({ pieza: id, texto });
    expect(
      defectos({
        recorridos: [
          { id: 'x', titulo: 'X', pasos: [paso('l2'), paso('q')] },
          { id: 'x', titulo: 'X', pasos: [paso('l2'), paso('l1d', '')] },
          { id: 'y', titulo: '', pasos: [paso('l2'), paso('l1d')] },
        ],
      }),
    ).toEqual([
      'El recorrido «x» menciona la pieza inexistente «q»',
      'El recorrido «x» está repetido',
      'El recorrido «x» tiene pasos sin explicar',
      'El recorrido «y» tiene pasos sin explicar',
    ]);
  });
});

describe('láminas encadenadas', () => {
  const lamina = (id: Lamina['id'], extra: Partial<Lamina> = {}): Lamina => ({
    ...memoria,
    id,
    titulo: id,
    pregunta: '¿?',
    omite: ['casi todo'],
    fuentes: [{ recurso: 'r', lugar: '§1' }],
    ...extra,
  });
  const abre = (...destinos: readonly Lamina['id'][]): Pick<Lamina, 'piezas'> => ({
    piezas: destinos.map((destino, i) => pieza(`p${i}`, null, { abre: destino })),
  });

  it('a una misma lámina se llega desde varias, y se baja siempre a algo más pequeño', () => {
    const laminas = [
      lamina('lam-placa', { ...abre('lam-nucleo', 'lam-linea'), metros: 0.3 }),
      lamina('lam-nucleo', { ...abre('lam-linea', 'lam-linea'), metros: 0.005 }),
      lamina('lam-linea', { metros: 0.005 }),
      lamina('lam-sin-escala', abre('lam-linea')),
    ];
    expect(defectosDeLaminas(laminas)).toEqual([]);
    expect(laminas.map(laminasQueAbre)).toEqual([
      ['lam-nucleo', 'lam-linea'],
      ['lam-linea'],
      [],
      ['lam-linea'],
    ]);
  });

  it('señala destinos inexistentes, descensos que agrandan y círculos', () => {
    expect(
      defectosDeLaminas([
        lamina('lam-a', { ...abre('lam-b', 'lam-nada'), metros: 1 }),
        lamina('lam-b', { ...abre('lam-c'), metros: 2 }),
        lamina('lam-c', abre('lam-b')),
      ]),
    ).toEqual([
      'lam-a se abre en lam-b, que abarca más que ella',
      'lam-a se abre en lam-nada, que no existe',
      'Acercándose desde lam-b se vuelve a lam-b',
      'Acercándose desde lam-c se vuelve a lam-c',
    ]);
  });

  it('un vínculo con otra lámina acaba en una pieza que está en ella', () => {
    const hacia = (pieza: string, enLamina: Lamina['id']) => relacion('l2', 'copia', pieza, { enLamina });
    expect(
      defectosDeLaminas([
        lamina('lam-a', {
          relaciones: [
            hacia('dram', 'lam-b'),
            hacia('nada', 'lam-b'),
            hacia('dram', 'lam-z'),
            hacia('dram', 'lam-a'),
            relacion('l2', 'copia', 'nada'),
          ],
        }),
        lamina('lam-b'),
      ]),
    ).toEqual([
      'lam-a remite a «nada», que no está en lam-b',
      'lam-a remite a lam-z, que no existe',
      'lam-a dice que «dram» está en otra lámina: ella misma',
    ]);
  });
});

describe('vocabulario de relaciones', () => {
  const lecturas = Object.values(LECTURAS);

  it('cada relación se lee como una frase completa desde los dos extremos', () => {
    for (const { directa, inversa } of lecturas) {
      for (const lectura of [directa, inversa])
        expect(lectura).toMatch(/^[a-záéíóúñü]{2,}( [a-záéíóúñü]+)+$/u);
    }
  });

  it('ninguna lectura es ambigua: dos relaciones distintas nunca se leen igual', () => {
    const todas = lecturas.flatMap(({ directa, inversa, simetrica }) =>
      simetrica ? [directa] : [directa, inversa],
    );
    expect(new Set(todas).size).toBe(todas.length);
  });

  it('una relación se lee igual en los dos sentidos si es mutua, y solo entonces', () => {
    for (const { directa, inversa, simetrica } of lecturas) expect(directa === inversa).toBe(simetrica);
  });
});
