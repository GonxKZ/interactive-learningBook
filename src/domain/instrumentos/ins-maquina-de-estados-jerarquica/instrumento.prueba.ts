import { describe, expect, it } from 'vitest';
import { contestar, estadosDeEscena } from './_pruebas/escena.ts';
import { mesaDeMaquinas } from './instrumento.ts';
import { hojaActiva, reducir, type Estado } from './simulacion.ts';

const { motor } = mesaDeMaquinas;

const enElPaso = (escena: string, historia: 0 | 1, paso: number): Estado => {
  const estado = estadosDeEscena(escena)[historia].at(paso);
  if (estado === undefined) throw new Error(`«${escena}» no llega al paso ${paso}`);
  return estado;
};
const final = (escena: string, historia: 0 | 1): Estado => enElPaso(escena, historia, -1);
const leer = (estado: Estado, id: string) => {
  const pieza = motor.examinar(estado, id);
  return pieza === null ? null : [pieza.nombre, pieza.valor, pieza.explicacion];
};
const cifras = (estado: Estado, id: string) => motor.examinar(estado, id)?.cifras?.map(({ valor }) => valor);

/** Lo que el capítulo afirma al lado de cada escena. */
describe('las escenas cuentan lo que dice el capítulo', () => {
  it('las dos versiones del semáforo acaban en verde, con 5 transiciones escritas y con 7', () => {
    expect([0, 1].map((i) => hojaActiva(final('averia', i === 0 ? 0 : 1)))).toEqual(['verde', 'verde']);
    expect(cifras(final('averia', 0), 'maquina')).toEqual(['5', '7']);
    expect(cifras(final('averia', 1), 'maquina')).toEqual(['7', '7']);
  });

  it('con el modo de noche son 7 y 12', () => {
    expect(cifras(final('noche', 0), 'maquina')).toEqual(['7', '12']);
    expect(cifras(final('noche', 1), 'maquina')).toEqual(['12', '12']);
  });

  it('la avería de noche la trata «encendido»', () => {
    expect(final('noche', 0).atendidos.map(({ por }) => por)).toEqual([
      'funcionando',
      'encendido',
      'averiado',
    ]);
    expect(final('noche', 1).atendidos.map(({ por }) => por)).toEqual(['verde', 'noche', 'averiado']);
  });

  it('en la libre se pasa por ámbar y se acaba en rojo', () => {
    expect(final('libre', 0).activos).toEqual(['funcionando', 'rojo']);
  });
});

describe('las preguntas de las escenas', () => {
  it('las dos acaban en verde, y contestaría otra cosa si no', () => {
    const [una, otra] = [final('averia', 0), final('averia', 1)];
    const { opcion, explicacion } = contestar('averia', una, otra);
    expect(opcion).toBe('Sí, en verde');
    expect(explicacion).toBe(
      'La primera acaba en «verde» y la segunda, en «verde». Una tiene 5 transiciones escritas y la otra, 7, porque sin estados dentro de otros la avería hay que escribirla en cada luz.',
    );
    const rojo = final('libre', 0);
    expect(contestar('averia', rojo, rojo).opcion).toBe('Sí, en rojo');
    expect(contestar('averia', una, rojo).opcion).toBe('No');
  });

  it('de noche se hace cargo el de fuera, y contestaría otra cosa si no', () => {
    const fin = final('noche', 0);
    const { opcion, explicacion } = contestar('noche', fin, fin);
    expect(opcion).toBe('Encendido');
    expect(explicacion).toMatch(
      /Son 7 transiciones escritas, y sin estados dentro de otros harían falta 12\.$/u,
    );
    const con = (por: string | null): Estado => ({ ...fin, atendidos: [{ evento: 'avería', por }] });
    expect(
      ['noche', 'funcionando', null].map((por) => contestar('noche', con(por), con(por)).opcion),
    ).toEqual(['Noche', 'Funcionando', 'Nadie']);
    const sinAveria = { ...fin, atendidos: [] };
    expect(contestar('noche', sinAveria, sinAveria).opcion).toBe('Nadie');
  });
});

