import { describe, expect, it } from 'vitest';
import {
  GRUPO,
  apagar,
  apuntar,
  atender,
  encender,
  entradasPara,
  entradasParaTodos,
  mandatoEn,
  mayoriaDe,
  nombrarLider,
  presentarse,
  servidorNuevo,
} from './reglas.ts';
import type { Carga, Condiciones, Entrada, IdServidor, Regla, Servidor } from './reglas.ts';

const TRES: Condiciones = { grupo: ['s1', 's2', 's3'], quitadas: [] };
const CINCO: Condiciones = { grupo: GRUPO, quitadas: [] };
const sin = (regla: Regla, { grupo } = TRES): Condiciones => ({ grupo, quitadas: [regla] });

/** Un registro escrito con mandatos. La orden de cada entrada es `mandato · 10 + posición`. */
const con = (...mandatos: readonly number[]): readonly Entrada[] =>
  mandatos.map((mandato, indice) => ({ mandato, orden: mandato * 10 + indice + 1 }));

const servidor = (id: IdServidor, cambios: Partial<Servidor> = {}): Servidor => ({
  ...servidorNuevo(id, 0),
  ...cambios,
});

const pideVoto = (mandato: number, registro: readonly Entrada[] = []): Carga => ({
  tipo: 'pide-voto',
  mandato,
  ultimaPosicion: registro.length,
  ultimoMandato: registro.at(-1)?.mandato ?? 0,
});

const entradas = (
  mandato: number,
  posicionAnterior: number,
  mandatoAnterior: number,
  nuevas: readonly Entrada[] = [],
  confirmado = 0,
): Carga => ({ tipo: 'entradas', mandato, posicionAnterior, mandatoAnterior, entradas: nuevas, confirmado });

const lider = (condiciones: Condiciones, mandato: number, registro: readonly Entrada[]): Servidor =>
  nombrarLider(servidor('s1', { mandato, voto: 's1', registro }), condiciones);

describe('la mayoría', () => {
  it.each([
    [1, 1],
    [2, 2],
    [3, 2],
    [4, 3],
    [5, 3],
  ])('de %i es %i', (cuantos, hacenFalta) => {
    expect(mayoriaDe(cuantos)).toBe(hacenFalta);
  });
});

describe('mandatoEn', () => {
  it('es 0 donde no hay nada', () => {
    const uno = { registro: con(1, 3) };
    expect([0, 1, 2, 3].map((posicion) => mandatoEn(uno, posicion))).toEqual([0, 1, 3, 0]);
  });
});

describe('presentarse', () => {
  it('sube el mandato, se vota y pide el voto a los demás con lo último de su registro', () => {
    const antes = servidor('s2', { mandato: 3, voto: 's1', registro: con(1, 3) });
    const { servidor: despues, envios, gana } = presentarse(antes, TRES);
    expect(despues).toEqual({ ...antes, mandato: 4, voto: 's2', papel: 'candidato', votos: ['s2'] });
    expect(envios).toEqual([
      { a: 's1', carga: { tipo: 'pide-voto', mandato: 4, ultimaPosicion: 2, ultimoMandato: 3 } },
      { a: 's3', carga: { tipo: 'pide-voto', mandato: 4, ultimaPosicion: 2, ultimoMandato: 3 } },
    ]);
    expect(gana).toBe(false);
  });

  it('con el registro vacío dice que acaba en 0', () => {
    expect(presentarse(servidor('s2'), TRES).envios[0]?.carga).toEqual(pideVoto(1));
  });

  it('un candidato que repite empieza con un solo voto', () => {
    const antes = servidor('s2', { mandato: 1, papel: 'candidato', votos: ['s1', 's2'], voto: 's2' });
    expect(presentarse(antes, CINCO).servidor.votos).toEqual(['s2']);
  });

  it('con un grupo de uno gana solo, y con tres también si no se espera a la mayoría', () => {
    const suelto = presentarse(servidor('s1'), { grupo: ['s1'], quitadas: [] });
    expect(suelto).toMatchObject({ gana: true, envios: [], servidor: { papel: 'lider', cuentas: [] } });
    const conPrisa = presentarse(servidor('s1'), sin('esperar-a-la-mayoria'));
    expect(conPrisa).toMatchObject({ gana: true, envios: [], servidor: { papel: 'lider', votos: [] } });
    expect(presentarse(servidor('s1'), sin('esperar-a-la-mayoria', CINCO)).gana).toBe(false);
  });
});

