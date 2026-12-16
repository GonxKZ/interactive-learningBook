import { describe, expect, it } from 'vitest';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { abrirAlcance } from './alcance.ts';
import type { Alcance } from './alcance.ts';
import {
  citarObra,
  clasificar,
  construirTermino,
  enlazarCapitulo,
  mencionarHito,
  reclamarTema,
  usarTermino,
} from './comprobaciones.ts';

const enCapitulo = (capitulo?: string): Alcance =>
  abrirAlcance({}, '/libro/prueba/', { libro: libroDePrueba, capitulo });

/** Lo que dice el informe, sin la cabecera. */
const problemas = (alcance: Alcance): readonly string[] =>
  (alcance.informe() ?? '')
    .split('\n')
    .slice(2)
    .filter((linea) => linea !== '');

describe('<T>', () => {
  it('un término que existe y ya se construyó no tiene nada que decir', () => {
    const alcance = enCapitulo('ambito-y-vida');
    usarTermino(alcance, 'objeto', undefined);
    expect(alcance.informe()).toBeNull();
  });

  it('un término que no existe se señala con el más parecido', () => {
    const alcance = enCapitulo('ambito-y-vida');
    usarTermino(alcance, 'vida-utl', undefined);
    expect(problemas(alcance)).toEqual([
      '<T id="vida-utl">: no hay ningún término «vida-utl». Se esperaba el identificador de un término. El más parecido es «vida-util».',
    ]);
  });

  it('un término que se construye más adelante pide un adelanto la primera vez', () => {
    const alcance = enCapitulo('coma-flotante');
    usarTermino(alcance, 'ambito', undefined);
    expect(problemas(alcance)).toEqual([
      '<T id="ambito">: se construye más adelante, en el capítulo 2·3, «Cuatro preguntas sobre un nombre», y aquí no se adelanta. Se esperaba un `adelanto` con lo imprescindible la primera vez que aparece en el capítulo.',
    ]);
  });

  it('el adelanto vale hasta el final de la página', () => {
    const alcance = enCapitulo('coma-flotante');
    usarTermino(alcance, 'ambito', 'la parte del texto en la que un nombre se puede usar');
    usarTermino(alcance, 'ambito', undefined);
    expect(alcance.informe()).toBeNull();
    expect(alcance.adelantos.get('ambito')).toBe('la parte del texto en la que un nombre se puede usar');
  });

  it('un adelanto vacío no sirve', () => {
    const alcance = enCapitulo('coma-flotante');
    usarTermino(alcance, 'ambito', '  ');
    expect(problemas(alcance)[0]).toMatch(/^<T adelanto=" {2}">: el adelanto está vacío/u);
  });

  it('fuera de un capítulo no se exige adelanto', () => {
    const alcance = enCapitulo();
    usarTermino(alcance, 'ambito', undefined);
    expect(alcance.informe()).toBeNull();
  });
});

describe('<Define>', () => {
  it('construye el término en su capítulo, una sola vez', () => {
    const alcance = enCapitulo('ambito-y-vida');
    construirTermino(alcance, 'ambito');
    expect(alcance.informe()).toBeNull();
    construirTermino(alcance, 'ambito');
    expect(problemas(alcance)).toEqual([
      '<Define id="ambito">: se define dos veces en la misma página. Se esperaba una sola definición; el resto de las veces, <T>.',
    ]);
  });

  it('fuera de su capítulo es un error que dice cuál es el suyo', () => {
    const alcance = enCapitulo('coma-flotante');
    construirTermino(alcance, 'objeto');
    expect(problemas(alcance)).toEqual([
      '<Define id="objeto">: lo construye el capítulo 2·2, «Qué hay en la memoria», no este. Se esperaba <T id="objeto"> para usarlo aquí, o pasar el término a este capítulo en el plan.',
    ]);
  });
});

