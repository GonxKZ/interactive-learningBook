import { claveDe } from '#aplicacion/laboratorio/datos.ts';
import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { el, hacer } from './_pruebas/apoyo.ts';
import type { AccionDeRaft } from './acciones.ts';
import { escenariosDeRaft } from './escenarios.ts';
import { iniciar, leer } from './estado.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft } from './estado.ts';
import { motorDeRaft } from './motor.ts';

type Escena = Escenario<ConfiguracionDeRaft, EstadoDeRaft, AccionDeRaft>;
interface Dada {
  readonly opcion: number;
  readonly explicacion: string;
}

function escena(id: string): Escena {
  const encontrada = escenariosDeRaft.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
}

function respuesta(id: string): Dada {
  const dada = responder(motorDeRaft, escena(id), {
    claveDe,
    maximo: 10_000,
  });
  if (dada?.clase !== 'respondida') throw new Error(`«${id}» se queda sin respuesta`);
  return dada;
}

/** Cómo acaba una configuración al llegar a su horizonte si nadie interviene. */
function finalDe({ configuracion, preparacion = [], horizonte }: Escena): Final<EstadoDeRaft> {
  let { estado } = hacer(configuracion, ...preparacion);
  for (let paso = 0; paso < horizonte; paso += 1) {
    const accion = motorDeRaft.siguiente(estado);
    if (accion === null) return { estado, terminada: true };
    ({ estado } = motorDeRaft.reducir(estado, accion));
  }
  return { estado, terminada: motorDeRaft.siguiente(estado) === null };
}

/** Qué se contestaría si la escena hubiera acabado de otro modo. */
function siAcabara(id: string, primera: EstadoDeRaft, segunda: EstadoDeRaft = primera): Dada {
  const { prediccion } = escena(id);
  const [una, otra] = [primera, segunda].map((estado): Final<EstadoDeRaft> => ({ estado, terminada: true }));
  if (prediccion === undefined || una === undefined || otra === undefined) throw new Error('Sin pregunta');
  if (prediccion.segun === 'las-dos-historias') {
    return { opcion: prediccion.correcta([una, otra]), explicacion: prediccion.explicacion([una, otra]) };
  }
  if (prediccion.segun === 'esta-historia') {
    return { opcion: prediccion.correcta([una]), explicacion: prediccion.explicacion([una]) };
  }
  return { opcion: prediccion.correcta([una, otra]), explicacion: prediccion.explicacion([una, otra]) };
}

const conHistoria = (estado: EstadoDeRaft, cambios: Partial<EstadoDeRaft['historia']>): EstadoDeRaft => ({
  ...estado,
  historia: { ...estado.historia, ...cambios },
});

describe('lo que contesta cada escena', () => {
  it.each<readonly [string, number, readonly string[]]>([
    ['se-cae-el-lider', 1, ['157 ms después, S4 ya es el líder', 'entre 150 y 300 ms']],
    ['una-orden', 1, ['la tienen 3 servidores, contándose él']],
    ['dos-candidatos', 1, ['Hay 4 finales posibles, y en 2 no gana nadie']],
    ['plazos-iguales', 2, ['Van 3 elecciones y siguen sin líder', 'en el mandato 1 gana S1']],
    ['partido-en-dos', 1, ['Los letreros dicen «AC»', 'en el mandato 1, y S4 en el 2']],
    [
      'el-registro-que-sobra',
      1,
      ['las mismas 11 entradas', 'S5 pierde las 8 entradas de los mandatos 2 y 3'],
    ],
    ['confirmado-no-se-pierde', 1, ['solo ganan S2 y S3']],
    ['la-figura-8', 1, ['S5 aplica otra cosa en la posición 2', 'acaba con «ACE»']],
    ['sin-mayoria', 1, ['en cuanto S4 vuelve']],
    ['vuelve-con-prisa', 1, ['ahora manda S2 en el mandato 5']],
    ['el-disco-vacio', 1, ['Hay dos líderes en el mandato 1', 'En la posición 1', 'no vota a S3']],
    [
      'quitar-una-regla',
      1,
      [
        'S2 gana el mandato 3 con un registro en el que falta B',
        'el letrero de S3 dice una cosa y el de S2 otra',
        'no le vota, S3 vuelve a ganar y B sigue en su sitio',
      ],
    ],
  ])('%s', (id, opcion, dice) => {
    const dada = respuesta(id);
    expect(dada.opcion).toBe(opcion);
    for (const frase of dice) expect(dada.explicacion).toContain(frase);
  });
});

