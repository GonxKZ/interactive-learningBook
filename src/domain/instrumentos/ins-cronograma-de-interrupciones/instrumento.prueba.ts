import { describe, expect, it } from 'vitest';
import { mesaDelCronograma } from './instrumento.ts';
import type { Configuracion, Estado } from './cronograma.ts';

const { motor, escenarios, ficha } = mesaDelCronograma;

function hastaElHorizonte(configuracion: Configuracion, horizonte: number) {
  let estado: Estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < horizonte; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return { estado, terminada: motor.siguiente(estado) === null };
}

function contestar(id: string, cambio: Partial<Configuracion> = {}) {
  const escena = escenarios.find((una) => una.id === id);
  const prediccion = escena?.prediccion;
  if (escena === undefined || prediccion === undefined || prediccion.segun === 'todas-las-historias')
    throw new Error(`${id} no pregunta por una historia ni por dos`);
  const { configuracion, comparar, horizonte } = escena;
  const una = hastaElHorizonte({ ...configuracion, ...cambio }, horizonte);
  const otra = hastaElHorizonte(comparar?.configuracion ?? configuracion, horizonte);
  const [cual, explicacion] =
    prediccion.segun === 'las-dos-historias'
      ? [prediccion.correcta([una, otra]), prediccion.explicacion([una, otra])]
      : [prediccion.correcta([una]), prediccion.explicacion([una])];
  return { respuesta: prediccion.opciones[cual], explicacion };
}

describe('la respuesta de cada escena', () => {
  it.each([
    [
      'adelantar',
      'Se queda a medias y sigue cuando acabe el de la letra',
      'Corre en 2 trozos que suman lo que tenía que durar.',
    ],
    ['encadenar', '6 unidades', 'Encadenando empieza en el instante 16 y sin encadenar, en el 22.'],
    ['llegar-tarde', 'El de la letra', 'La letra empieza en el instante 7 y el botón, en el 13.'],
    ['seccion', 'Una', 'Atendidas, 2. Perdidas, 1.'],
  ])('%s', (id, respuesta, explicacion) => {
    const dado = contestar(id);
    expect(dado.respuesta).toBe(respuesta);
    expect(dado.explicacion.startsWith(explicacion)).toBe(true);
  });

  it('cambia si el lector cambia la escena', () => {
    expect(contestar('seccion', { seccion: { desde: 5, dura: 20 } }).respuesta).toMatch(/^Ninguna/u);
    expect(contestar('seccion', { seccion: { desde: 5, dura: 54 } }).respuesta).toBe('Dos');
    expect(contestar('encadenar', { ahorra: false }).respuesta).toBe('Nada');
    expect(contestar('llegar-tarde', { ahorra: false }).explicacion).toMatch(/se apila 2 veces\.$/u);
  });
});

it('la ficha dice lo que cuestan los cambios', () => {
  expect(ficha.omite[0]).toContain('Apilar y desapilar cuestan aquí 4 y 4, y encadenar, 2.');
});

it('el reloj del instrumento es el del cronograma', () => {
  const { estado } = hastaElHorizonte(escenarios[0].configuracion, 1);
  expect(motor.reloj?.momento(estado)).toBe(3);
  expect(motor.reloj?.describir(3)).toBe('instante 3');
});
