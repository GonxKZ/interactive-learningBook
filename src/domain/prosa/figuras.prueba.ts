import { describe, expect, it } from 'vitest';
import { dato, rotulo, titulo } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { antitesisDeAdorno, gerundioComoAdjetivo, muletillaDeEnfasis } from './figuras.ts';
import type { Regla } from './regla.ts';

function detecta(regla: Regla, casos: readonly (readonly [string, string])[]): void {
  for (const [texto, esperado] of casos) expect(fragmentosDe(regla, texto), texto).toEqual([esperado]);
}

function calla(regla: Regla, textos: readonly string[]): void {
  for (const texto of textos) expect(fragmentosDe(regla, texto), texto).toEqual([]);
}

describe('antítesis de adorno', () => {
  const quiasmo = 'Son simétricos: una dirección sin objeto y un objeto sin dirección.';
  const eliptica =
    'Una variable local desaparece al cerrar su bloque. El objeto que señalaba, no: sigue vivo.';

  it('deja pasar una o dos: pueden ayudar a recordar algo', () => {
    calla(antitesisDeAdorno, [quiasmo, eliptica]);
    expect(fragmentosDe(antitesisDeAdorno, quiasmo, eliptica)).toEqual([]);
  });

  it('avisa de todas cuando hay tres o más en el mismo texto', () => {
    const hallazgos = hallazgosDe(antitesisDeAdorno, quiasmo, eliptica, 'El nombre, no.');
    expect(hallazgos.map(({ fragmento, mensaje }) => [fragmento, mensaje])).toEqual([
      [
        'una dirección sin objeto y un objeto sin dirección',
        '«una dirección sin objeto y un objeto sin dirección» es una antítesis de adorno, y en este texto hay 3: una ayuda a recordar, varias suenan a eslogan.',
      ],
      [
        'El objeto que señalaba, no',
        '«El objeto que señalaba, no» es una antítesis de adorno, y en este texto hay 3: una ayuda a recordar, varias suenan a eslogan.',
      ],
      [
        'El nombre, no',
        '«El nombre, no» es una antítesis de adorno, y en este texto hay 3: una ayuda a recordar, varias suenan a eslogan.',
      ],
    ]);
  });

  it('las da en el orden en que se leen', () => {
    expect(
      fragmentosDe(
        antitesisDeAdorno,
        'El objeto, no. Queda una dirección sin objeto y un objeto sin dirección.',
        'El nombre, no.',
      ),
    ).toEqual(['El objeto, no', 'una dirección sin objeto y un objeto sin dirección', 'El nombre, no']);
  });

  it('no suma las de los campos de un archivo de datos, que no se leen seguidos', () => {
    expect(fragmentosDe(antitesisDeAdorno, dato(quiasmo), dato(eliptica), dato(eliptica))).toEqual([]);
    expect(fragmentosDe(antitesisDeAdorno, quiasmo, dato(eliptica), dato(eliptica))).toHaveLength(3);
  });

  it('en un texto largo no se oyen si no pasan de una cada dos mil palabras', () => {
    const tres = [quiasmo, eliptica, 'El nombre, no.'];
    const palabrasDe = (textos: readonly string[]): number => textos.join(' ').split(/\s+/u).length;
    const relleno = (total: number): string => Array<string>(total).fill('pala').join(' ');
    expect(fragmentosDe(antitesisDeAdorno, ...tres, relleno(5999 - palabrasDe(tres)))).toHaveLength(3);
    expect(fragmentosDe(antitesisDeAdorno, ...tres, relleno(6000 - palabrasDe(tres)))).toEqual([]);
  });

  it('decir a quién le toca no es un adorno', () => {
    expect(
      fragmentosDe(
        antitesisDeAdorno,
        'El que lee espera. El que escribe, no.',
        'Quien llama, no.',
        'Los que esperan, no.',
        'La que falta, no.',
      ),
    ).toEqual([]);
  });

  it('no confunde un quiasmo ni una antítesis con frases que solo se les parecen', () => {
    expect(
      fragmentosDe(
        antitesisDeAdorno,
        quiasmo,
        eliptica,
        'El nombre, no.',
        'Una dirección sin objeto y un objeto con dirección.',
        'Un archivo de texto y otro de datos.',
        '¿Funciona? No.',
        '¿Lo libera? Si el puntero es nulo, no.',
      ),
    ).toEqual([
      'una dirección sin objeto y un objeto sin dirección',
      'El objeto que señalaba, no',
      'El nombre, no',
    ]);
  });
});

