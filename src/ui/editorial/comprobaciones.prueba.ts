import { describe, expect, it } from 'vitest';
import { evidenciaDePrueba } from '../../../pruebas/editorial/evidencia.ts';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { abrirAlcance } from './alcance.ts';
import type { Alcance } from './alcance.ts';
import type { FilaExplicada, TablaExplicada } from '#dominio/explicaciones/tabla.ts';
import {
  citarObra,
  clasificar,
  comprobarComparativa,
  comprobarExplicacion,
  comprobarPrediccion,
  construirTermino,
  enlazarCapitulo,
  mencionarHito,
  reclamarTema,
  salidaDelPaso,
  usarTermino,
} from './comprobaciones.ts';

/** El plan se lo asigna a `llamadas-y-pila`, y nadie ha escrito aún qué es. */
const SIN_FICHA = 'marco-de-llamada';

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

  it('un término que el plan asigna a otro capítulo y aún no tiene ficha está pendiente, y no es un error', () => {
    const alcance = enCapitulo('ambito-y-vida');
    usarTermino(alcance, SIN_FICHA, undefined);
    expect(alcance.informe()).toBeNull();
  });

  it('un término pendiente que se construye más adelante pide su adelanto igual que los demás', () => {
    const alcance = enCapitulo('coma-flotante');
    usarTermino(alcance, SIN_FICHA, undefined);
    expect(problemas(alcance)[0]).toMatch(/se construye más adelante/u);
    usarTermino(alcance, SIN_FICHA, 'lo imprescindible');
    usarTermino(alcance, SIN_FICHA, undefined);
    expect(alcance.informe()).toBeNull();
  });

  it('un término del propio capítulo sin ficha es un error: la tiene que escribir quien escribe el capítulo', () => {
    const alcance = enCapitulo('llamadas-y-pila');
    usarTermino(alcance, SIN_FICHA, undefined);
    expect(problemas(alcance)[0]).toMatch(/no hay ningún término/u);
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
    expect(citarObra(alcance, '04-especificacion-2024-wg14-c23-n3220', '§6.2.4')?.titulo).toMatch(
      /^ISO\/IEC 9899:2024/u,
    );
    expect(alcance.pendientes()).toEqual(['recurso:04-especificacion-2024-wg14-c23-n3220']);
    expect(alcance.informe()).toBeNull();
  });

  it('sin lugar, o con una obra que no existe, se señala', () => {
    const alcance = enCapitulo();
    expect(citarObra(alcance, '04-especificacion-2024-wg14-c23-n322', ' ')).toBeNull();
    expect(problemas(alcance)).toEqual([
      '<F id="04-especificacion-2024-wg14-c23-n322">: no hay ninguna obra «04-especificacion-2024-wg14-c23-n322» en la biblioteca. Se esperaba el identificador de una obra del catálogo. El más parecido es «04-especificacion-2024-wg14-c23-n3220».',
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

describe('<Predice>', () => {
  const opcion = (contenido: string, extra: { correcta?: boolean; salida?: string } = {}) =>
    ({ clase: 'opcion', contenido, ...extra }) as const;
  const respuesta = { clase: 'respuesta', contenido: '<p>Porque sí.</p>' } as const;

  it('una predicción completa no tiene nada que decir', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const piezas = [opcion('Una', { correcta: true }), opcion('Otra'), respuesta];
    comprobarPrediccion(alcance, { id: 'p', piezas, sobra: '', aciertos: [true, false], salida: null });
    expect(alcance.informe()).toBeNull();
  });

  it('dice a la vez todo lo que le falta', () => {
    const alcance = enCapitulo('ambito-y-vida');
    comprobarPrediccion(alcance, {
      id: 'p',
      piezas: [opcion('Una')],
      sobra: 'suelto',
      aciertos: [false],
      salida: null,
    });
    expect(problemas(alcance)).toEqual([
      '<Predice id="p">: tiene 1 opción. Se esperaban al menos dos <Opcion>.',
      '<Predice id="p">: no tiene <Respuesta>. Se esperaba una <Respuesta> después de las opciones.',
      '<Predice id="p">: hay texto fuera de las opciones y de la respuesta: «suelto». Se esperaba todo dentro de una <Opcion> o de la <Respuesta>.',
      '<Predice id="p">: ninguna opción lleva correcta. Se esperaba correcta en la opción que acierta.',
    ]);
  });

  it('una opción no puede llevar un enlace, porque ya es un botón', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const conEnlace = opcion('El <a class="ed-t" href="/glosario/objeto/">objeto</a>', { correcta: true });
    comprobarPrediccion(alcance, {
      id: 'p',
      piezas: [conEnlace, opcion('Otra'), respuesta],
      sobra: '',
      aciertos: [true, false],
      salida: null,
    });
    expect(problemas(alcance)).toEqual([
      '<Predice id="p">: la opción «El objeto» lleva un enlace o un botón. Se esperaba solo texto: cada opción ya es un botón.',
    ]);
  });

  it('dos predicciones con el mismo id en una página no se pueden recordar por separado', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const piezas = [opcion('Una', { correcta: true }), opcion('Otra'), respuesta];
    comprobarPrediccion(alcance, { id: 'p', piezas, sobra: '', aciertos: [true, false], salida: null });
    comprobarPrediccion(alcance, { id: 'p', piezas, sobra: '', aciertos: [true, false], salida: null });
    expect(problemas(alcance)).toEqual([
      '<Predice id="p">: ya hay otra predicción con ese id en la página. Se esperaba un id distinto para cada una: con él se recuerda lo que contestó el lector.',
    ]);
  });

  it('si ninguna salida aparece en lo que escribió el programa, dice qué esperaba y qué escribió', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const piezas = [opcion('a', { salida: 'x' }), opcion('b', { salida: 'y' }), respuesta];
    comprobarPrediccion(alcance, {
      id: 'p',
      ejemplo: 'prueba/eco',
      paso: 'ejecutar',
      piezas,
      sobra: '',
      aciertos: [false, false],
      salida: 'saldo 70\nintentos 98\n',
    });
    expect(problemas(alcance)).toEqual([
      '<Predice id="p">: ninguna opción acierta. Esperan «x», «y», y el paso «ejecutar» de «prueba/eco» escribió «saldo 70 ⏎ intentos 98». Se esperaba en una opción una salida copiada de lo que escribe el programa.',
    ]);
  });

  it('si la salida de una opción falsa está dentro de la buena, aciertan dos y se señala', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const piezas = [
      opcion('a', { salida: 'datos: antiguo' }),
      opcion('b', { salida: 'datos: antiguo,clave' }),
      opcion('c', { salida: 'datos: ceros' }),
      respuesta,
    ];
    comprobarPrediccion(alcance, {
      id: 'p',
      ejemplo: 'prueba/eco',
      paso: 'ejecutar',
      piezas,
      sobra: '',
      aciertos: [true, true, false],
      salida: 'datos: antiguo,clave\n',
    });
    expect(problemas(alcance)).toEqual([
      '<Predice id="p">: aciertan 2 opciones, porque en lo que escribió el programa aparecen «datos: antiguo» y «datos: antiguo,clave». Se esperaba una sola. Quítale salida a la que es falsa: sin ella, no acierta.',
    ]);
  });

  it('si el programa no escribió nada, lo dice', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const piezas = [opcion('a', { salida: 'x' }), opcion('b', { salida: 'y' }), respuesta];
    comprobarPrediccion(alcance, {
      id: 'p',
      ejemplo: 'prueba/eco',
      paso: 'ejecutar',
      piezas,
      sobra: '',
      aciertos: [false, false],
      salida: '',
    });
    expect(problemas(alcance)).toEqual([
      '<Predice id="p">: ninguna opción acierta. Esperan «x», «y», y el paso «ejecutar» de «prueba/eco» no escribió nada. Se esperaba en una opción una salida copiada de lo que escribe el programa.',
    ]);
  });

  it('una salida sin programa, o un programa sin paso, no se pueden comprobar', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const piezas = [opcion('a', { salida: 'x', correcta: true }), opcion('b'), respuesta];
    comprobarPrediccion(alcance, { id: 'p', piezas, sobra: '', aciertos: [true, false], salida: null });
    comprobarPrediccion(alcance, {
      id: 'q',
      ejemplo: 'prueba/eco',
      piezas,
      sobra: '',
      aciertos: null,
      salida: null,
    });
    expect(problemas(alcance)).toEqual([
      '<Predice id="p">: una opción lleva salida, pero la predicción no dice de qué programa. Se esperaban ejemplo y paso en <Predice>.',
      '<Predice id="q">: dice el ejemplo, pero no el paso. Se esperaban los dos, ejemplo y paso.',
    ]);
  });
});

