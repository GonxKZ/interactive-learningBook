import { describe, expect, it } from 'vitest';
import { avisosDeOrtografia } from './avisos.ts';
import { type Textos } from './grafo.ts';

/** Un elemento por texto: «ms-1 · title», «ms-2 · title»… */
function textos(...frases: readonly string[]): Textos {
  return new Map(frases.map((frase, i) => [`ms-${String(i + 1)}`, new Map([['title', frase]])]));
}

describe('avisosDeOrtografia', () => {
  it('calla ante textos bien escritos, aunque mezclen homógrafos, inglés e identificadores', () => {
    const avisos = avisosDeOrtografia(
      textos(
        'Explica por qué el recolector para y cómo lo evita él mismo.',
        'Como dijo Hoare, que es lo que importa; ¿qué fue antes? Diseño del sistema.',
        'Estructuras cache-oblivious y cachés L1; el diseño importa.',
        'Dominar 08_tipado_estatico_genericos_y_metaprogramacion antes de 03-especificacion-2011-drepper-tls.',
        'Las optimizaciones de FlashAttention y la function de C; a != b y !Unpin.',
        '',
      ),
    );
    expect(avisos).toEqual([]);
  });

  it('avisa de una palabra en -cion sin tilde y dice dónde está', () => {
    const avisos = avisosDeOrtografia(textos('Compilación rápida.', 'La compilacion optimizante.'));
    expect(avisos[0]).toBe('ms-2 · title: «compilacion» va sin tilde; en español se escribe «-ción».');
  });

  it('avisa de una palabra en -sion sin tilde, salvo las inglesas en -ssion y «heap elision»', () => {
    const avisos = avisosDeOrtografia(
      textos('La version 2.', 'Expression templates y submission queue.', 'Requiere heap elision o Pin.'),
    );
    expect(avisos).toEqual(['ms-1 · title: «version» va sin tilde; en español se escribe «-sión».']);
  });

  it('mira también las palabras unidas por guiones que no son identificadores', () => {
    const avisos = avisosDeOrtografia(textos('Análisis intra-funcion.'));
    expect(avisos).toEqual(['ms-1 · title: «funcion» va sin tilde; en español se escribe «-ción».']);
  });

  it('avisa cuando la misma palabra aparece con tilde y sin ella, empezando por la forma más rara', () => {
    const avisos = avisosDeOrtografia(
      textos('El diseño del sistema.', 'Patrones de diseno.', 'Diseño orientado a datos.'),
    );
    expect(avisos).toEqual([
      'La misma palabra aparece de dos maneras: «diseno» (1 vez, la primera en ms-2 · title) ' +
        'y «diseño» (2 veces, la primera en ms-1 · title).',
    ]);
  });

  it('da las palabras con dos formas en el orden en que aparecen por primera vez', () => {
    const avisos = avisosDeOrtografia(
      textos('Diseño de módulos y código.', 'Sin diseno, modulos ni codigo.'),
    );
    const primeraForma = (aviso: string): string | undefined =>
      /«(?<forma>[^»]+)»/u.exec(aviso)?.groups?.['forma'];
    // Con las mismas apariciones, cada aviso nombra primero la forma que salió antes.
    expect(avisos.map(primeraForma)).toEqual(['diseño', 'módulos', 'código']);
  });

  it.each([
    ['aumento', 'aumentó'],
    ['aun', 'aún'],
    ['cache', 'caché'],
    ['caches', 'cachés'],
    ['como', 'cómo'],
    ['cual', 'cuál'],
    ['cuales', 'cuáles'],
    ['cuando', 'cuándo'],
    ['cuanto', 'cuánto'],
    ['de', 'dé'],
    ['donde', 'dónde'],
    ['el', 'él'],
    ['elision', 'elisión'],
    ['esta', 'está'],
    ['estas', 'estás'],
    ['este', 'esté'],
    ['fijo', 'fijó'],
    ['hacia', 'hacía'],
    ['mas', 'más'],
    ['mi', 'mí'],
    ['que', 'qué'],
    ['quien', 'quién'],
    ['se', 'sé'],
    ['si', 'sí'],
    ['te', 'té'],
    ['tu', 'tú'],
    ['via', 'vía'],
  ])('acepta «%s» y «%s» en el mismo grafo: la tilde cambia el sentido o el idioma', (sin, con) => {
    expect(avisosDeOrtografia(textos(`Una ${sin} aquí.`, `Otra ${con} allí.`))).toEqual([]);
  });

  it('no confunde una mayúscula inicial con otra forma de la palabra', () => {
    expect(avisosDeOrtografia(textos('Límites físicos.', 'Sin límites.'))).toEqual([]);
  });

  it('avisa de una interrogación sin su signo de apertura', () => {
    const avisos = avisosDeOrtografia(textos('¿Cuándo libera?', 'Cuándo libera?'));
    expect(avisos).toEqual(['ms-2 · title: hay una interrogación sin su «¿».']);
  });

  it('avisa de una exclamación sin su signo de apertura, pero no de los operadores de código', () => {
    const avisos = avisosDeOrtografia(
      textos('¡Funciona!', 'Funciona! Ya está.', 'Hasta 10!', 'x != y, !Send, !Unpin, a!=b'),
    );
    expect(avisos).toEqual([
      'ms-2 · title: hay una exclamación sin su «¡».',
      'ms-3 · title: hay una exclamación sin su «¡».',
    ]);
  });

  it('avisa de «por que», que casi siempre es «por qué» o «porque»', () => {
    const avisos = avisosDeOrtografia(textos('Explica por que falla.', 'Explica porque falla.'));
    expect(avisos).toEqual(['ms-1 · title: «por que» casi siempre es «por qué» o «porque».']);
  });
});