describe('una petición de voto', () => {
  it('se concede si no ha votado y el registro de quien la pide está al día', () => {
    const {
      servidor: despues,
      envios,
      efecto,
      deja,
      rearma,
    } = atender(servidor('s2', { mandato: 2 }), 's1', pideVoto(2), TRES);
    expect(despues.voto).toBe('s1');
    expect(envios).toEqual([{ a: 's1', carga: { tipo: 'voto', mandato: 2, concedido: true } }]);
    expect(efecto).toEqual({ tipo: 'vota', por: 's1' });
    expect(deja).toBeNull();
    expect(rearma).toBe(true);
  });

  it('se vuelve a conceder al mismo, por si la respuesta se perdió', () => {
    const votante = servidor('s2', { mandato: 2, voto: 's1' });
    expect(atender(votante, 's1', pideVoto(2), TRES).efecto.tipo).toBe('vota');
  });

  it('se niega si en ese mandato ya votó a otro, y su plazo sigue corriendo', () => {
    const votante = servidor('s2', { mandato: 2, voto: 's3' });
    const { servidor: despues, envios, efecto, rearma } = atender(votante, 's1', pideVoto(2), TRES);
    expect(despues).toBe(votante);
    expect(envios).toEqual([{ a: 's1', carga: { tipo: 'voto', mandato: 2, concedido: false } }]);
    expect(efecto).toEqual({ tipo: 'niega-el-voto', a: 's1', motivo: 'ya-ha-votado', votado: 's3' });
    expect(rearma).toBe(false);
  });

  it('sin la regla de un voto por mandato, vota a los dos', () => {
    const votante = servidor('s2', { mandato: 2, voto: 's3' });
    expect(atender(votante, 's1', pideVoto(2), sin('un-voto-por-mandato')).servidor.voto).toBe('s1');
  });

  it('se niega si es de un mandato que ya pasó, y dice cuál es el suyo', () => {
    const votante = servidor('s2', { mandato: 5 });
    const { envios, efecto } = atender(votante, 's1', pideVoto(4), TRES);
    expect(envios).toEqual([{ a: 's1', carga: { tipo: 'voto', mandato: 5, concedido: false } }]);
    expect(efecto).toEqual({ tipo: 'niega-el-voto', a: 's1', motivo: 'mandato-viejo', votado: null });
  });

  it('con un mandato mayor, primero se pone al día y después decide', () => {
    const jefe = lider(TRES, 2, con(1, 2));
    const { servidor: despues, efecto, deja, rearma } = atender(jefe, 's2', pideVoto(3), TRES);
    expect(despues).toMatchObject({ papel: 'seguidor', mandato: 3, voto: null, cuentas: [] });
    expect(efecto).toMatchObject({ tipo: 'niega-el-voto', motivo: 'registro-atrasado', votado: null });
    expect(deja).toBe('lider');
    expect(rearma).toBe(true);
  });

  it('un seguidor que sube de mandato sin votar no vuelve a poner en marcha su plazo', () => {
    const { rearma, deja } = atender(servidor('s2', { registro: con(1) }), 's1', pideVoto(3), TRES);
    expect(deja).toBe('seguidor');
    expect(rearma).toBe(false);
  });

  it.each([
    ['más corto con el mismo mandato', con(1, 2, 2), con(1, 2), false],
    ['igual', con(1, 2), con(1, 2), true],
    ['más largo con el mismo mandato', con(1, 2), con(1, 2, 2), true],
    ['más corto y de un mandato mayor', con(1, 1, 1), con(1, 2), true],
    ['más largo y de un mandato menor', con(1, 2), con(1, 1, 1), false],
    ['vacío frente a uno vacío', con(), con(), true],
  ])('registro %s que el de quien vota', (_, suyo, delOtro, vota) => {
    const { efecto } = atender(
      servidor('s2', { mandato: 5, registro: suyo }),
      's1',
      pideVoto(5, delOtro),
      TRES,
    );
    expect(efecto.tipo).toBe(vota ? 'vota' : 'niega-el-voto');
  });

  it('sin comparar registros, vota también al que va por detrás', () => {
    const votante = servidor('s2', { mandato: 5, registro: con(1, 2) });
    expect(atender(votante, 's1', pideVoto(5), sin('votar-al-que-esta-al-dia')).efecto.tipo).toBe('vota');
  });
});