describe('lo que contestaría si pasara otra cosa', () => {
  it('se-cae-el-lider', () => {
    const { estado } = finalDe(escena('se-cae-el-lider'));
    expect(siAcabara('se-cae-el-lider', { ...estado, ahora: 149 }).opcion).toBe(0);
    expect(siAcabara('se-cae-el-lider', { ...estado, ahora: 150 }).opcion).toBe(1);
    expect(siAcabara('se-cae-el-lider', { ...estado, ahora: 1100 }).opcion).toBe(1);
    expect(siAcabara('se-cae-el-lider', { ...estado, ahora: 1101 }).opcion).toBe(2);
    const sinNadie = hacer(estado, { tipo: 'apagar', servidor: 's4' }).estado;
    expect(siAcabara('se-cae-el-lider', sinNadie).opcion).toBe(2);
  });

  it('una-orden', () => {
    const { estado } = finalDe(escena('una-orden'));
    const saben = (cuantos: number): EstadoDeRaft => ({
      ...estado,
      servidores: estado.servidores.map((servidor) => ({
        ...servidor,
        cuentas: servidor.cuentas.map((cuenta, indice) => ({
          ...cuenta,
          coincide: indice < cuantos ? 2 : 1,
        })),
      })),
    });
    expect([0, 1, 2, 3, 4].map((cuantos) => siAcabara('una-orden', saben(cuantos)).opcion)).toEqual([
      0, 1, 1, 1, 2,
    ]);
  });

  it('dos-candidatos', () => {
    const { estado } = finalDe(escena('dos-candidatos'));
    const conLider = hacer(estado, { tipo: 'encender', servidor: 's3', disco: 'intacto' }).estado;
    const sinLider: EstadoDeRaft = {
      ...conLider,
      servidores: conLider.servidores.map((servidor) => ({ ...servidor, papel: 'seguidor' })),
    };
    expect(siAcabara('dos-candidatos', conLider).opcion).toBe(0);
    expect(siAcabara('dos-candidatos', sinLider).opcion).toBe(2);
    expect(siAcabara('dos-candidatos', conLider, sinLider).opcion).toBe(1);
    expect(siAcabara('dos-candidatos', conLider, sinLider).explicacion).toContain(
      'Hay 2 finales posibles, y en 1 no gana nadie',
    );
  });

  it('plazos-iguales', () => {
    const { estado } = finalDe(escena('plazos-iguales'));
    const gana = (mandato: number, quien: 's1' | 's2'): EstadoDeRaft =>
      conHistoria(estado, { lideres: [{ mandato, quienes: [quien] }] });
    expect(siAcabara('plazos-iguales', gana(1, 's1')).opcion).toBe(0);
    expect(siAcabara('plazos-iguales', gana(2, 's2')).opcion).toBe(1);
  });

  it('partido-en-dos', () => {
    const { estado } = finalDe(escena('partido-en-dos'));
    const conRegistros = (ordenes: readonly number[]): EstadoDeRaft => ({
      ...estado,
      servidores: estado.servidores.map((servidor) => ({
        ...servidor,
        registro: ordenes.map((orden) => ({ mandato: 1, orden })),
      })),
    });
    expect(siAcabara('partido-en-dos', conRegistros([0, 2, 1])).opcion).toBe(0);
    expect(siAcabara('partido-en-dos', conRegistros([0, 1])).opcion).toBe(2);
  });

  it('el-registro-que-sobra', () => {
    const { estado } = finalDe(escena('el-registro-que-sobra'));
    const conS5 = (ordenes: readonly number[]): EstadoDeRaft => ({
      ...estado,
      servidores: estado.servidores.map((servidor) =>
        servidor.id === 's5'
          ? { ...servidor, registro: ordenes.map((orden) => ({ mandato: 1, orden })) }
          : servidor,
      ),
    });
    expect(siAcabara('el-registro-que-sobra', conS5([0, 1, 2])).opcion).toBe(2);
    expect(
      siAcabara('el-registro-que-sobra', conS5(Array.from({ length: 19 }, (_, orden) => orden))).opcion,
    ).toBe(0);
    expect(el(estado, 's5').registro).toEqual(el(estado, 's1').registro);
  });

  it('confirmado-no-se-pierde', () => {
    const { estado } = finalDe(escena('confirmado-no-se-pierde'));
    const ganaS4 = conHistoria(estado, { lideres: [{ mandato: 2, quienes: ['s4'] }] });
    expect(siAcabara('confirmado-no-se-pierde', ganaS4).opcion).toBe(0);
  });

  it('la-figura-8', () => {
    const sana = iniciar(escena('la-figura-8').configuracion);
    expect(siAcabara('la-figura-8', sana).opcion).toBe(2);
    const ganaS5 = conHistoria(sana, { lideres: [{ mandato: 5, quienes: ['s5'] }] });
    expect(siAcabara('la-figura-8', ganaS5).opcion).toBe(0);
    expect(siAcabara('la-figura-8', sana).explicacion).not.toContain('aplica otra cosa');
  });

  it('sin-mayoria', () => {
    const { estado } = finalDe(escena('sin-mayoria'));
    expect(siAcabara('sin-mayoria', { ...estado, ahora: 299 }).opcion).toBe(0);
    expect(siAcabara('sin-mayoria', { ...estado, ahora: 300 }).opcion).toBe(1);
    const sinConfirmar = conHistoria(estado, { confirmadas: estado.historia.confirmadas.slice(0, 1) });
    expect(siAcabara('sin-mayoria', sinConfirmar).opcion).toBe(2);
  });

  it('vuelve-con-prisa', () => {
    const inicial = iniciar(escena('vuelve-con-prisa').configuracion);
    expect(siAcabara('vuelve-con-prisa', inicial).opcion).toBe(0);
    const ganaS5 = conHistoria(inicial, { lideres: [{ mandato: 4, quienes: ['s5'] }] });
    expect(siAcabara('vuelve-con-prisa', ganaS5).opcion).toBe(2);
    const sinLider = hacer(inicial, { tipo: 'apagar', servidor: 's1' }).estado;
    expect(siAcabara('vuelve-con-prisa', sinLider).explicacion).toContain('todavía no ha elegido');
  });

  it('el-disco-vacio', () => {
    const inicial = iniciar(escena('el-disco-vacio').configuracion);
    expect(siAcabara('el-disco-vacio', inicial).opcion).toBe(0);
    const seNiega: EstadoDeRaft = {
      ...inicial,
      servidores: inicial.servidores.map((servidor) => ({ ...servidor, voto: null })),
    };
    expect(siAcabara('el-disco-vacio', seNiega).opcion).toBe(2);
    expect(siAcabara('el-disco-vacio', inicial).explicacion).not.toContain('dos líderes');
    const ganaS3: EstadoDeRaft = {
      ...inicial,
      servidores: inicial.servidores.map((servidor) => ({ ...servidor, papel: 'lider' })),
    };
    expect(siAcabara('el-disco-vacio', ganaS3).explicacion).toContain('Con su disco, S3 también gana.');
  });

  it('quitar-una-regla', () => {
    const { estado } = finalDe(escena('quitar-una-regla'));
    const dosLideres = conHistoria(estado, { lideres: [{ mandato: 3, quienes: ['s1', 's2'] }] });
    expect(siAcabara('quitar-una-regla', dosLideres).opcion).toBe(0);
    const inicial = iniciar(escena('quitar-una-regla').configuracion);
    expect(siAcabara('quitar-una-regla', inicial).opcion).toBe(2);
    expect(siAcabara('quitar-una-regla', inicial).explicacion).toContain('En cuanto mande algo a S1');
    const sinS3: EstadoDeRaft = {
      ...estado,
      servidores: estado.servidores.map((servidor) => ({ ...servidor, papel: 'seguidor' })),
    };
    expect(siAcabara('quitar-una-regla', estado, sinS3).explicacion).toContain('no le vota. Cada regla');
  });
});

