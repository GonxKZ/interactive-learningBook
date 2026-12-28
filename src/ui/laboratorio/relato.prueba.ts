import { describe, expect, it } from 'vitest';
import { crearReproductor } from '#aplicacion/laboratorio/reproductor.ts';
import { mesaDeMuestra } from './_muestra/ins-muestra/mesa.ts';
import {
  ajustesEn,
  lasOpcionesMasLargas,
  losQueMasOcupan,
  momentoMasLargo,
  opcionesConOtroAjuste,
  opcionesDeDespues,
  opcionesPorGuardar,
  relatosDe,
} from './relato.ts';
import type { Relato } from './relato.ts';
import type { Ajuste } from './vista.ts';

const reproductor = crearReproductor(mesaDeMuestra);
const historias = (escena: string) =>
  reproductor
    .abrir(escena, { apuesta: 'pasada' })
    .pistas.map((pista) => relatosDe(mesaDeMuestra.motor, {}, pista));

describe('lo que se lee en cada paso', () => {
  it('va de antes de empezar al último, con lo que se puede elegir en cada uno', () => {
    const [suya = []] = historias('elige-el-orden');
    expect(suya).toHaveLength(7);
    expect(suya[0]).toEqual({
      texto: 'Todavía no ha ocurrido nada.',
      cierre: null,
      posibles: ['El hilo 1 lee la cuenta', 'El hilo 2 lee la cuenta'],
    });
    expect(suya.at(-1)).toMatchObject({ cierre: 'terminada', posibles: [] });
    expect(suya.slice(0, -1).every(({ cierre }) => cierre === null)).toBe(true);
  });

  it('no dice cómo acaba una historia que aún se está calculando', () => {
    const [pista] = reproductor.abrir('elige-el-orden').pistas;
    if (pista === undefined) throw new Error('Falta la historia');
    const relatos = relatosDe(mesaDeMuestra.motor, {}, { ...pista, cierre: 'calculando' });
    expect(relatos.every(({ cierre }) => cierre === null)).toBe(true);
  });

  it('lo que añade el dibujo se suma a lo del motor, sin repetirlo', () => {
    const [pista] = reproductor.abrir('elige-el-orden').pistas;
    if (pista === undefined) throw new Error('Falta la historia');
    const [primero] = relatosDe(mesaDeMuestra.motor, { acciones: () => [1, 0] }, pista);
    expect(primero?.posibles).toHaveLength(2);
  });
});

const relato = (texto: string, posibles: readonly string[] = []): Relato => ({
  texto,
  cierre: null,
  posibles,
});

describe('los que más ocupan', () => {
  it('van primero, sin repetir, y una casilla cuenta como un renglón entero', () => {
    const [corto, largo, conCasillas] = [relato('a'), relato('a'.repeat(100)), relato('a', ['b', 'c'])];
    expect(losQueMasOcupan([corto, largo, corto, conCasillas])).toEqual([conCasillas, largo, corto]);
  });

  it('no son más de veinticuatro, por larga que sea la historia', () => {
    const muchos = Array.from({ length: 200 }, (_, paso) => relato('a'.repeat(paso)));
    const elegidos = losQueMasOcupan(muchos);
    expect(elegidos).toHaveLength(24);
    expect(elegidos[0]?.texto).toHaveLength(199);
  });
});

describe('las opciones más largas', () => {
  it('van sin repetir y con la más larga delante', () => {
    expect(lasOpcionesMasLargas(['va', 'espera', 'espera', 'despierta'])).toEqual([
      'despierta',
      'espera',
      'va',
    ]);
  });

  it('no son más de veinticuatro, por muchas que ofrezca la historia', () => {
    const muchas = Array.from({ length: 200 }, (_, cual) => 'a'.repeat(cual + 1));
    const elegidas = lasOpcionesMasLargas(muchas);
    expect(elegidas).toHaveLength(24);
    expect(elegidas[0]).toHaveLength(200);
  });
});

describe('lo que se puede elegir al cambiar un ajuste', () => {
  type Configuracion = Parameters<typeof mesaDeMuestra.motor.iniciar>[0];
  const cerrojo: Ajuste<Configuracion> = {
    clase: 'activar',
    id: 'cerrojo',
    rotulo: 'Con cerrojo',
    leer: ({ conCerrojo }) => conCerrojo,
    poner: (configuracion, conCerrojo) => ({ ...configuracion, conCerrojo }),
  };
  const con = (ajustes: readonly Ajuste<Configuracion>[]): readonly string[] =>
    opcionesConOtroAjuste(mesaDeMuestra.motor, { ajustes }, { conCerrojo: false });
  const COGER = ['El hilo 1 coge el cerrojo', 'El hilo 2 coge el cerrojo'];

  it('es lo que ofrece la historia que empieza con él', () => {
    expect(con([cerrojo])).toEqual(COGER);
  });

  it('de una lista, con cada una de sus opciones', () => {
    const lista: Ajuste<Configuracion> = {
      clase: 'elegir',
      id: 'cerrojo',
      rotulo: 'Cerrojo',
      opciones: ['no', 'sí'].map((valor) => ({ valor, rotulo: valor })),
      leer: ({ conCerrojo }) => (conCerrojo ? 'sí' : 'no'),
      poner: (_, valor) => ({ conCerrojo: valor === 'sí' }),
    };
    expect(con([lista])).toEqual(['El hilo 1 lee la cuenta', 'El hilo 2 lee la cuenta', ...COGER]);
  });

  it('no cuenta el ajuste que no está disponible, ni hace falta tener ninguno', () => {
    expect(con([{ ...cerrojo, disponible: () => false }])).toEqual([]);
    expect(con([])).toEqual([]);
  });
});

