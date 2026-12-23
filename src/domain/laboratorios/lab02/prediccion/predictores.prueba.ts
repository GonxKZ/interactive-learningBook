import { describe, expect, it } from 'vitest';
import { ajustar, aprender, apostar, contadorEn, empezar, ultimos } from './predictores.ts';
import type {
  Apuesta,
  ConfiguracionDelPredictor,
  Recuerdos,
  Salto,
  Sitio,
  TipoDePredictor,
} from './tipos.ts';

const BASE: ConfiguracionDelPredictor = {
  tipo: 'dos-bits',
  contadores: 16,
  bitsDeHistoria: 4,
  historias: [2, 4, 8, 16],
  entradasPorTabla: 16,
  bitsDeEtiqueta: 8,
  pila: 4,
};

const con = (tipo: TipoDePredictor, cambios: Partial<ConfiguracionDelPredictor> = {}) =>
  ajustar({ ...BASE, tipo, ...cambios });

const BUCLE: Sitio = { pc: 0x1010, clase: 'condicional', texto: 'bnez t0, bucle' };
const saltoDe = (tomado: boolean, destino = 0x1000): Salto => ({ sitio: 0, tomado, destino });

interface Vista {
  readonly recuerdos: Recuerdos;
  readonly apuestas: readonly Apuesta[];
  readonly aciertos: readonly boolean[];
}

/** Pasa una tira de S y N por el predictor, con el mismo salto. */
function pasar(
  predictor: ConfiguracionDelPredictor,
  resultados: string,
  sitio: Sitio = BUCLE,
  partida: Recuerdos = empezar(predictor),
): Vista {
  let recuerdos = partida;
  const apuestas: Apuesta[] = [];
  const aciertos: boolean[] = [];
  for (const letra of resultados) {
    const salto = saltoDe(letra === 'S');
    const apuesta = apostar(predictor, recuerdos, sitio, salto.destino);
    apuestas.push(apuesta);
    aciertos.push(apuesta.tomado === salto.tomado);
    ({ recuerdos } = aprender(predictor, recuerdos, sitio, salto, apuesta));
  }
  return { recuerdos, apuestas, aciertos };
}

const fallos = ({ aciertos }: Vista, desde = 0): number =>
  aciertos.slice(desde).filter((acierto) => !acierto).length;

describe('los predictores que no aprenden', () => {
  it('dicen siempre lo mismo', () => {
    expect(pasar(con('se-toma'), 'SSNS').aciertos).toEqual([true, true, false, true]);
    expect(pasar(con('no-se-toma'), 'SSNS').aciertos).toEqual([false, false, true, false]);
    expect(pasar(con('se-toma'), 'S').apuestas[0]).toMatchObject({
      quien: 'regla',
      destino: 0x1000,
      lecturas: [],
    });
    expect(pasar(con('no-se-toma'), 'S').apuestas[0]?.destino).toBe(0x1014);
  });

  it('hacia atrás se toma y hacia delante no', () => {
    const predictor = con('hacia-atras');
    const recuerdos = empezar(predictor);
    expect(apostar(predictor, recuerdos, BUCLE, 0x1000).tomado).toBe(true);
    expect(apostar(predictor, recuerdos, BUCLE, 0x1010).tomado).toBe(true);
    expect(apostar(predictor, recuerdos, BUCLE, 0x1014).tomado).toBe(false);
    const { recuerdos: despues } = pasar(predictor, 'SNS');
    expect(despues.contadores).toEqual(recuerdos.contadores);
  });
});

describe('un bit por salto', () => {
  it('repite el último resultado', () => {
    expect(pasar(con('un-bit'), 'SSNNS').apuestas.map(({ tomado }) => tomado)).toEqual([
      false,
      true,
      true,
      false,
      false,
    ]);
  });

  it('falla dos veces en cada ejecución de un bucle, al salir y al volver a entrar', () => {
    const vista = pasar(con('un-bit'), 'SSSSSSSSSN'.repeat(10));
    expect(fallos(vista, 10)).toBe(18);
  });

  it('con SNSN… no acierta nunca, y con diez y diez falla dos de cada veinte', () => {
    expect(fallos(pasar(con('un-bit'), 'SN'.repeat(20)))).toBe(40);
    expect(fallos(pasar(con('un-bit'), `${'S'.repeat(10)}${'N'.repeat(10)}`.repeat(5)))).toBe(10);
  });
});