describe('un voto', () => {
  const candidato = servidor('s1', {
    mandato: 2,
    voto: 's1',
    papel: 'candidato',
    votos: ['s1'],
    registro: con(1, 1),
  });
  const voto = (mandato: number, concedido: boolean): Carga => ({ tipo: 'voto', mandato, concedido });

  it('con el que hace falta, gana y empieza a llevar la cuenta de los demás', () => {
    const { servidor: despues, efecto, envios, rearma } = atender(candidato, 's3', voto(2, true), TRES);
    expect(despues).toMatchObject({
      papel: 'lider',
      votos: [],
      cuentas: [
        { id: 's2', siguiente: 3, coincide: 0 },
        { id: 's3', siguiente: 3, coincide: 0 },
      ],
    });
    expect(efecto).toEqual({ tipo: 'cuenta-un-voto', de: 's3', votos: 2, necesita: 2, gana: true });
    expect({ envios, rearma }).toEqual({ envios: [], rearma: false });
  });

  it('si faltan, lo apunta y sigue esperando', () => {
    const { servidor: despues, efecto } = atender(candidato, 's5', voto(2, true), CINCO);
    expect(despues).toMatchObject({ papel: 'candidato', votos: ['s1', 's5'] });
    expect(efecto).toEqual({ tipo: 'cuenta-un-voto', de: 's5', votos: 2, necesita: 3, gana: false });
    const dos = atender(despues, 's2', voto(2, true), CINCO);
    expect(dos.efecto).toMatchObject({ votos: 3, gana: true });
  });

  it('el mismo voto no cuenta dos veces', () => {
    const { servidor: uno } = atender(candidato, 's5', voto(2, true), CINCO);
    const { servidor: dos, efecto } = atender(uno, 's5', voto(2, true), CINCO);
    expect(dos).toBe(uno);
    expect(efecto).toEqual({ tipo: 'llega-tarde', de: 's5' });
  });

  it('una negativa, un voto de otro mandato o un voto a quien ya no es candidato no suman', () => {
    expect(atender(candidato, 's2', voto(2, false), TRES)).toMatchObject({
      servidor: candidato,
      efecto: { tipo: 'recibe-una-negativa', de: 's2' },
    });
    expect(atender(candidato, 's2', voto(1, true), TRES).efecto.tipo).toBe('llega-tarde');
    const seguidor: Servidor = { ...candidato, papel: 'seguidor', votos: [] };
    expect(atender(seguidor, 's2', voto(2, true), TRES)).toMatchObject({
      servidor: seguidor,
      efecto: { tipo: 'llega-tarde' },
    });
  });

  it('una negativa con un mandato mayor le hace retirarse', () => {
    const { servidor: despues, deja } = atender(candidato, 's2', voto(7, false), TRES);
    expect(despues).toMatchObject({ papel: 'seguidor', mandato: 7, voto: null, votos: [] });
    expect(deja).toBe('candidato');
  });
});