describe('lo que se lee al señalar cada pieza', () => {
  const inicio = enElPaso('noche', 0, 0);

  it('las piezas de primer nivel', () => {
    expect(motor.piezas(inicio)).toEqual(['maquina', 'cola', 'estado-encendido', 'estado-averiado']);
    expect(motor.examinar(inicio, 'otra')).toBeNull();
    expect(motor.examinar(inicio, 'estado-lluvia')).toBeNull();
    expect(motor.examinar(inicio, 'encendido')).toBeNull();
  });

  it('la máquina', () => {
    expect(leer(inicio, 'maquina')).toEqual([
      'La máquina',
      'está en «encendido», «funcionando» y «verde»',
      'Sin estados dentro de otros harían falta 12 transiciones escritas para que hiciera lo mismo.',
    ]);
    expect(leer(enElPaso('noche', 1, 0), 'maquina')).toEqual([
      'La máquina',
      'está en «verde»',
      'Tiene escritas las mismas transiciones que tendría sin estados dentro de otros.',
    ]);
    expect(leer(enElPaso('averia', 0, 5), 'maquina')?.[1]).toBe('entre un estado y otro');
    expect(leer(enElPaso('averia', 0, 0), 'maquina')?.[1]).toBe('está en «funcionando» y «verde»');
  });

  it('la cola', () => {
    expect(leer(inicio, 'cola')).toEqual([
      'La cola de eventos',
      '«anochece», «avería», «reparado»',
      'Todavía no se ha atendido ninguno.',
    ]);
    expect(leer(enElPaso('noche', 0, 1), 'cola')).toEqual([
      'La cola de eventos',
      '«avería», «reparado»',
      'Hasta que no se acabe con «anochece» no se saca otro.',
    ]);
    expect(leer(final('noche', 0), 'cola')).toEqual([
      'La cola de eventos',
      'vacía',
      'Del último, «reparado», se ha hecho cargo «averiado».',
    ]);
    expect(leer(enElPaso('averia', 0, 8), 'cola')?.[2]).toBe('El último, «tiempo», no lo ha querido nadie.');
    expect(cifras(inicio, 'cola')).toEqual(['8']);
  });

  it('un evento dice en qué ha quedado', () => {
    expect(motor.examinar(inicio, 'cola')?.partes).toEqual(['evento-1', 'evento-2', 'evento-3']);
    expect(leer(inicio, 'evento-2')).toEqual([
      'Evento 2: «avería»',
      'espera en la cola',
      'No se saca de la cola hasta que se haya acabado con los de antes.',
    ]);
    expect(leer(enElPaso('noche', 0, 1), 'evento-1')?.[1]).toBe('se está preguntando por él');
    expect(leer(final('noche', 0), 'evento-2')).toEqual([
      'Evento 2: «avería»',
      'lo trató «encendido»',
      'Fue el primero, de dentro afuera, que lo tenía escrito.',
    ]);
    expect(leer(final('averia', 0), 'evento-2')?.[1]).toBe('olvidado');
    expect(leer(inicio, 'evento-4')).toBeNull();
    expect(leer(inicio, 'evento-0')).toBeNull();
  });

  it('una transición dice de dónde se sale y dónde se entra', () => {
    const [verde, noche] = [inicio, final('noche', 0)];
    expect(leer(verde, 'estado-encendido/transicion-1')).toEqual([
      'Con «avería»',
      'se pasa a «averiado»',
      'Estando en «verde», se sale de «verde», «funcionando» y «encendido» y se entra en «averiado», en ese orden.',
    ]);
    expect(leer(verde, 'estado-averiado/transicion-1')?.[2]).toBe(
      'Estando en «averiado», se sale de «averiado» y se entra en «encendido», «funcionando» y «rojo», en ese orden.',
    );
    expect(leer(noche, 'estado-verde/transicion-1')?.[1]).toBe('se pasa a «ámbar»');
    for (const id of [
      'estado-verde/transicion-2',
      'estado-verde/transicion-0',
      'estado-verde/otra',
      'estado-lluvia/transicion-1',
    ]) {
      expect(leer(verde, id)).toBeNull();
    }
  });

  it('una transición de un estado a sí mismo no mueve nada', () => {
    const { estado } = reducir(
      motor.iniciar({
        maquina: {
          inicial: 'a',
          estados: [{ id: 'a', nombre: 'a', madre: null, inicial: null }],
          transiciones: [{ desde: 'a', evento: 'x', hacia: 'a' }],
        },
        llegan: [],
      }),
      { tipo: 'seguir' },
    );
    expect(leer(estado, 'estado-a/transicion-1')?.[2]).toBe('Estando en «a», no se mueve de donde está.');
  });

  it('un estado que contiene a otros', () => {
    expect(leer(inicio, 'estado-funcionando')).toEqual([
      'Estado «funcionando»',
      'activo',
      'Tiene escrito qué hacer con «anochece». Lo demás lo pasa a «encendido», que lo contiene. Al llegar a él se empieza por «rojo».',
    ]);
    const pieza = motor.examinar(inicio, 'estado-funcionando');
    expect(pieza?.padre).toBe('estado-encendido');
    expect(pieza?.partes).toEqual([
      'estado-funcionando/transicion-1',
      'estado-verde',
      'estado-ambar',
      'estado-rojo',
    ]);
    expect(pieza?.termino).toBe('maquina-de-estados-jerarquica');
    expect(pieza?.relaciones).toEqual([
      { tipo: 'precede', hacia: 'estado-noche', explicacion: 'Con «anochece» se pasa a «noche».' },
    ]);
  });

  it('uno que no contiene a ninguno, y uno que no contiene nadie', () => {
    expect(leer(inicio, 'estado-noche')).toEqual([
      'Estado «noche»',
      'no activo',
      'Tiene escrito qué hacer con «amanece». Lo demás lo pasa a «encendido», que lo contiene.',
    ]);
    expect(motor.examinar(inicio, 'estado-noche')?.termino).toBe('maquina-de-estados');
    expect(leer(inicio, 'estado-averiado')?.[2]).toBe(
      'Tiene escrito qué hacer con «reparado». Lo demás se olvida, porque no lo contiene nadie.',
    );
    expect(motor.examinar(inicio, 'estado-averiado')?.padre).toBeNull();
    expect(leer(enElPaso('noche', 0, 1), 'estado-verde')?.[1]).toBe('le preguntan por «anochece»');
  });

  it('uno que no hace nada y uno que hace varias cosas', () => {
    const maquina = {
      ...inicio.maquina,
      transiciones: [
        { desde: 'noche', evento: 'a', hacia: 'noche' },
        { desde: 'noche', evento: 'b', hacia: 'noche' },
        { desde: 'noche', evento: 'c', hacia: 'noche' },
      ],
    };
    expect(leer({ ...inicio, maquina }, 'estado-noche')?.[2]).toMatch(
      /^Tiene escrito qué hacer con «a», «b» y «c»\. /u,
    );
    expect(leer({ ...inicio, maquina }, 'estado-rojo')?.[2]).toMatch(
      /^No tiene escrita ninguna transición\. /u,
    );
  });
});