describe('gerundio como adjetivo o como nombre', () => {
  it('detecta el gerundio que hace de adjetivo o de nombre detrás de «ser»', () => {
    detecta(gerundioComoAdjetivo, [
      ['La línea quebrada es el programa ejecutándose.', 'es el programa ejecutándose'],
      ['La fuga es nadie diciéndolo.', 'es nadie diciéndolo'],
      ['Lo que ves son los hilos esperando.', 'son los hilos esperando'],
    ]);
  });

  it('deja los gerundios de siempre y los nombres que acaban igual', () => {
    calla(gerundioComoAdjetivo, [
      'El programa sigue ejecutándose.',
      'Está esperando a que acabe.',
      'Explica qué es un tipo comparándolo con un conjunto.',
      'El resultado es el segundo operando.',
      'Lo que falla es el nuevo comando.',
      'Es el primer sumando.',
      'El proceso, ejecutándose en segundo plano, no molesta.',
    ]);
  });

  it('conoce los nombres que acaban como un gerundio', () => {
    const nombres =
      'bando blando comando contrabando cuando doctorando educando examinando graduando mando multiplicando operando remiendo sumando';
    calla(
      gerundioComoAdjetivo,
      nombres
        .split(' ')
        .flatMap((nombre) => [`Es el nuevo ${nombre}.`, `Es el nuevo ${nombre.toUpperCase()}.`]),
    );
  });

  it('dice qué ha visto, y no mira los títulos', () => {
    expect(
      hallazgosDe(gerundioComoAdjetivo, 'La fuga es nadie diciéndolo.').map(({ mensaje }) => mensaje),
    ).toEqual(['«es nadie diciéndolo» usa el gerundio como adjetivo o como nombre.']);
    expect(fragmentosDe(gerundioComoAdjetivo, titulo(2, 'La fuga es nadie diciéndolo'))).toEqual([]);
  });

  it('en una frase avisa de todos', () => {
    expect(
      fragmentosDe(gerundioComoAdjetivo, 'Uno es el núcleo esperando y otro es el disco girando.'),
    ).toEqual(['es el núcleo esperando', 'es el disco girando']);
  });
});

describe('muletillas de énfasis', () => {
  it('deja pasar una o dos', () => {
    calla(muletillaDeEnfasis, ['Ese nombre vale en ese trozo y a ningún otro. Y no hay ni un solo error.']);
  });

  it('avisa de todas cuando hay tres o más en el mismo texto', () => {
    const hallazgos = hallazgosDe(
      muletillaDeEnfasis,
      'Vale en ese trozo y a ningún otro.',
      'Funciona para cualquier nombre de cualquier archivo, sin un solo cambio.',
      dato('Lo usa esa función y a nadie más.'),
    );
    expect(hallazgos.map(({ fragmento }) => fragmento)).toEqual([
      'y a ningún otro',
      'cualquier nombre de cualquier',
      'sin un solo',
      'y a nadie más',
    ]);
    expect(hallazgos[0]?.mensaje).toBe(
      '«y a ningún otro»: hay 4 muletillas de énfasis en este texto. Una vale; varias se oyen.',
    );
  });

  it('no suma las de los campos de un archivo de datos, que no se leen seguidos', () => {
    const campo = dato('Vale en ese trozo y a ningún otro.');
    expect(fragmentosDe(muletillaDeEnfasis, campo, campo, campo)).toEqual([]);
  });

  it('conoce todas las hechuras, y con tres ya avisa', () => {
    for (const muletilla of [
      'y a ningún otro',
      'y a ninguna otra',
      'y a nadie más',
      'ni un solo',
      'ni una sola',
      'sin un solo',
      'sin una sola',
      'cualquier hilo de cualquier',
      'cualquier hilo nuevo de cualquier',
    ]) {
      const texto = `Uno ${muletilla} dos.`;
      expect(fragmentosDe(muletillaDeEnfasis, texto, texto, texto), muletilla).toEqual([
        muletilla,
        muletilla,
        muletilla,
      ]);
    }
  });

  it('no suma las de los títulos ni las de los rótulos', () => {
    const texto = 'Vale en ese trozo y a ningún otro.';
    expect(fragmentosDe(muletillaDeEnfasis, texto, texto, titulo(2, texto), rotulo(texto))).toEqual([]);
  });

  it('«y nada más» casi siempre es lo que se quiere decir', () => {
    const texto = 'El código en C hace eso y nada más.';
    expect(fragmentosDe(muletillaDeEnfasis, texto, texto, texto)).toEqual([]);
  });

  it('en un texto largo no se oyen si no pasan de una cada dos mil palabras', () => {
    const tres = 'Uno sin un solo dos. '.repeat(3);
    const relleno = (total: number): string => Array<string>(total).fill('pala').join(' ');
    expect(fragmentosDe(muletillaDeEnfasis, tres, relleno(5984))).toHaveLength(3);
    expect(fragmentosDe(muletillaDeEnfasis, tres, relleno(5985))).toEqual([]);
  });

  it('no confunde los usos que no enfatizan', () => {
    expect(
      fragmentosDe(
        muletillaDeEnfasis,
        'No hay nada más que hacer.',
        'Cualquier nombre sirve.',
        'Ni uno ni otro.',
        'Un solo nombre basta.',
      ),
    ).toEqual([]);
  });
});