describe('las figuras del artículo', () => {
  it('la 7: cinco registros con los mandatos del dibujo', () => {
    const { servidores } = iniciar(escena('el-registro-que-sobra').configuracion);
    expect(servidores.map(({ registro }) => registro.map(({ mandato }) => mandato).join(''))).toEqual([
      '1114455666',
      '1114',
      '111445566677',
      '1114444',
      '11122233333',
    ]);
  });

  it('la 7: a S1 le votan los que le pueden votar, y con ellos gana', () => {
    const { configuracion } = escena('el-registro-que-sobra');
    const votantes = configuracion.servidores.filter(({ voto }) => voto === 's1').map(({ id }) => id);
    const antes = configuracion.servidores.map((uno) => ({ ...uno, mandato: 7, voto: null, lider: false }));
    const { sucesos } = hacer(
      { ...configuracion, servidores: antes },
      { tipo: 'convocar', servidor: 's1', alcanza: ['s2', 's3', 's4', 's5'] },
    );
    expect(sucesos).toMatchObject([{ gana: true, votan: votantes.filter((id) => id !== 's1') }]);
  });

  it('la 8: los que votan a S5 al final acaban en una entrada del 1 o del 2', () => {
    let { estado } = hacer(escena('la-figura-8').configuracion);
    for (;;) {
      const accion = motorDeRaft.siguiente(estado);
      if (accion === null) throw new Error('S5 no llega a presentarse para el mandato 5');
      const { estado: despues, sucesos } = motorDeRaft.reducir(estado, accion);
      const [eleccion] = sucesos;
      if (eleccion?.tipo === 'eleccion' && eleccion.mandato === 5) {
        expect(eleccion.votan.map((id) => el(estado, id).registro.at(-1)?.mandato)).toEqual([2, 2, 1]);
        return;
      }
      estado = despues;
    }
  });

  it('la 8: contando solo, se confirma B y luego se borra', () => {
    const { estado } = finalDe(escena('la-figura-8'));
    expect(estado.historia.lideres).toEqual([
      { mandato: 2, quienes: ['s1'] },
      { mandato: 3, quienes: ['s5'] },
      { mandato: 4, quienes: ['s1'] },
      { mandato: 5, quienes: ['s5'] },
    ]);
    expect(leer(estado.historia.confirmadas.map(({ orden }) => orden))).toBe('ABE');
    expect(leer(el(estado, 's3').registro.map(({ orden }) => orden))).toBe('ACE');
  });
});