describe('<F>', () => {
  it('cita una obra por un lugar exacto y la página lleva su ficha', () => {
    const alcance = enCapitulo();
    expect(citarObra(alcance, '07-spec-2024-wg14-c23-n3220', '§6.2.4')?.titulo).toMatch(
      /^ISO\/IEC 9899:2024/u,
    );
    expect(alcance.pendientes()).toEqual(['recurso:07-spec-2024-wg14-c23-n3220']);
    expect(alcance.informe()).toBeNull();
  });

  it('sin lugar, o con una obra que no existe, se señala', () => {
    const alcance = enCapitulo();
    expect(citarObra(alcance, '07-spec-2024-wg14-c23-n322', ' ')).toBeNull();
    expect(problemas(alcance)).toEqual([
      '<F id="07-spec-2024-wg14-c23-n322">: no hay ninguna obra «07-spec-2024-wg14-c23-n322» en la biblioteca. Se esperaba el identificador de una obra del catálogo. El más parecido es «07-spec-2024-wg14-c23-n3220».',
      '<F en=" ">: no dice en qué lugar de la obra. Se esperaba el lugar exacto: «§6.2.4», «pág. 37», «cap. 3».',
    ]);
  });
});

describe('<Hito>', () => {
  it('un hito que existe lleva su ficha; uno que no, se señala', () => {
    const alcance = enCapitulo();
    expect(mencionarHito(alcance, 'ms-1960-mccarthy-lisp-gc')?.anio).toBe(1960);
    expect(alcance.pendientes()).toEqual(['hito:ms-1960-mccarthy-lisp-gc']);
    expect(mencionarHito(alcance, 'ms-1960-mccarthy-lisp')).toBeNull();
    expect(problemas(alcance)[0]).toMatch(/El más parecido es «ms-1960-mccarthy-lisp-gc»\.$/u);
  });
});

describe('<C>', () => {
  it('un capítulo escrito enlaza con su apartado y da su número', () => {
    const alcance = enCapitulo();
    expect(enlazarCapitulo(alcance, 'ambito-y-vida', 'vida-util')).toEqual({
      destino: 'seccion:ambito-y-vida#vida-util',
      titulo: 'Cuatro preguntas sobre un nombre',
      etiqueta: '2·3',
      escrito: true,
    });
    expect(alcance.informe()).toBeNull();
  });

  it('un capítulo sin escribir no se enlaza', () => {
    expect(enlazarCapitulo(enCapitulo(), 'lisp', undefined)).toMatchObject({
      escrito: false,
      etiqueta: '3·1',
    });
  });

  it('un apartado que no existe, o escrito con almohadilla, se señala', () => {
    const alcance = enCapitulo();
    enlazarCapitulo(alcance, 'ambito-y-vida', 'vida');
    enlazarCapitulo(alcance, 'ambito-y-vida', '#ambito');
    enlazarCapitulo(alcance, 'ambito-y-vid', undefined);
    expect(problemas(alcance)).toEqual([
      '<C a="vida">: el capítulo «ambito-y-vida» no tiene ningún apartado «vida». Se esperaba uno de sus apartados.',
      '<C a="#ambito">: el apartado se escribe sin almohadilla. Se esperaba a="ambito".',
      '<C id="ambito-y-vid">: no hay ningún capítulo «ambito-y-vid» en el plan. Se esperaba el nombre de un capítulo del plan. El más parecido es «ambito-y-vida».',
    ]);
  });
});

describe('<Epi>', () => {
  it('acepta las cinco clases y la página lleva su explicación', () => {
    const alcance = enCapitulo();
    expect(clasificar(alcance, 'abi')).toBe('abi');
    expect([...alcance.categorias]).toEqual(['abi']);
    expect(clasificar(alcance, 'nroma')).toBeNull();
    expect(problemas(alcance)).toEqual([
      '<Epi c="nroma">: no hay ninguna clase de afirmación «nroma». Se esperaba una de estas: norma, implementacion, abi, observacion o ilustracion. El más parecido es «norma».',
    ]);
  });
});

describe('<Desarrolla>', () => {
  it('reclama un tema del plan de su capítulo', () => {
    const alcance = enCapitulo('ambito-y-vida');
    reclamarTema(alcance, 'vida-util');
    expect(alcance.informe()).toBeNull();
    reclamarTema(alcance, 'vida-utl');
    expect(problemas(alcance)).toEqual([
      '<Desarrolla tema="vida-utl">: el plan de «ambito-y-vida» no tiene ningún tema «vida-utl». Se esperaba uno de los temas de su plan. El más parecido es «vida-util».',
    ]);
  });

  it('fuera de un capítulo no tiene sentido', () => {
    const alcance = enCapitulo();
    reclamarTema(alcance, 'x');
    expect(problemas(alcance)[0]).toMatch(/solo tiene sentido en el texto de un capítulo/u);
  });
});