describe('la salida guardada de un paso', () => {
  const conEvidencia = () =>
    abrirAlcance({}, '/libro/prueba/', {
      libro: libroDePrueba,
      capitulo: 'ambito-y-vida',
      evidencia: evidenciaDePrueba,
    });

  it('se lee de los resultados guardados', async () => {
    expect(await salidaDelPaso(conEvidencia(), 'prueba/eco', 'ejecutar')).toBe('saldo 70\nintentos 98\n');
  });

  it.each([
    ['', '74 fallos\n', '74 fallos\n'],
    ['saldo 70\n', '74 fallos\n', 'saldo 70\n74 fallos\n'],
    ['saldo 70', '74 fallos\n', 'saldo 70\n74 fallos\n'],
    ['saldo 70', '', 'saldo 70'],
  ])('con %j por la salida y %j por la de errores, cuentan las dos', async (salida, errores, juntas) => {
    const eco = await evidenciaDePrueba.ejemplo('prueba/eco');
    const pasos = eco.resultado.pasos.map((paso) => ({ ...paso, salida, errores }));
    const alcance = abrirAlcance({}, '/libro/prueba/', {
      libro: libroDePrueba,
      capitulo: 'ambito-y-vida',
      evidencia: {
        ...evidenciaDePrueba,
        ejemplo: () => Promise.resolve({ ...eco, resultado: { ...eco.resultado, pasos } }),
      },
    });
    expect(await salidaDelPaso(alcance, 'prueba/eco', 'ejecutar')).toBe(juntas);
  });

  it('un paso que no existe se señala con el más parecido', async () => {
    const alcance = conEvidencia();
    expect(await salidaDelPaso(alcance, 'prueba/eco', 'ejecuta')).toBeNull();
    expect(problemas(alcance)).toEqual([
      '<Predice paso="ejecuta">: el ejemplo «prueba/eco» no tiene ningún paso «ejecuta». Se esperaba uno de sus pasos. El más parecido es «ejecutar».',
    ]);
  });

  it('un ejemplo sin resultados guardados se señala', async () => {
    const alcance = conEvidencia();
    expect(await salidaDelPaso(alcance, 'prueba/otro', 'ejecutar')).toBeNull();
    expect(problemas(alcance)).toEqual([
      '<Predice ejemplo="prueba/otro">: no hay resultados guardados de este ejemplo. Se esperaba un ejemplo de ejemplos/ que se haya ejecutado con pnpm ejemplos.',
    ]);
  });

  it('sin resultados en la página no se sabe, y no es un error', async () => {
    const alcance = enCapitulo('ambito-y-vida');
    expect(await salidaDelPaso(alcance, 'prueba/eco', 'ejecutar')).toBeNull();
    expect(alcance.informe()).toBeNull();
  });
});