describe('unas entradas', () => {
  it('se añaden detrás si lo anterior casa', () => {
    const seguidor = servidor('s2', { mandato: 2, registro: con(1) });
    const {
      servidor: despues,
      envios,
      efecto,
      rearma,
    } = atender(seguidor, 's1', entradas(2, 1, 1, con(1, 2, 2).slice(1)), TRES);
    expect(despues.registro).toEqual(con(1, 2, 2));
    expect(envios).toEqual([{ a: 's1', carga: { tipo: 'acuse', mandato: 2, aceptadas: true, posicion: 3 } }]);
    expect(efecto).toEqual({
      tipo: 'guarda',
      lider: 's1',
      desde: 2,
      borradas: [],
      nuevas: con(1, 2, 2).slice(1),
      aplicadas: [],
    });
    expect(rearma).toBe(true);
  });

  it('un latido no cambia nada y contesta hasta dónde coinciden', () => {
    const seguidor = servidor('s2', { mandato: 2, registro: con(1, 2, 2) });
    const { servidor: despues, envios, rearma } = atender(seguidor, 's1', entradas(2, 2, 2), TRES);
    expect(despues).toBe(seguidor);
    expect(envios[0]?.carga).toMatchObject({ aceptadas: true, posicion: 2 });
    expect(rearma).toBe(true);
  });

  it('si ya las tiene, ni borra ni repite, aunque detrás tenga más', () => {
    const seguidor = servidor('s2', { mandato: 2, registro: con(1, 2, 2, 2) });
    const { servidor: despues, efecto } = atender(
      seguidor,
      's1',
      entradas(2, 1, 1, con(1, 2).slice(1)),
      TRES,
    );
    expect(despues).toBe(seguidor);
    expect(efecto).toMatchObject({ borradas: [], nuevas: [] });
  });

  it('borra desde la primera que choca, y no lo que iba bien', () => {
    const seguidor = servidor('s2', { mandato: 4, registro: con(1, 2, 3, 3) });
    const { servidor: despues, efecto } = atender(
      seguidor,
      's1',
      entradas(4, 1, 1, con(1, 2, 4).slice(1)),
      TRES,
    );
    expect(despues.registro).toEqual(con(1, 2, 4));
    expect(efecto).toMatchObject({ borradas: con(1, 2, 3, 3).slice(2), nuevas: con(1, 2, 4).slice(2) });
  });

  it('sin borrar lo que choca, lo viejo se queda y solo se añade lo que cabe detrás', () => {
    const seguidor = servidor('s2', { mandato: 4, registro: con(1, 3) });
    const { servidor: despues, efecto } = atender(
      seguidor,
      's1',
      entradas(4, 1, 1, con(1, 4, 4).slice(1)),
      sin('borrar-lo-que-choca'),
    );
    expect(despues.registro).toEqual([...con(1, 3), ...con(1, 4, 4).slice(2)]);
    expect(efecto).toMatchObject({ borradas: [], nuevas: con(1, 4, 4).slice(2) });
    const normal = atender(
      servidor('s2', { mandato: 4, registro: con(1) }),
      's1',
      entradas(4, 1, 1, con(1, 4).slice(1)),
      sin('borrar-lo-que-choca'),
    );
    expect(normal.servidor.registro).toEqual(con(1, 4));
  });

  it.each([
    ['le falta la anterior', con(1), 3, 2, null],
    ['tiene otra en su lugar', con(1, 1), 2, 3, 1],
  ])('las rechaza si %s', (_, registro, posicion, pedido, tiene) => {
    const seguidor = servidor('s2', { mandato: 3, registro });
    const {
      servidor: despues,
      envios,
      efecto,
      rearma,
    } = atender(seguidor, 's1', entradas(3, posicion, pedido, con(3)), TRES);
    expect(despues).toBe(seguidor);
    expect(envios).toEqual([{ a: 's1', carga: { tipo: 'acuse', mandato: 3, aceptadas: false, posicion } }]);
    expect(efecto).toEqual({ tipo: 'no-casa', lider: 's1', posicion, pedido, tiene });
    expect(rearma).toBe(true);
  });

  it('sin comprobar la anterior, las escribe a continuación de lo que haya', () => {
    const seguidor = servidor('s2', { mandato: 3, registro: con(1) });
    const { servidor: despues } = atender(
      seguidor,
      's1',
      entradas(3, 3, 3, con(3)),
      sin('comprobar-la-anterior'),
    );
    expect(despues.registro).toEqual([...con(1), ...con(3)]);
  });

  it('rechaza a un líder de un mandato que ya pasó', () => {
    const seguidor = servidor('s2', { mandato: 5, registro: con(1) });
    const {
      servidor: despues,
      envios,
      efecto,
      rearma,
    } = atender(seguidor, 's1', entradas(4, 1, 1, con(4)), TRES);
    expect(despues).toBe(seguidor);
    expect(envios).toEqual([
      { a: 's1', carga: { tipo: 'acuse', mandato: 5, aceptadas: false, posicion: 1 } },
    ]);
    expect(efecto).toEqual({ tipo: 'rechaza-al-lider-viejo', lider: 's1', mandato: 4 });
    expect(rearma).toBe(false);
    const creido = atender(seguidor, 's1', entradas(4, 1, 1, con(4)), sin('rechazar-al-lider-viejo'));
    expect(creido.servidor).toMatchObject({ mandato: 5, registro: [...con(1), ...con(4)] });
  });

  it('un candidato que las recibe de su mandato reconoce al que ha ganado', () => {
    const candidato = servidor('s2', { mandato: 3, papel: 'candidato', votos: ['s2'], voto: 's2' });
    const { servidor: despues, deja } = atender(candidato, 's1', entradas(3, 0, 0), TRES);
    expect(despues).toMatchObject({ papel: 'seguidor', votos: [], voto: 's2', mandato: 3 });
    expect(deja).toBe('candidato');
    const seguidor = servidor('s2', { mandato: 3 });
    expect(atender(seguidor, 's1', entradas(3, 0, 0), TRES).deja).toBeNull();
  });

  it('aplica lo confirmado, pero nunca más allá de lo que trae el mensaje', () => {
    const seguidor = servidor('s2', { mandato: 2, registro: con(1, 1, 2) });
    const { servidor: despues, efecto } = atender(seguidor, 's1', entradas(2, 2, 1, [], 3), TRES);
    expect(despues).toMatchObject({ confirmado: 2, letrero: [11, 12] });
    expect(efecto).toMatchObject({ aplicadas: con(1, 1) });
    const otraVez = atender(despues, 's1', entradas(2, 3, 2, [], 3), TRES);
    expect(otraVez.servidor).toMatchObject({ confirmado: 3, letrero: [11, 12, 23] });
    expect(otraVez.efecto).toMatchObject({ aplicadas: con(1, 1, 2).slice(2) });
  });
});