describe('cómo empieza cada escena', () => {
  const configuraciones = escenariosDeRaft.flatMap(({ id, configuracion, comparar }) => [
    [id, configuracion] as const,
    ...(comparar === undefined ? [] : [[`${id}, la otra`, comparar.configuracion] as const]),
  ]);

  it.each(configuraciones)('%s: nadie ha votado a quien no podía votar', (_, { servidores }) => {
    const ultimo = (registro: readonly number[]): number => registro.at(-1) ?? 0;
    for (const { id, mandato, voto, registro } of servidores) {
      const elegido = servidores.find((otro) => otro.id === voto);
      if (elegido === undefined || elegido.id === id) continue;
      // Lo que se apuntó ya en ese mandato no estaba cuando se votó.
      const suyo = elegido.registro.filter((una) => una < mandato);
      const mio = registro.filter((una) => una < mandato);
      const alDia = ultimo(suyo) > ultimo(mio) || (ultimo(suyo) === ultimo(mio) && suyo.length >= mio.length);
      expect(alDia, `${id} no podía votar a ${elegido.id}`).toBe(true);
    }
  });
});

describe('a tu manera', () => {
  it('C se enciende cuando el líder nuevo confirma una suya, y no antes', () => {
    const { configuracion } = escena('libre');
    const alCabo = (con: ConfiguracionDeRaft): EstadoDeRaft => {
      let { estado } = hacer(con);
      for (let paso = 0; paso < 300; paso += 1) ({ estado } = hacer(estado, { tipo: 'seguir' }));
      return estado;
    };
    const letreros = ({ servidores }: EstadoDeRaft): readonly string[] =>
      servidores.map(({ letrero }) => leer(letrero));
    const sinLaUltima = alCabo({ ...configuracion, guion: configuracion.guion.slice(0, -1) });
    expect(letreros(sinLaUltima)).toEqual(['AB', 'AB', 'AB', 'AB', 'AB']);
    expect(motorDeRaft.examinar(sinLaUltima, 's3-entrada-3')?.explicacion).toMatch(
      /^La tiene la mayoría, pero es de un mandato anterior\. S\d no puede darla por confirmada hasta que lo esté alguna que haya apuntado él\.$/u,
    );
    expect(letreros(alCabo(configuracion))).toEqual(['ABCD', 'ABCD', 'ABCD', 'ABCD', 'ABCD']);
  });
});