describe('dos bits por salto', () => {
  it('necesita dos sorpresas seguidas para cambiar de opinión', () => {
    const predictor = con('dos-bits');
    const { apuestas, recuerdos } = pasar(predictor, 'SSSNSNNSS');
    expect(apuestas.map(({ tomado }) => tomado)).toEqual([
      false,
      true,
      true,
      true,
      true,
      true,
      true,
      false,
      true,
    ]);
    expect(contadorEn(recuerdos, 4)).toBe(3);
  });

  it('falla una sola vez en cada ejecución de un bucle', () => {
    expect(fallos(pasar(con('dos-bits'), 'SSSSSSSSSN'.repeat(10)), 10)).toBe(9);
  });

  it('se queda en 0 y en 3 por mucho que insistan', () => {
    const predictor = con('dos-bits');
    expect(contadorEn(pasar(predictor, 'SSSSSSS').recuerdos, 4)).toBe(3);
    expect(contadorEn(pasar(predictor, 'NNNNNNN').recuerdos, 4)).toBe(0);
  });

  it('enseña el contador que ha leído y cuenta cómo lo cambia', () => {
    const predictor = con('dos-bits');
    const recuerdos = empezar(predictor);
    const apuesta = apostar(predictor, recuerdos, BUCLE, 0x1000);
    const lectura = { tabla: 0, entrada: 4, etiqueta: null, contador: 1 };
    expect(apuesta).toEqual({
      tomado: false,
      destino: 0x1014,
      quien: 'tabla',
      lecturas: [lectura],
      decide: lectura,
      suplente: null,
    });
    expect(aprender(predictor, recuerdos, BUCLE, saltoDe(true), apuesta).aprendizaje).toEqual({
      contador: { tabla: 0, entrada: 4, antes: 1, despues: 2 },
      utilidad: null,
      estrena: null,
      sinSitio: [],
    });
  });

  it('dos saltos a la distancia de la tabla comparten contador', () => {
    const predictor = con('dos-bits', { contadores: 4 });
    const { recuerdos } = pasar(predictor, 'SS');
    expect(apostar(predictor, recuerdos, { ...BUCLE, pc: 0x1020 }, 0x1000).tomado).toBe(true);
    expect(apostar(predictor, recuerdos, { ...BUCLE, pc: 0x1014 }, 0x1000).tomado).toBe(false);
  });
});

describe('gshare', () => {
  it('mezcla la dirección con los últimos resultados para elegir el contador', () => {
    const predictor = con('gshare', { bitsDeHistoria: 3 });
    const { recuerdos } = pasar(predictor, 'NSSNS');
    expect(recuerdos.historia).toBe(0b01101);
    // 0x1010 es la palabra 4 (módulo 16), y los tres últimos resultados son 101.
    expect(apostar(predictor, recuerdos, BUCLE, 0x1000).decide?.entrada).toBe(0b0100 ^ 0b101);
  });

  it('aprende un bucle corto entero, incluida la salida', () => {
    const vista = pasar(con('gshare', { bitsDeHistoria: 4 }), 'SSSN'.repeat(20));
    expect(fallos(vista, 24)).toBe(0);
    expect(fallos(pasar(con('dos-bits'), 'SSSN'.repeat(20)), 24)).toBe(14);
  });

  it('con más historia que índice, la dobla en vez de perder los resultados viejos', () => {
    const predictor = con('gshare', { contadores: 4, bitsDeHistoria: 4 });
    const { recuerdos } = pasar(predictor, 'SNNN');
    expect(apostar(predictor, recuerdos, { ...BUCLE, pc: 0x1000 }, 0x1000).decide?.entrada).toBe(0b10);
  });

  it('sin historia es la tabla de dos bits', () => {
    const tira = 'SSNSNNSSNSSSN';
    expect(pasar(con('gshare', { bitsDeHistoria: 0 }), tira).aciertos).toEqual(
      pasar(con('dos-bits'), tira).aciertos,
    );
  });
});

