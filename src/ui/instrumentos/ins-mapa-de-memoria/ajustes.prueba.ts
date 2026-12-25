import { fc, test as propiedad } from '@fast-check/vitest';
import { expect, test } from 'vitest';
import type { Configuracion } from '#dominio/instrumentos/ins-mapa-de-memoria/estado.ts';
import { mesaDelMapa } from '#dominio/instrumentos/ins-mapa-de-memoria/instrumento.ts';
import { conLaPalabraEn, conOtroBit, queBit } from './ajustes.ts';

const escena = mesaDelMapa.escenarios.find(({ id }) => id === 'un-bit');
if (escena?.comparar?.configuracion === undefined) throw new Error('falta la escena de las dos historias');
const porElAlias = escena.configuracion;
const enteraDeUnaVez = escena.comparar.configuracion;

/** Cómo queda la palabra al acabar la historia. */
function palabraFinal(configuracion: Configuracion): number | undefined {
  const { motor } = mesaDelMapa;
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return estado.palabras[0]?.valor;
}

test('la escena empieza con el bit 5 en las dos historias', () => {
  expect(queBit(porElAlias)).toBe(5);
  expect(queBit(enteraDeUnaVez)).toBe(5);
});

propiedad.prop([fc.integer({ min: 0, max: 31 })])('las dos historias encienden el mismo bit', (bit) => {
  const [alias, entera] = [porElAlias, enteraDeUnaVez].map((una) => conOtroBit(una, bit));
  if (alias === undefined || entera === undefined) throw new Error('faltan las historias');
  expect(queBit(alias)).toBe(bit);
  expect(queBit(entera)).toBe(bit);
  // El bit 0 ya estaba encendido: por el alias se queda, y escribiendo la palabra entera se pierde.
  expect(palabraFinal(alias)).toBe(bit === 0 ? 1 : 2 ** bit + 1);
  expect(palabraFinal(entera)).toBe(2 ** bit);
});

test('con la palabra llena de unos, por el alias no cambia nada y de una vez se apagan los otros 31', () => {
  expect(palabraFinal(conLaPalabraEn(porElAlias, 0xffffffff))).toBe(0xffffffff);
  expect(palabraFinal(conLaPalabraEn(enteraDeUnaVez, 0xffffffff))).toBe(32);
});