describe('lo que se puede elegir después de elegir', () => {
  const [pista] = reproductor.abrir('con-y-sin', { apuesta: 'pasada' }).pistas;
  if (pista === undefined) throw new Error('Falta la historia');
  /** En la del libro, el cerrojo es primero del hilo 1. Solo si se lo queda antes el 2 se ofrece que lea. */
  const dibujo = {
    acciones: ({ dueno, hilos: [uno] }: (typeof pista)['partida']) =>
      dueno === 1 && uno.hechas === 0 ? [1] : [],
  };
  const relatos = relatosDe(mesaDeMuestra.motor, dibujo, pista);
  const delLibro = relatos.flatMap(({ posibles }) => posibles);

  it('trae opciones que la historia del libro no tiene', () => {
    expect(new Set(delLibro)).toEqual(new Set(['El hilo 1 coge el cerrojo', 'El hilo 2 coge el cerrojo']));
    expect(opcionesDeDespues(mesaDeMuestra.motor, dibujo, pista, relatos)).toContain(
      'El hilo 2 lee la cuenta',
    );
  });

  it('prueba cada opción una sola vez, por muchos pasos en los que salga', () => {
    let veces = 0;
    const motor: typeof mesaDeMuestra.motor = {
      ...mesaDeMuestra.motor,
      reducir: (...orden) => {
        veces += 1;
        return mesaDeMuestra.motor.reducir(...orden);
      },
    };
    opcionesDeDespues(motor, dibujo, pista, relatos);
    expect(veces).toBe(new Set(delLibro).size);
  });

  it('deja de preguntar cuando ya ha probado veinticuatro', () => {
    const muchas = Array.from({ length: 30 }, (_, cual) => cual);
    const preguntados: number[] = [];
    const motor: typeof mesaDeMuestra.motor = {
      ...mesaDeMuestra.motor,
      reducir: (estado, accion) => {
        preguntados.push(accion);
        return { estado, sucesos: [] };
      },
      describir: (accion) => `la ${accion}`,
    };
    const conMuchas = { acciones: () => muchas };
    opcionesDeDespues(motor, conMuchas, pista, relatosDe(motor, conMuchas, pista));
    expect(preguntados).toHaveLength(24);
  });
});

describe('las opciones a las que se guarda sitio', () => {
  const [pista] = reproductor.abrir('con-y-sin').pistas;
  if (pista === undefined) throw new Error('Falta la historia');
  const ajuste: Ajuste<(typeof pista)['configuracion']> = {
    clase: 'activar',
    id: 'cerrojo',
    rotulo: 'Con cerrojo',
    leer: ({ conCerrojo }) => conCerrojo,
    poner: (configuracion, conCerrojo) => ({ ...configuracion, conCerrojo }),
  };

  it('son las del libro y las de después, y las de los ajustes solo en la escena que los tiene', () => {
    const guardadas = (
      dibujo: Parameters<
        typeof opcionesPorGuardar<
          (typeof pista)['configuracion'],
          (typeof pista)['partida'],
          number,
          (typeof pista)['pasos'][number]['sucesos'][number]
        >
      >[1],
    ) => opcionesPorGuardar(mesaDeMuestra.motor, dibujo, 'con-y-sin', pista);
    const COGEN = ['El hilo 1 coge el cerrojo', 'El hilo 2 coge el cerrojo'];
    expect(guardadas({ ajustes: [ajuste] })).toEqual(COGEN);
    expect(guardadas({ ajustes: [ajuste], ajustables: ['con-y-sin'] })).toEqual([
      ...COGEN,
      'El hilo 1 lee la cuenta',
      'El hilo 2 lee la cuenta',
    ]);
  });

  it('si no se dice otra cosa, se ajusta la escena libre', () => {
    expect(ajustesEn({ ajustes: [ajuste] }, 'libre')).toEqual([ajuste]);
    expect(ajustesEn({ ajustes: [ajuste] }, 'con-y-sin')).toEqual([]);
    expect(ajustesEn({ ajustes: [ajuste], ajustables: ['con-y-sin'] }, 'con-y-sin')).toEqual([ajuste]);
    expect(ajustesEn({}, 'libre')).toEqual([]);
  });
});

describe('el momento más largo', () => {
  it('es el que más letras lleva, y ninguno si el motor no tiene reloj', () => {
    const { pistas } = reproductor.abrir('con-y-sin');
    const reloj = {
      momento: ({ cuenta }: { readonly cuenta: number }) => cuenta,
      describir: (cuenta: number) => (cuenta === 1 ? 'la primera vuelta' : `vuelta ${cuenta}`),
    };
    expect(momentoMasLargo({ reloj }, pistas)).toBe('la primera vuelta');
    expect(momentoMasLargo({}, pistas)).toBeNull();
  });
});
