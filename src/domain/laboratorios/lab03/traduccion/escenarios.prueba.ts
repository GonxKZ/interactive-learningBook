import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenaComparada, partidaDe } from '../../nucleo/historias.ts';
import { mesaDeTraduccion } from './mesa.ts';
import type { EstadoDeTraduccion } from './motor.ts';

const { motor, escenarios } = mesaDeTraduccion;
type Escena = (typeof escenarios)[number];

function escena(id: string): Escena {
  const buscada = escenarios.find((una) => una.id === id);
  if (buscada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return buscada;
}
function final(una: Escena): EstadoDeTraduccion {
  let estado = partidaDe(motor, una);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}
/** Los finales de una escena: el suyo y, si compara, el de la otra historia. */
function finales(id: string): readonly EstadoDeTraduccion[] {
  const una = escena(id);
  const otra = escenaComparada(una);
  return [una, ...(otra === null ? [] : [otra])].map(final);
}
const tablasLeidas = (id: string): readonly number[] =>
  finales(id).map(({ cuentas }) => cuentas.lecturasDeTablas);

describe('la respuesta de cada escena', () => {
  it.each([
    ['nueve-nueve-nueve-nueve-doce', 'Solo en la última'],
    ['cuatro-lecturas-para-una', 'Cinco'],
    ['la-chuleta', '9'],
    ['una-pagina-de-mas', 'Ninguna'],
    ['paginas-grandes', '3'],
    ['no-tienes-permiso', 'No se escribe: basta con que una lo prohíba'],
    ['dos-procesos-la-misma-direccion', '7: su dirección lleva a otro marco'],
    ['cambio-de-contexto-con-y-sin-pcid', 'El doble'],
    ['compartir-un-marco', 'Lo que acaba de escribir A: «adiós»'],
    ['avisar-a-los-demas', 'La contraseña de B'],
    ['cinco-niveles', 'Una lectura'],
    ['sv39-de-xv6', '255, 511 y 511'],
    ['dos-raices-en-aarch64', 'Solo la del sistema operativo'],
  ])('%s: %s', (id, esperada) => {
    const una = escena(id);
    const respuesta = responderEscena(motor, una);
    if (respuesta?.clase !== 'respondida') throw new Error('la escena no se puede responder');
    expect(una.prediccion?.opciones[respuesta.opcion]).toBe(esperada);
  });
  it('todas las escenas, menos la libre, preguntan algo', () => {
    expect(escenarios.filter(({ prediccion }) => prediccion === undefined).map(({ id }) => id)).toEqual([
      'libre',
    ]);
  });
});

describe('lo que dicen los textos de las escenas es lo que pasa', () => {
  it.each([
    ['cuatro-lecturas-para-una', [4]],
    ['la-chuleta', [9, 4]],
    ['paginas-grandes', [3, 7]],
    ['cambio-de-contexto-con-y-sin-pcid', [10, 20]],
    ['cinco-niveles', [5, 4]],
    ['sv39-de-xv6', [3]],
  ])('%s: líneas de tablas leídas, %j', (id, lineas) => {
    expect(tablasLeidas(id)).toEqual(lineas);
  });
  it('avisando, el núcleo que se había quedado con la traducción vieja recibe una excepción', () => {
    const [sin, con] = finales('avisar-a-los-demas');
    expect(sin?.hechos.at(-1)).toMatchObject({ contenido: 'la contraseña de B', fallo: null, ajeno: true });
    expect(con?.hechos.at(-1)?.fallo?.motivo).toBe('ausente');
  });
  it('en «no-tienes-permiso» solo falla la escritura, y solo si el PD la prohíbe', () => {
    const fallos = finales('no-tienes-permiso').map(({ hechos }) =>
      hechos.map(({ fallo }) => fallo?.motivo ?? null),
    );
    expect(fallos).toEqual([
      [null, 'permiso'],
      [null, null],
    ]);
  });
  it('en la libre, cada núcleo corre un proceso y el programa no puede leer lo del sistema operativo', () => {
    const [estado] = finales('libre');
    expect(estado?.nucleos.map(({ proceso }) => proceso)).toEqual(['A', 'B']);
    expect(estado?.hechos.map(({ contenido, fallo }) => fallo?.motivo ?? contenido)).toEqual([
      'el código de A',
      'x = 7',
      'algo nuevo',
      'permiso',
    ]);
  });
});
