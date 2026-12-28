import { describe, expect, it } from 'vitest';
import { laVentana, mesaDelArranque } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';
import { ARCHIVOS, INICIALES, LUGARES, rafagasDe, segmentosDe, tardaEn } from './rafagas.ts';
import type { Peticion } from './rafagas.ts';

const { motor } = mesaDelArranque;
const SIGUE: Accion = { tipo: 'sigue' };
const DESDE_LONDRES: Peticion = { lugar: 'londres', inicial: 10, archivo: 'sesenta-y-cuatro-kb' };
const hacer = (peticion: Peticion, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar(peticion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto.replaceAll('\u00A0', ' ')));
  }
  return { estado, textos };
};
const TODAS: readonly Peticion[] = LUGARES.flatMap((lugar) =>
  ARCHIVOS.flatMap((archivo) => INICIALES.map((inicial) => ({ lugar, archivo, inicial }))),
);

describe('64 KB desde Londres', () => {
  const { estado, textos } = hacer(DESDE_LONDRES, SIGUE, SIGUE, SIGUE, SIGUE, SIGUE);
  it('llega en tres ráfagas, y se cuenta lo que pasa en cada una', () => {
    expect(textos).toEqual([
      'A los 56 ms TCP está abierto. Se ha ido y se ha vuelto una vez, y del archivo no ha llegado nada.',
      'La petición ha hecho su ida y el servidor ha tardado 40 ms. A los 124 ms la respuesta está lista.',
      'A los 152 ms llegan 10 segmentos y faltan 35. Al volver las confirmaciones, la ventana pasa a 20.',
      'A los 208 ms llegan 20 segmentos y faltan 15. Al volver las confirmaciones, la ventana pasa a 40.',
      'A los 264 ms llegan 15 segmentos, y el archivo está entero. En la ventana cabían 40.',
    ]);
    expect(motor.siguiente(estado)).toBeNull();
  });
  it('la ventana sube lo que se ha confirmado, y con la última ráfaga ya no se dobla', () => {
    expect(laVentana(estado)).toBe(55);
    expect(motor.examinar(estado, 'archivo')?.valor).toBe('45 de 45 segmentos');
  });
});

it('en cada ráfaga cabe el doble que en la anterior, y todas van llenas menos la última', () => {
  for (const peticion of TODAS) {
    const rafagas = rafagasDe(peticion);
    rafagas.forEach(({ lleva, cabian }, i) => {
      expect(cabian).toBe(peticion.inicial * 2 ** i);
      if (i < rafagas.length - 1) expect(lleva).toBe(cabian);
    });
    expect(rafagas.reduce((suma, { lleva }) => suma + lleva, 0)).toBe(segmentosDe(peticion.archivo));
  }
});

it('las ráfagas son las de la ecuación del capítulo', () => {
  for (const peticion of TODAS)
    expect(rafagasDe(peticion)).toHaveLength(
      Math.ceil(Math.log2(segmentosDe(peticion.archivo) / peticion.inicial + 1)),
    );
});

it('empezar con más nunca tarda más', () => {
  for (const { lugar, archivo } of TODAS) {
    const tardan = INICIALES.map((inicial) => tardaEn({ lugar, archivo, inicial }));
    expect([...tardan].sort((a, b) => b - a)).toEqual(tardan);
  }
});

it('al cambiar con cuántos se empieza, la conexión es nueva', () => {
  const { estado, textos } = hacer(DESDE_LONDRES, SIGUE, SIGUE, { tipo: 'inicial', inicial: 1 });
  expect(estado).toEqual({ ...DESDE_LONDRES, inicial: 1, pasados: 0 });
  expect(textos.at(-1)).toBe('Una conexión nueva que empieza con 1 segmento.');
});