describe('TAGE', () => {
  const tage = con('tage');

  it('sin nada en las tablas con etiqueta, decide la de contadores', () => {
    const apuesta = apostar(tage, empezar(tage), BUCLE, 0x1000);
    expect(apuesta.lecturas.map(({ contador }) => contador)).toEqual([1, null, null, null, null]);
    expect(apuesta.decide?.tabla).toBe(0);
    expect(apuesta.suplente).toBeNull();
  });

  it('cuando falla, estrena una entrada en la tabla siguiente, indecisa hacia lo que ha pasado', () => {
    const partida = empezar(tage);
    const apuesta = apostar(tage, partida, BUCLE, 0x1000);
    const { recuerdos, aprendizaje } = aprender(tage, partida, BUCLE, saltoDe(true), apuesta);
    const { entrada, etiqueta } = apuesta.lecturas[1] ?? { entrada: -1, etiqueta: null };
    expect(aprendizaje).toMatchObject({
      contador: { tabla: 0, entrada: 4, antes: 1, despues: 2 },
      estrena: { tabla: 1, entrada, etiqueta, contador: 4, habia: false },
      sinSitio: [],
    });
    expect(recuerdos.tablas[0]?.[entrada]).toEqual({ etiqueta, contador: 4, utilidad: 0 });
    expect(
      recuerdos.tablas
        .slice(1)
        .flat()
        .every((otra) => otra === null),
    ).toBe(true);
  });

  it('manda la coincidencia de historia más larga y el suplente es la siguiente', () => {
    let visto = false;
    let recuerdos = empezar(tage);
    for (const letra of 'SSSSSN'.repeat(12)) {
      const apuesta = apostar(tage, recuerdos, BUCLE, 0x1000);
      const coinciden = apuesta.lecturas.filter(({ contador }) => contador !== null);
      expect(apuesta.decide).toEqual(coinciden.at(-1));
      expect(apuesta.suplente).toEqual(coinciden.at(-2) ?? null);
      visto ||= coinciden.length > 2;
      ({ recuerdos } = aprender(tage, recuerdos, BUCLE, saltoDe(letra === 'S'), apuesta));
    }
    expect(visto).toBe(true);
  });

  it('la utilidad solo cambia cuando quien decide y su suplente no están de acuerdo', () => {
    let recuerdos = empezar(tage);
    for (const letra of 'SSSN'.repeat(30)) {
      const salto = saltoDe(letra === 'S');
      const apuesta = apostar(tage, recuerdos, BUCLE, 0x1000);
      const { aprendizaje, recuerdos: despues } = aprender(tage, recuerdos, BUCLE, salto, apuesta);
      const contadorDelSuplente = apuesta.suplente?.contador ?? 0;
      const opinaElSuplente = contadorDelSuplente >= (apuesta.suplente?.tabla === 0 ? 2 : 4);
      const discrepan = apuesta.suplente !== null && opinaElSuplente !== apuesta.tomado;
      if (!discrepan) expect(aprendizaje.utilidad).toBeNull();
      else if (aprendizaje.utilidad !== null) {
        const { antes, despues: ahora } = aprendizaje.utilidad;
        expect(ahora - antes).toBe(apuesta.tomado === salto.tomado ? 1 : -1);
      }
      recuerdos = despues;
    }
    const utilidades = recuerdos.tablas.flat().map((entrada) => entrada?.utilidad ?? 0);
    expect(Math.max(...utilidades)).toBe(3);
  });

  it('si no hay sitio en ninguna tabla, no estrena nada y todas pierden un punto', () => {
    const lleno = { etiqueta: 999, contador: 0, utilidad: 2 };
    const partida: Recuerdos = {
      ...empezar(tage),
      tablas: tage.historias.map(() => Array.from({ length: 16 }, () => lleno)),
    };
    const apuesta = apostar(tage, partida, BUCLE, 0x1000);
    expect(apuesta.decide?.tabla).toBe(0);
    const { recuerdos, aprendizaje } = aprender(tage, partida, BUCLE, saltoDe(true), apuesta);
    expect(aprendizaje).toMatchObject({ estrena: null, sinSitio: [1, 2, 3, 4] });
    for (const { tabla, entrada } of apuesta.lecturas.slice(1))
      expect(recuerdos.tablas[tabla - 1]?.[entrada]).toEqual({ ...lleno, utilidad: 1 });
    // En cuanto una tabla tiene sitio, las demás no pierden nada, y la entrada vieja se tira.
    const [, , segunda] = apuesta.lecturas;
    const conSitio: Recuerdos = {
      ...partida,
      tablas: partida.tablas.map((tabla, cual) =>
        cual === 1 ? tabla.map(() => ({ ...lleno, utilidad: 0 })) : tabla,
      ),
    };
    expect(aprender(tage, conSitio, BUCLE, saltoDe(true), apuesta).aprendizaje).toMatchObject({
      estrena: { tabla: 2, entrada: segunda?.entrada, habia: true },
      sinSitio: [],
    });
  });

  it('acierta la salida de un bucle que gshare no ve por falta de historia', () => {
    const tira = 'SSSSSSSSSSSN'.repeat(30);
    const largo = con('tage', { historias: [4, 8, 16, 32], entradasPorTabla: 64 });
    expect(fallos(pasar(largo, tira), 240)).toBe(0);
    expect(fallos(pasar(con('gshare', { bitsDeHistoria: 4 }), tira), 240)).toBe(10);
  });

  it('un fallo de la tabla más larga no estrena nada', () => {
    const una = con('tage', { historias: [1] });
    let recuerdos = empezar(una);
    let vistos = 0;
    for (const letra of 'SSNNSSNNSNSNNSSNSN') {
      const salto = saltoDe(letra === 'S');
      const apuesta = apostar(una, recuerdos, BUCLE, 0x1000);
      const { aprendizaje, recuerdos: despues } = aprender(una, recuerdos, BUCLE, salto, apuesta);
      if (apuesta.decide?.tabla === 1 && apuesta.tomado !== salto.tomado) {
        vistos += 1;
        expect(aprendizaje).toMatchObject({ estrena: null, sinSitio: [] });
      }
      recuerdos = despues;
    }
    expect(vistos).toBeGreaterThan(0);
  });
});