describe('<Comparativa>', () => {
  const tabla =
    '<table><thead><tr><th>Lenguaje</th><th>Quién</th></tr></thead><tbody><tr><td>C</td><td>free</td></tr></tbody></table>';

  it('una tabla sola no tiene nada que decir', () => {
    const alcance = enCapitulo('ambito-y-vida');
    comprobarComparativa(alcance, 'Quién decide', `\n${tabla}\n`);
    expect(alcance.informe()).toBeNull();
  });

  it('sin tabla, recuerda que una tabla de Markdown necesita líneas en blanco alrededor', () => {
    const alcance = enCapitulo('ambito-y-vida');
    comprobarComparativa(alcance, 'Quién decide', '<p>| Lenguaje | Quién |\n| --- | --- |</p>');
    expect(problemas(alcance)).toEqual([
      '<Comparativa titulo="Quién decide">: no tiene ninguna tabla. Se esperaba una tabla de Markdown, con una línea en blanco antes y otra después.',
    ]);
  });

  it('con dos tablas o con texto fuera de la tabla, lo dice', () => {
    const alcance = enCapitulo('ambito-y-vida');
    comprobarComparativa(alcance, 'Dos', `${tabla}${tabla}`);
    comprobarComparativa(alcance, 'Suelto', `<p>Una nota.</p>${tabla}`);
    expect(problemas(alcance)).toEqual([
      '<Comparativa titulo="Dos">: tiene 2 tablas. Se esperaba una sola.',
      '<Comparativa titulo="Suelto">: hay texto fuera de la tabla: «Una nota.». Se esperaba solo la tabla: lo demás va antes o después de <Comparativa>.',
    ]);
  });
});