describe('lo que nunca puede dejar de ser verdad', () => {
  const [unaHoja, nadaAMedias] = motor.invariantes;
  const inicio = enElPaso('averia', 0, 0);

  it('se puede incumplir, y solo se exige lo primero entre evento y evento', () => {
    expect(unaHoja?.nombre).toMatch(/un solo estado de los de más adentro$/u);
    expect(nadaAMedias?.nombre).toMatch(/^ningún evento se queda a medias/u);
    expect(unaHoja?.seCumple(inicio)).toBe(true);
    expect(unaHoja?.seCumple({ ...inicio, activos: ['funcionando'] })).toBe(false);
    expect(unaHoja?.seCumple({ ...inicio, activos: ['verde'] })).toBe(false);
    expect(unaHoja?.seCumple({ ...inicio, activos: ['funcionando', 'rojo', 'verde'] })).toBe(false);
    expect(unaHoja?.exigible?.(inicio)).toBe(true);
    expect(unaHoja?.exigible?.(enElPaso('averia', 0, 1))).toBe(false);
    expect(nadaAMedias?.seCumple(inicio)).toBe(true);
    expect(nadaAMedias?.seCumple({ ...inicio, recibidos: 9 })).toBe(false);
  });

  it('un evento que se está tratando cuenta como uno', () => {
    for (const estado of estadosDeEscena('noche')[0]) expect(nadaAMedias?.seCumple(estado)).toBe(true);
    const { estado } = reducir(enElPaso('averia', 0, 1), { tipo: 'mandar', evento: 'tiempo' });
    expect(nadaAMedias?.seCumple(estado)).toBe(true);
  });
});