describe('los saltos con el destino en un registro', () => {
  const VUELTA: Sitio = { pc: 0x1040, clase: 'vuelta', texto: 'ret' };
  const LLAMADA: Sitio = { pc: 0x1008, clase: 'llamada', texto: 'call f' };
  const llamar = (predictor: ConfiguracionDelPredictor, recuerdos: Recuerdos, pc: number): Recuerdos => {
    const sitio = { ...LLAMADA, pc };
    const salto: Salto = { sitio: 0, tomado: true, destino: 0x1040 };
    const apuesta = apostar(predictor, recuerdos, sitio, salto.destino);
    return aprender(predictor, recuerdos, sitio, salto, apuesta).recuerdos;
  };
  const volver = (predictor: ConfiguracionDelPredictor, recuerdos: Recuerdos, destino: number) => {
    const apuesta = apostar(predictor, recuerdos, VUELTA, destino);
    const salto: Salto = { sitio: 0, tomado: true, destino };
    return { apuesta, recuerdos: aprender(predictor, recuerdos, VUELTA, salto, apuesta).recuerdos };
  };

  it('una llamada guarda la dirección de detrás y la vuelta la saca', () => {
    const predictor = con('dos-bits');
    const dentro = llamar(predictor, llamar(predictor, empezar(predictor), 0x1008), 0x1020);
    expect(dentro.pila).toEqual([0x100c, 0x1024]);
    const primera = volver(predictor, dentro, 0x1024);
    expect(primera.apuesta).toMatchObject({ tomado: true, destino: 0x1024, quien: 'pila' });
    expect(primera.recuerdos.pila).toEqual([0x100c]);
  });

  it('con la pila llena se pierde la dirección más vieja', () => {
    const predictor = con('dos-bits', { pila: 2 });
    let recuerdos = empezar(predictor);
    for (const pc of [0x1000, 0x1010, 0x1020]) recuerdos = llamar(predictor, recuerdos, pc);
    expect(recuerdos.pila).toEqual([0x1014, 0x1024]);
  });

  it('sin pila, o con ella vacía, se apuesta por el último destino, y la primera vez por nadie', () => {
    const predictor = con('dos-bits', { pila: 0 });
    const dentro = llamar(predictor, empezar(predictor), 0x1008);
    expect(dentro.pila).toEqual([]);
    const primera = volver(predictor, dentro, 0x100c);
    expect(primera.apuesta).toMatchObject({ destino: null, quien: 'nadie' });
    const segunda = volver(predictor, primera.recuerdos, 0x1024);
    expect(segunda.apuesta).toMatchObject({ destino: 0x100c, quien: 'ultimo-destino' });
    expect(volver(predictor, segunda.recuerdos, 0).apuesta.destino).toBe(0x1024);
  });

  it('un salto indirecto que no es una vuelta no toca la pila', () => {
    const predictor = con('dos-bits');
    const dentro = llamar(predictor, empezar(predictor), 0x1008);
    const INDIRECTO: Sitio = { pc: 0x1050, clase: 'indirecto', texto: 'jr t0' };
    const apuesta = apostar(predictor, dentro, INDIRECTO, 0x1000);
    expect(apuesta.quien).toBe('nadie');
    const { recuerdos } = aprender(
      predictor,
      dentro,
      INDIRECTO,
      { sitio: 0, tomado: true, destino: 0x1000 },
      apuesta,
    );
    expect(recuerdos.pila).toEqual(dentro.pila);
    expect(apostar(predictor, recuerdos, INDIRECTO, 0).destino).toBe(0x1000);
  });

  it('cada salto recuerda su destino, y todos se dan por tomados', () => {
    const predictor = con('dos-bits', { pila: 0 });
    const indirecto = (pc: number): Sitio => ({ pc, clase: 'indirecto', texto: 'jr t0' });
    const ir = (recuerdos: Recuerdos, pc: number, destino: number): Recuerdos => {
      const apuesta = apostar(predictor, recuerdos, indirecto(pc), destino);
      expect(apuesta.tomado).toBe(true);
      return aprender(predictor, recuerdos, indirecto(pc), saltoDe(true, destino), apuesta).recuerdos;
    };
    const dos = ir(ir(empezar(predictor), 0x1080, 0x1100), 0x1050, 0x1200);
    // Se guardan por dirección, no por orden de llegada.
    expect(dos.destinos).toEqual([
      { pc: 0x1050, destino: 0x1200 },
      { pc: 0x1080, destino: 0x1100 },
    ]);
    for (const [pc, destino] of [
      [0x1050, 0x1200],
      [0x1080, 0x1100],
    ] as const)
      expect(apostar(predictor, dos, indirecto(pc), 0)).toMatchObject({
        tomado: true,
        destino,
        quien: 'ultimo-destino',
      });
    let muchos = empezar(predictor);
    for (let i = 0; i < 70; i += 1) muchos = ir(muchos, 0x1000 + 4 * i, 0x1000);
    expect(muchos.destinos).toHaveLength(64);
  });

  it('una llamada por registro apila la vuelta y además apuesta por su último destino', () => {
    const predictor = con('dos-bits', { pila: 1 });
    const PUNTERO: Sitio = { pc: 0x1060, clase: 'llamada-indirecta', texto: 'jalr a0' };
    const antes = llamar(predictor, empezar(predictor), 0x1008);
    const primera = apostar(predictor, antes, PUNTERO, 0x1100);
    expect(primera).toMatchObject({ tomado: true, destino: null, quien: 'nadie' });
    const { recuerdos } = aprender(predictor, antes, PUNTERO, saltoDe(true, 0x1100), primera);
    expect(recuerdos.pila).toEqual([0x1064]);
    expect(apostar(predictor, recuerdos, PUNTERO, 0x1200)).toMatchObject({
      destino: 0x1100,
      quien: 'ultimo-destino',
    });
  });

  it('de una llamada se sabe todo antes de que ocurra', () => {
    const predictor = con('dos-bits');
    expect(apostar(predictor, empezar(predictor), LLAMADA, 0x1040)).toMatchObject({
      tomado: true,
      destino: 0x1040,
      quien: 'regla',
    });
  });
});

