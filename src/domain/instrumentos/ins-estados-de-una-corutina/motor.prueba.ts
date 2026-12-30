import { describe, expect, it, test } from 'vitest';
import { insEstadosDeUnaCorutina } from './instrumento.ts';
import { DATOS, idDeDato, idDePregunta, motor, paradasDe, quienCorre, resumesDe } from './motor.ts';
import type { Accion, Configuracion, Dato, Devuelve, Estado } from './motor.ts';

const LEE: Configuracion = { cuerpo: 'espera', seParaAlEmpezar: true, devuelve: 'void' };
const DA: Configuracion = { ...LEE, cuerpo: 'da' };
const SEGUIR: Accion = { tipo: 'seguir' };
const RESUME: Accion = { tipo: 'resume' };
const DESTROY: Accion = { tipo: 'destroy' };
const LLAMAR: Accion = { tipo: 'llamar' };
const llega = (dato: Dato): Accion => ({ tipo: 'llega', dato });

const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((ahora, accion) => motor.reducir(ahora, accion).estado, estado);
const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
/** Hasta el final sin que nadie se meta, o hasta que se cumpla algo. */
function seguirHasta(estado: Estado, basta: (estado: Estado) => boolean = () => false): Estado {
  if (basta(estado)) return estado;
  const accion = motor.siguiente(estado);
  return accion === null ? estado : seguirHasta(dar(estado, accion), basta);
}
const haPreguntado = (dato: Dato) => (estado: Estado) => estado.contestado[dato].ready !== null;

/**
 * Lo que contó un programa con esas mismas corutinas, compilado con GCC 15.2 y con Clang 21.1: paradas, `resume` y veces
 * que corrió la otra. `listos` llegan antes de llamarla, y `entre` llega después de `await_ready` y antes de `await_suspend`.
 */
const CONTADO: readonly (readonly [
  sePara: boolean,
  devuelve: Devuelve,
  listos: readonly Dato[],
  entre: Dato | null,
  paradas: number,
  resumes: number,
  otra: number,
])[] = [
  [true, 'void', [], null, 4, 3, 0],
  [true, 'void', [1], null, 3, 2, 0],
  [true, 'void', [2], null, 3, 2, 0],
  [true, 'void', [1, 2], null, 2, 1, 0],
  [true, 'bool', [], null, 4, 3, 0],
  [true, 'bool', [], 1, 3, 2, 0],
  [true, 'bool', [], 2, 3, 2, 0],
  [true, 'bool', [1], 2, 2, 1, 0],
  [true, 'bool', [2], 1, 2, 1, 0],
  [true, 'bool', [1, 2], null, 2, 1, 0],
  [true, 'mango', [], null, 4, 3, 2],
  [true, 'mango', [1], null, 3, 2, 1],
  [true, 'mango', [1, 2], null, 2, 1, 0],
  [false, 'void', [], null, 3, 2, 0],
  [false, 'void', [1], null, 2, 1, 0],
  [false, 'void', [1, 2], null, 1, 0, 0],
  [false, 'bool', [], 1, 2, 1, 0],
  [false, 'bool', [1], 2, 1, 0, 0],
  [false, 'mango', [], null, 3, 2, 2],
  [false, 'mango', [2], null, 2, 1, 1],
];

describe('las mismas cuentas que un programa compilado', () => {
  test.each(CONTADO)(
    'se para al empezar: %s, devuelve %s, listos %j, entre las dos %s',
    (seParaAlEmpezar, devuelve, listos, entre, paradas, resumes, otra) => {
      const inicio = dar(motor.iniciar({ ...LEE, seParaAlEmpezar, devuelve }), ...listos.map(llega));
      const final =
        entre === null
          ? seguirHasta(inicio)
          : seguirHasta(dar(seguirHasta(inicio, haPreguntado(entre)), llega(entre)));
      expect({
        fin: final.fin,
        paradas: paradasDe(final),
        resumes: resumesDe(final),
        otra: final.turnos.filter((quien) => quien === 'otra').length,
        recogido: DATOS.map((dato) => final.contestado[dato].resume),
      }).toEqual({ fin: 'entera', paradas, resumes, otra, recogido: [40, 2] });
    },
  );

  it('`da` se para en cada número, al empezar y al acabar', () => {
    const final = seguirHasta(motor.iniciar(DA));
    expect([paradasDe(final), resumesDe(final), final.fin]).toEqual([4, 3, 'entera']);
    const sinParar = seguirHasta(motor.iniciar({ ...DA, seParaAlEmpezar: false }));
    expect([paradasDe(sinParar), resumesDe(sinParar)]).toEqual([3, 2]);
  });
});