describe('<Comparativa id>', () => {
  const escrita =
    '<table><thead><tr><th>Lenguaje</th><th>Quién</th></tr></thead><tbody><tr><td>C</td><td>free</td></tr><tr><td>Java</td><td>El recolector</td></tr></tbody></table>';
  const [obra] = libroDePrueba.biblioteca.recursos.keys();
  const fila = (id: string, rotulo: string, con: string, recurso = obra ?? ''): FilaExplicada => ({
    id,
    rotulo,
    causa: 'Porque sí.',
    cuando: 'Siempre.',
    casos: [{ cuando: 'Siempre', pasa: 'Lo mismo.', visto: null }],
    relaciones: [{ con, explicacion: 'Van juntas.' }],
    citas: [{ recurso, lugar: 'cap. 1' }],
    celdas: [{ columna: 'Quién', causa: 'Porque le toca.' }],
  });

  it('si casa con lo impreso, no dice nada y la página lleva las obras que cita', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const tabla: TablaExplicada = { id: 'tab-x', filas: [fila('c', 'C', 'java'), fila('java', 'Java', 'c')] };
    expect(comprobarExplicacion(alcance, 'tab-x', escrita, new Map([['tab-x', tabla]]))).toBe(tabla);
    expect(alcance.informe()).toBeNull();
    expect(alcance.pendientes()).toEqual([`recurso:${obra ?? ''}`]);
  });

  it('una tabla que nadie ha explicado', () => {
    const alcance = enCapitulo('ambito-y-vida');
    expect(comprobarExplicacion(alcance, 'tab-z', escrita, new Map())).toBeNull();
    expect(problemas(alcance)).toEqual([
      '<Comparativa id="tab-z">: no hay ninguna tabla «tab-z» en contenido/tablas/. Se esperaba el nombre de uno de sus archivos.',
    ]);
  });

  it('lo que no casa y las obras que no existen llegan al informe', () => {
    const alcance = enCapitulo('ambito-y-vida');
    const tabla: TablaExplicada = { id: 'tab-x', filas: [fila('c', 'C', 'rust', 'no-existe')] };
    comprobarExplicacion(alcance, 'tab-x', escrita, new Map([['tab-x', tabla]]));
    const [impresa, relacion, cita] = problemas(alcance);
    expect(impresa).toBe(
      '<Comparativa id="tab-x">: la fila «Java» está impresa y no se explica. Se esperaba que contenido/tablas/tab-x.ts dijera lo mismo que la tabla.',
    );
    expect(relacion).toContain('«c» se relaciona con «rust», que no se explica');
    expect(cita).toContain('no hay ninguna obra «no-existe» en la biblioteca');
  });
});
