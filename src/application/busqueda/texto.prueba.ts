import { describe, expect, it } from 'vitest';
import { esPalabraVacia, palabrasDe, plegar, raizDe } from './texto.ts';

const formas = (texto: string): readonly string[] => palabrasDe(texto).map((palabra) => palabra.forma);

describe('plegar', () => {
  it.each([
    ['Línea de CACHÉ', 'linea de cache'],
    ['Año', 'ano'],
    ['Über', 'uber'],
    ['Façade', 'facade'],
    ['ﬁchero', 'fichero'],
    ['Weiß', 'weiss'],
    ['WEIẞ', 'weiss'],
    ['ısı', 'isi'],
    ['İstanbul', 'istanbul'],
    ['ΟΔΟΣ', 'οδοσ'],
    ['οδός', 'οδοσ'],
  ])('«%s» se compara como «%s»', (texto, plegado) => {
    expect(plegar(texto)).toBe(plegado);
  });
});

describe('palabras de un texto', () => {
  it.each([
    ['La línea de caché', ['la', 'linea', 'de', 'cache']],
    ['x86-64', ['x86', '64']],
    ['io_uring', ['io', 'uring']],
    ['std::move', ['std', 'move']],
    ['2·15', ['2', '15']],
    ['fork()', ['fork']],
    ['¿Por qué no tarda?', ['por', 'que', 'no', 'tarda']],
    ['', []],
    ['  ·—  ', []],
  ])('«%s»', (texto, esperadas) => {
    expect(formas(texto)).toEqual(esperadas);
  });

  it('«C++» se lee «cpp» y «C#» se lee «csharp», con o sin versión detrás', () => {
    expect(formas('C++, C++20 y C#')).toEqual(['cpp', 'cpp20', 'y', 'csharp']);
    expect(formas('g++')).toEqual(['gpp']);
    expect(formas('C#12')).toEqual(['c', '12']);
  });

  it('el genitivo sajón no deja una «s» suelta y el apóstrofo no parte la palabra', () => {
    expect(formas("Belady's anomaly")).toEqual(['belady', 'anomaly']);
    expect(formas("BELADY'S ANOMALY")).toEqual(['belady', 'anomaly']);
    expect(formas('BELADY’S')).toEqual(['belady']);
    expect(formas('O’Hearn')).toEqual(['ohearn']);
    expect(formas("d'souza")).toEqual(['dsouza']);
  });

  it('una palabra escrita junta con mayúsculas por dentro guarda también sus trozos', () => {
    expect(palabrasDe('SwissTable')).toEqual([
      { forma: 'swisstable', partes: ['swiss', 'table'], inicio: 0, fin: 10 },
    ]);
    expect(palabrasDe('XMLHttpRequest')[0]?.partes).toEqual(['xml', 'http', 'request']);
    expect(palabrasDe('AArch64')[0]?.partes).toEqual(['a', 'arch64']);
    // Cada trozo se lee como una palabra suelta: a «ColourSpace» se llega también con «color space».
    expect(palabrasDe('ColourSpace')[0]).toMatchObject({ forma: 'colourspace', partes: ['color', 'space'] });
  });

  it.each([
    ['behaviour', 'behavior'],
    ['colours', 'colors'],
    ['optimisations', 'optimizations'],
    ['initialise', 'initialize'],
    ['virtualisation', 'virtualization'],
    ['analysed', 'analyzed'],
    ['modelling', 'modeling'],
    ['marshalling', 'marshaling'],
    ['cancelled', 'canceled'],
    ['defence', 'defense'],
    ['licences', 'licenses'],
    ['colouring', 'coloring'],
    ['behavioural', 'behavioral'],
    ['neighbourhood', 'neighborhood'],
    ['unlabelled', 'unlabeled'],
    ['defenceless', 'defenseless'],
  ])('«%s», en inglés británico, se lee como el americano «%s»', (britanico, americano) => {
    expect(formas(britanico)).toEqual([americano]);
  });

  it.each([
    'four',
    'hour',
    'our',
    'flour',
    'rise',
    'noise',
    'precisa',
    'precisely',
    'lyse',
    'encourages',
    'análisis',
    'calling',
    'filling',
    'controllers',
  ])('«%s» no cambia, aunque acabe parecido', (palabra) => {
    expect(formas(palabra)).toEqual([plegar(palabra)]);
  });

  it('las siglas en plural no se parten', () => {
    for (const sigla of ['TLBs', 'GPUs', 'CPUs', 'IDEs', 'LLVM']) {
      expect(palabrasDe(sigla)[0]?.partes).toEqual([]);
    }
  });

  it('cada palabra dice dónde empieza y dónde acaba en el texto original', () => {
    const texto = 'El ámbito de C++';
    expect(palabrasDe(texto).map(({ inicio, fin }) => texto.slice(inicio, fin))).toEqual([
      'El',
      'ámbito',
      'de',
      'C++',
    ]);
  });
});

describe('raíz de una palabra', () => {
  it.each([
    ['linea', 'lineas'],
    ['cache', 'caches'],
    ['clase', 'clases'],
    ['arbol', 'arboles'],
    ['procesador', 'procesadores'],
    ['process', 'processes'],
    ['virtual', 'virtuales'],
    ['bus', 'buses'],
    ['tlb', 'tlbs'],
    ['gpu', 'gpus'],
    ['tree', 'trees'],
    ['particion', 'particiones'],
    ['futex', 'futexes'],
  ])('«%s» y «%s» comparten raíz', (singular, plural) => {
    expect(raizDe(plural)).toBe(raizDe(singular));
  });

  it.each([
    ['falso', 'false'],
    ['falsa', 'false'],
    ['dato', 'data'],
    ['tabla', 'table'],
    ['modo', 'mode'],
    ['rojo', 'roja'],
  ])('«%s» y «%s» comparten raíz aunque cambien de idioma o de género', (una, otra) => {
    expect(raizDe(una)).toBe(raizDe(otra));
  });

  it.each([
    ['bus', 'bus'],
    ['address', 'address'],
    ['class', 'class'],
    ['es', 'es'],
    ['de', 'de'],
    ['cpu', 'cpu'],
    ['mes', 'mes'],
  ])('«%s» se queda en «%s»: es corta o ya es singular', (palabra, raiz) => {
    expect(raizDe(palabra)).toBe(raiz);
  });

  it('nunca deja menos de tres letras', () => {
    expect(raizDe('tres')).toBe('tre');
    expect(raizDe('ases')).toBe('ase');
    expect(raizDe('bases')).toBe('bas');
    expect(raizDe('casa')).toBe('cas');
  });
});

describe('palabras vacías', () => {
  it.each([
    'a',
    'al',
    'con',
    'de',
    'del',
    'e',
    'el',
    'en',
    'es',
    'la',
    'las',
    'lo',
    'los',
    'o',
    'para',
    'por',
    'que',
    'se',
    'su',
    'sus',
    'u',
    'un',
    'una',
    'unas',
    'unos',
    'y',
    'an',
    'and',
    'are',
    'as',
    'at',
    'be',
    'by',
    'for',
    'from',
    'in',
    'into',
    'is',
    'it',
    'of',
    'on',
    'or',
    'the',
    'to',
    'with',
  ])('«%s» no sirve para distinguir', (palabra) => {
    expect(esPalabraVacia(palabra)).toBe(true);
  });

  it.each(['c', 'cpp', 'no', 'go', 'rust', 'mmu', 'sin', 'r'])('«%s» sí', (palabra) => {
    expect(esPalabraVacia(palabra)).toBe(false);
  });
});