describe('un dato que llega entre las dos preguntas', () => {
  const aMedioPreguntar = (devuelve: Devuelve): Estado =>
    dar(seguirHasta(motor.iniciar({ ...LEE, devuelve }), haPreguntado(1)), llega(1));

  it('con un `bool`, se llama a `await_suspend` y la corutina no se va', () => {
    const antes = aMedioPreguntar('bool');
    expect(contar(antes, SEGUIR)).toBe(
      '`await_suspend` vuelve a mirar, y `primero` ha llegado entre una pregunta y otra. Devuelve `false`, y sigue sin haberse ido.',
    );
    const despues = dar(antes, SEGUIR);
    expect(quienCorre(despues)).toBe('corutina');
    expect(despues.contestado[1]).toEqual({ ready: 'false', suspend: 'false', resume: null });
  });

  it('sin devolver nada se queda dormida, y solo acaba si se la despierta a mano', () => {
    const dormida = dar(aMedioPreguntar('void'), SEGUIR);
    expect(dormida.nadieAvisa).toBe(true);
    expect(motor.siguiente(dormida)).toEqual(DESTROY);
    expect(seguirHasta(dormida).fin).toBe('a-medias');
    const despierta = dar(dormida, RESUME, SEGUIR);
    expect(despierta.contestado[1].resume).toBe(40);
    expect(seguirHasta(despierta).fin).toBe('entera');
  });
});

describe('lo que se puede hacer mal', () => {
  it('un `resume` antes de que llegue el dato recoge un 0', () => {
    const parada = seguirHasta(motor.iniciar(LEE), ({ contestado }) => contestado[1].suspend !== null);
    const antes = dar(parada, RESUME);
    expect(contar(antes, SEGUIR)).toBe(
      '`await_resume` da lo que hay, un 0. `primero` no ha llegado, y nadie lo comprueba.',
    );
    expect(dar(antes, SEGUIR).contestado[1].resume).toBe(0);
  });

  it('un `resume` en la última parada mata el programa, y ya no hay nada que elegir', () => {
    const acabada = seguirHasta(
      motor.iniciar(DA),
      ({ toca, turnos }) => toca?.sitio === 3 && turnos.at(-1) === 'main',
    );
    const rota = dar(acabada, RESUME);
    expect(rota.fin).toBe('rota');
    expect(motor.alternativas?.(rota)).toEqual([]);
    expect(contar(rota, DESTROY)).toBe('El programa ha muerto, y ya no pasa nada más.');
  });

  it('se puede destruir a medias', () => {
    const parada = dar(motor.iniciar(LEE), LLAMAR, SEGUIR);
    expect(contar(parada, DESTROY)).toMatch(/no se ejecuta/u);
    expect(motor.examinar(dar(parada, DESTROY), 'corutina')?.explicacion).toMatch(/^Se ha destruido/u);
  });

  test.each<[string, Estado, Accion, RegExp]>([
    ['resume sin haberla llamado', motor.iniciar(LEE), RESUME, /Todavía no/u],
    ['llamarla dos veces', dar(motor.iniciar(LEE), LLAMAR), LLAMAR, /Ya se ha llamado/u],
    ['resume mientras corre', dar(motor.iniciar(LEE), LLAMAR), RESUME, /no tiene el control/u],
    ['que siga sola', dar(motor.iniciar(LEE), LLAMAR, SEGUIR), SEGUIR, /está parada/u],
    ['un dato que ya había llegado', dar(motor.iniciar(LEE), llega(2)), llega(2), /ya había llegado/u],
    ['un dato para `da`', motor.iniciar(DA), llega(1), /no espera ningún dato/u],
    ['resume sin marco', dar(motor.iniciar(DA), LLAMAR, SEGUIR, DESTROY), RESUME, /ya no existe/u],
  ])('no se puede: %s', (_, estado, accion, porque) => {
    expect(dar(estado, accion)).toBe(estado);
    expect(contar(estado, accion)).toMatch(porque);
  });
});

describe('lo que se cuenta y se examina', () => {
  it('con el mango de otra, el control no pasa por `main`', () => {
    const antes = seguirHasta(motor.iniciar({ ...LEE, devuelve: 'mango' }), haPreguntado(1));
    const despues = dar(antes, SEGUIR);
    expect(quienCorre(despues)).toBe('otra');
    expect(motor.examinar(despues, 'corutina')?.explicacion).toMatch(/^Está parada en `primero`/u);
    expect(motor.describir(SEGUIR, despues)).toBe('Sigue `otra`');
    expect(quienCorre(dar(despues, SEGUIR))).toBe('main');
  });

  it('la suma está en la promesa al acabar', () => {
    const antes = seguirHasta(motor.iniciar(LEE), ({ toca }) => toca?.sitio === 3);
    expect(contar(antes, SEGUIR)).toMatch(/la suma, 42, en la promesa/u);
  });

  it('un dato dice si ha llegado', () => {
    const estado = dar(motor.iniciar(LEE), llega(1));
    expect(motor.examinar(estado, idDeDato(1))?.valor).toBe('ha llegado, un 40');
    expect(motor.examinar(estado, idDeDato(2))?.valor).toBe('por llegar');
    expect(motor.examinar(estado, idDePregunta(1, 'ready'))?.nombre).toBe('`await_ready` en `primero`');
    expect(motor.examinar(motor.iniciar(DA), 'otra')).toBeNull();
    expect(motor.examinar(estado, 'sitio-9')).toBeNull();
  });
});

it('la pregunta se contesta con lo que hace el motor', () => {
  const [{ prediccion, configuracion }] = insEstadosDeUnaCorutina.escenarios;
  if (prediccion?.segun !== 'esta-historia') throw new Error('falta la pregunta');
  const estado = seguirHasta(motor.iniciar(configuracion));
  expect(prediccion.opciones[prediccion.correcta([{ estado, terminada: true }])]).toBe('Tres');
});