it('los 32 últimos resultados se leen como un número sin signo', () => {
  expect(ultimos(0x80000001, 32)).toBe(0x80000001);
  expect(ultimos(0x80000001, 3)).toBe(1);
});

describe('los tamaños que se pueden construir', () => {
  it('se redondean a potencias de dos y se quedan dentro de los límites', () => {
    expect(
      ajustar({
        ...BASE,
        contadores: 100,
        bitsDeHistoria: 40,
        entradasPorTabla: 3,
        historias: [0, 5.5, 99, 1, 2, 3, 4, 5, 6],
        bitsDeEtiqueta: 1,
        pila: -2,
        empiezanEn: 9,
      }),
    ).toMatchObject({
      contadores: 64,
      bitsDeHistoria: 32,
      entradasPorTabla: 2,
      historias: [1, 5, 32, 1, 2, 3, 4, 5],
      bitsDeEtiqueta: 2,
      pila: 0,
      empiezanEn: 3,
    });
    expect(ajustar({ ...BASE, contadores: Number.NaN, entradasPorTabla: 1e9 })).toMatchObject({
      contadores: 1,
      entradasPorTabla: 1024,
      empiezanEn: 1,
    });
    expect(ajustar({ ...BASE, contadores: 1e6 }).contadores).toBe(16384);
  });

  it('los contadores empiezan donde se diga; con un bit, en 0 o en 1', () => {
    expect(contadorEn(empezar(con('gshare', { empiezanEn: 0, contadores: 256 })), 200)).toBe(0);
    expect(contadorEn(empezar(con('un-bit')), 3)).toBe(0);
    expect(contadorEn(empezar(con('un-bit', { empiezanEn: 3 })), 3)).toBe(1);
  });
});