describe('lo que manda un líder', () => {
  it('es todo lo que cree que le falta a cada uno', () => {
    const jefe: Servidor = {
      ...lider(TRES, 3, con(1, 2, 3)),
      confirmado: 1,
      cuentas: [
        { id: 's2', siguiente: 2, coincide: 1 },
        { id: 's3', siguiente: 4, coincide: 3 },
      ],
    };
    expect(entradasPara(jefe, 's2')).toEqual({ a: 's2', carga: entradas(3, 1, 1, con(1, 2, 3).slice(1), 1) });
    expect(entradasPara(jefe, 's3')).toEqual({ a: 's3', carga: entradas(3, 3, 3, [], 1) });
    expect(entradasPara(jefe, 's1')).toBeNull();
    expect(entradasParaTodos(jefe).map(({ a }) => a)).toEqual(['s2', 's3']);
    expect(entradasParaTodos(servidor('s2'))).toEqual([]);
  });

  it('apunta las órdenes con su mandato y no las confirma él solo', () => {
    const jefe = lider(TRES, 3, con(1));
    const { servidor: despues, aplicadas } = apuntar(jefe, 40, TRES);
    expect(despues.registro).toEqual([...con(1), { mandato: 3, orden: 40 }]);
    expect(despues.confirmado).toBe(0);
    expect(aplicadas).toEqual([]);
    expect(apuntar(jefe, 40, sin('esperar-a-la-mayoria')).servidor.letrero).toEqual([11, 40]);
  });
});

