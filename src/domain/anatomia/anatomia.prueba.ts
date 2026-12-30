import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, Caso, Entrada, Pieza } from './anatomia.ts';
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

const memoria = {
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
} satisfies Anatomia;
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

  it('cada caso dice cuándo se da y qué pasa, y no se cuenta dos veces', () => {
    const lleno = { cuando: 'Está llena', pasa: 'Se expulsa una línea.' };
    const vacia = { cuando: 'Está vacía', pasa: 'Todo falla.' };
    const conCasos = (...casos: readonly Caso[]) => conPieza(pieza('via', 'l1d', { casos }));
    const malo = '«via» tiene un caso repetido o a medio escribir';
    expect(conCasos(lleno, vacia)).not.toContain(malo);
    expect(conCasos(lleno, { ...vacia, pasa: ' ' })).toContain(malo);
    expect(conCasos({ ...lleno, cuando: '' }, vacia)).toContain(malo);
    expect(conCasos(lleno, { ...vacia, cuando: ' Está llena' })).toContain(malo);
  });

  it('un caso que se puede ver ocurrir nombra un recorrido que existe', () => {
    const [recorrido = ''] = memoria.recorridos.map(({ id }) => id);
    const conCaso = (suyo: string) =>
      conPieza(
        pieza('via', 'l1d', { casos: [{ cuando: 'Está llena', pasa: 'Se expulsa.', recorrido: suyo }] }),
      );
    expect(conCaso(recorrido).join()).not.toContain('pide el recorrido');
    expect(conCaso('nada')).toContain(
      'En «via», el caso «Está llena» pide el recorrido «nada», que no existe',
    );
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

  it('lo que hay que ver a la vez que la pieza de un paso también tiene que existir', () => {
    const pasos = [
      { pieza: 'l2', texto: 'Aquí', aLaVista: ['l1d', 'q'] },
      { pieza: 'l1d', texto: 'Aquí' },
    ] as const;
    expect(defectos({ recorridos: [{ id: 'x', titulo: 'X', pasos }] })).toEqual([
      'El recorrido «x» menciona la pieza inexistente «q»',
    ]);
  });

  it('un número que puede cambiar quien lee tiene nombre, dos límites y empieza entre ellos', () => {
    const conEntradas = (...entradas: readonly Partial<Entrada>[]) => {
      const [una, ...mas] = entradas.map((suya) => ({
        id: 'a',
        nombre: 'El primero',
        desde: -5,
        hasta: 5,
        alEmpezar: 2,
        ...suya,
      }));
      const pasos = [
        { pieza: 'l2', texto: 'Aquí' },
        { pieza: 'l1d', texto: 'Aquí' },
      ] as const;
      return defectos({
        recorridos: [{ id: 'x', titulo: 'X', pasos, ...(una && { entradas: [una, ...mas] }) }],
      });
    };
    const numero = 'El número «a» del recorrido «x»';
    expect(conEntradas({}, { id: 'b', alEmpezar: 5 })).toEqual([]);
    expect(conEntradas({}, {})).toEqual([`${numero} está repetido`]);
    expect(conEntradas({ nombre: ' ' })).toEqual([`${numero} no tiene nombre`]);
    expect(conEntradas({ hasta: 5.5 })).toEqual([`${numero} no es un entero`]);
    expect(conEntradas({ desde: 2, hasta: 2 })).toEqual([
      `${numero} no se puede cambiar: sus dos límites son el mismo`,
    ]);
    expect(conEntradas({ alEmpezar: 6 })).toEqual([`${numero} empieza fuera de sus límites`]);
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

describe('las medidas que se dibujan a escala', () => {
  const con = (...piezas: readonly Pieza[]): readonly string[] =>
    defectosDeAnatomia({ ...memoria, piezas: [...memoria.piezas, ...piezas] }).filter(
      (defecto) => !defecto.includes('no se relaciona con nada'),
    );
  const bits = (desde: number, hasta: number): Partial<Pieza> => ({
    ocupa: { regla: 'bits de la dirección', desde, hasta },
  });

  it('una pieza dice cuánto le cabe', () => {
    expect(con(pieza('rob', null, { cabida: [{ cuantos: 320, de: 'entradas' }] }))).toEqual([]);
    expect(con(pieza('rob', null, { cabida: [{ cuantos: 1, de: 'entrada' }] }))).toEqual([]);
  });

  it.each([
    [0, 'entradas'],
    [2.5, 'entradas'],
    [8, ' '],
  ])('no caben %s «%s»', (cuantos, de) => {
    expect(
      con(
        pieza('rob', null, {
          cabida: [
            { cuantos: 64, de: 'conjuntos' },
            { cuantos, de },
          ],
        }),
      ),
    ).toEqual([`En «rob» caben ${String(cuantos)} «${de}»`]);
  });

  it('los trozos de una regla no se montan ni se salen de quien los contiene', () => {
    const direccion = pieza('direccion', null, bits(0, 63));
    const indice = pieza('indice', 'direccion', bits(6, 11));
    expect(con(direccion, indice, pieza('byte', 'direccion', bits(0, 5)))).toEqual([]);
    expect(con(direccion, indice, pieza('byte', 'direccion', bits(0, 6)))).toEqual([
      '«indice» y «byte» ocupan el mismo trozo de «bits de la dirección»',
    ]);
    expect(con(direccion, indice, pieza('byte', 'direccion', bits(11, 12)))).toEqual([
      '«indice» y «byte» ocupan el mismo trozo de «bits de la dirección»',
    ]);
    expect(con(direccion, pieza('alta', 'direccion', bits(60, 64)))).toEqual([
      '«alta» ocupa más de lo que ocupa «direccion», que la contiene',
    ]);
    expect(con(pieza('campo', null, bits(6, 11)), pieza('baja', 'campo', bits(5, 7)))).toEqual([
      '«baja» ocupa más de lo que ocupa «campo», que la contiene',
    ]);
  });

  it('lo que se mide con otra regla, o está en otro sitio, no se compara', () => {
    const direccion = pieza('direccion', null, bits(0, 11));
    const otra = pieza('entrada', null, { ocupa: { regla: 'bits de la entrada', desde: 0, hasta: 63 } });
    const presente = pieza('presente', 'entrada', bits(0, 99));
    expect(con(direccion, otra, presente)).toEqual([]);
  });

  it('las direcciones se comparan enteras, sin redondear', () => {
    const region = (id: string, desde: `0x${string}`, hasta: `0x${string}`): Pieza =>
      pieza(id, null, { ocupa: { regla: 'direcciones', desde, hasta } });
    // Como `number`, las dos direcciones del medio serían la misma.
    const pila = region('pila', '0xffff800000000000', '0xffff800000000fff');
    expect(con(pila, region('vdso', '0xffff800000001000', '0xffff800000001fff'))).toEqual([]);
    expect(con(pila, region('vdso', '0xffff800000000fff', '0xffff800000001fff'))).toHaveLength(1);
  });

  it.each<[number | `0x${string}`, number | `0x${string}`, string]>([
    [5, 4, 'bits'],
    [-1, 4, 'bits'],
    [0.5, 4, 'bits'],
    ['0x', 4, 'bits'],
    [0, '0xzz', 'bits'],
    [0, 4, ''],
  ])('de %s a %s de «%s» no es un trozo', (desde, hasta, regla) => {
    expect(con(pieza('x', null, { ocupa: { regla, desde, hasta } }))).toEqual([
      `«x» ocupa de ${String(desde)} a ${String(hasta)} de «${regla}»`,
    ]);
  });
});