describe('un acuse', () => {
  const acuse = (mandato: number, aceptadas: boolean, posicion: number): Carga => ({
    tipo: 'acuse',
    mandato,
    aceptadas,
    posicion,
  });

  it('confirma en cuanto la mayoría tiene algo de su mandato, y con ello lo de antes', () => {
    const jefe = lider(CINCO, 3, con(1, 3));
    const uno = atender(jefe, 's2', acuse(3, true, 2), CINCO);
    expect(uno.servidor.confirmado).toBe(0);
    expect(uno.efecto).toEqual({
      tipo: 'sabe-que-coincide',
      con: 's2',
      posicion: 2,
      avanza: true,
      aplicadas: [],
    });
    const dos = atender(uno.servidor, 's4', acuse(3, true, 2), CINCO);
    expect(dos.servidor).toMatchObject({ confirmado: 2, letrero: [11, 32] });
    expect(dos.efecto).toMatchObject({ aplicadas: con(1, 3) });
    expect(dos.envios).toEqual([]);
    expect(dos.rearma).toBe(false);
  });

  it('no confirma por recuento lo de otro mandato, salvo que se quite la regla', () => {
    const jefe = lider(TRES, 4, con(1, 2));
    expect(atender(jefe, 's2', acuse(4, true, 2), TRES).servidor.confirmado).toBe(0);
    const contando = atender(jefe, 's2', acuse(4, true, 2), sin('contar-solo-lo-de-su-mandato'));
    expect(contando.servidor.confirmado).toBe(2);
  });

  it('confirma la posición más alta que tenga la mayoría, no la última de su registro', () => {
    const jefe = lider(TRES, 1, con(1, 1, 1));
    expect(atender(jefe, 's2', acuse(1, true, 2), TRES).servidor.confirmado).toBe(2);
  });

  it('si no casa, retrocede una posición y lo vuelve a mandar', () => {
    const jefe = lider(TRES, 3, con(1, 2, 3));
    const { servidor: despues, envios, efecto } = atender(jefe, 's2', acuse(3, false, 3), TRES);
    expect(despues.cuentas).toEqual([
      { id: 's2', siguiente: 3, coincide: 0 },
      { id: 's3', siguiente: 4, coincide: 0 },
    ]);
    expect(efecto).toEqual({ tipo: 'retrocede', con: 's2', siguiente: 3 });
    expect(envios).toEqual([{ a: 's2', carga: entradas(3, 2, 2, con(1, 2, 3).slice(2)) }]);
  });

  it('un rechazo atrasado no le hace olvidar lo que ya sabe', () => {
    const jefe: Servidor = {
      ...lider(TRES, 3, con(1, 2, 3)),
      cuentas: [{ id: 's2', siguiente: 4, coincide: 3 }],
    };
    for (const posicion of [1, 2, 3]) {
      const { servidor: despues, envios, efecto } = atender(jefe, 's2', acuse(3, false, posicion), TRES);
      expect(despues).toBe(jefe);
      expect(envios).toEqual([]);
      expect(efecto).toEqual({ tipo: 'desoye-el-rechazo', con: 's2', coincide: 3, siguiente: 4 });
    }
  });

  it('ni le hace retroceder dos veces por lo mismo', () => {
    const jefe = lider(TRES, 3, con(1, 2, 3));
    const { servidor: despues } = atender(jefe, 's2', acuse(3, false, 3), TRES);
    const otraVez = atender(despues, 's2', acuse(3, false, 3), TRES);
    expect(otraVez.servidor).toBe(despues);
    expect(otraVez.envios).toEqual([]);
    expect(otraVez.efecto).toEqual({ tipo: 'desoye-el-rechazo', con: 's2', coincide: null, siguiente: 3 });
  });

  it('un acuse repetido o más corto no cambia la cuenta', () => {
    const jefe: Servidor = {
      ...lider(TRES, 3, con(1, 2, 3)),
      confirmado: 3,
      cuentas: [{ id: 's2', siguiente: 4, coincide: 3 }],
    };
    const { servidor: despues, efecto } = atender(jefe, 's2', acuse(3, true, 1), TRES);
    expect(despues).toBe(jefe);
    expect(efecto).toMatchObject({ posicion: 3, avanza: false, aplicadas: [] });
  });

  it('los de otro mandato o para quien ya no manda se ignoran, y uno mayor le quita el mando', () => {
    const jefe = lider(TRES, 3, con(1));
    expect(atender(jefe, 's2', acuse(2, true, 1), TRES)).toMatchObject({
      servidor: jefe,
      efecto: { tipo: 'llega-tarde', de: 's2' },
      rearma: false,
    });
    const seguidor = servidor('s1', { mandato: 3 });
    expect(atender(seguidor, 's2', acuse(3, true, 1), TRES).efecto.tipo).toBe('llega-tarde');
    const { servidor: despues, deja, rearma } = atender(jefe, 's2', acuse(6, false, 1), TRES);
    expect(despues).toMatchObject({ papel: 'seguidor', mandato: 6, cuentas: [] });
    expect({ deja, rearma }).toEqual({ deja: 'lider', rearma: true });
  });
});

describe('apagarse y volver', () => {
  const jefe: Servidor = { ...lider(TRES, 3, con(1, 3)), confirmado: 2, letrero: [11, 32], plazos: 4 };

  it('pierde la memoria y conserva el disco', () => {
    const apagado = apagar(jefe, -1);
    expect(apagado).toEqual({
      ...servidorNuevo('s1', -1),
      encendido: false,
      mandato: 3,
      voto: 's1',
      registro: con(1, 3),
      plazos: 4,
    });
    expect(encender(apagado, false, TRES)).toEqual({ ...apagado, encendido: true });
  });

  it('con el disco vacío no recuerda nada', () => {
    expect(encender(apagar(jefe, -1), true, TRES)).toMatchObject({ mandato: 0, voto: null, registro: [] });
  });

  it('si no guardaba el voto o el registro, olvida solo eso', () => {
    const apagado = apagar(jefe, -1);
    expect(encender(apagado, false, sin('guardar-el-voto'))).toMatchObject({
      mandato: 0,
      voto: null,
      registro: con(1, 3),
    });
    expect(encender(apagado, false, sin('guardar-el-registro'))).toMatchObject({
      mandato: 3,
      voto: 's1',
      registro: [],
    });
  });
});
