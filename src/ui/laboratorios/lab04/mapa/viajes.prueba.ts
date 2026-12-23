import { describe, expect, it } from 'vitest';
import { mesaDeMapa } from '#dominio/laboratorios/lab04/mapa/mesa.ts';
import type { AccionDeMapa } from '#dominio/laboratorios/lab04/mapa/motor.ts';
import { viajesDe } from './viajes.ts';

const { motor, escenarios } = mesaDeMapa;
const AVANZA: AccionDeMapa = { tipo: 'avanzar' };

/** Lo que se mueve en un paso de una escena, contando desde uno. */
function enElPaso(escena: string, cual: number, accion: AccionDeMapa = AVANZA) {
  const una = escenarios.find(({ id }) => id === escena);
  if (una === undefined) throw new Error(`no hay ninguna escena «${escena}»`);
  let anterior = motor.iniciar(una.configuracion);
  for (let paso = 1; paso < cual; paso += 1) anterior = motor.reducir(anterior, AVANZA).estado;
  return viajesDe({ anterior, ...motor.reducir(anterior, accion) });
}

describe('lo que se mueve en el mapa', () => {
  it('una declaración va a su sección, y su texto literal, a la de las constantes', () => {
    expect(enElPaso('donde-cae-cada-una', 1)).toEqual([
      { desde: 'codigo/pedidos', hacia: 'objeto/pedidos', que: 'pedidos' },
    ]);
    expect(enElPaso('donde-cae-cada-una', 4)).toEqual([
      { desde: 'codigo/saludo', hacia: 'objeto/saludo', que: 'saludo' },
      { desde: 'codigo/saludo', hacia: 'literal/hola', que: '"hola"' },
    ]);
  });

  it('al llamar, las locales van a su marco y `malloc` da un bloque', () => {
    expect(enElPaso('donde-cae-cada-una', 7)).toEqual([
      { desde: 'codigo/total', hacia: 'marco/1/total', que: 'total' },
      { desde: 'codigo/fijo', hacia: 'marco/1/fijo', que: 'fijo' },
      { desde: 'codigo/copia', hacia: 'marco/1/copia', que: 'copia' },
      { desde: 'monton', hacia: 'bloque/1', que: 'malloc' },
    ]);
  });

  it('el cargador lleva las secciones que tienen algo, y no lleva `.tbss`', () => {
    expect(enElPaso('secciones-y-segmentos', 8)).toEqual([
      { desde: 'ejecutable', hacia: 'segmento/cabeceras', que: 'cabeceras' },
    ]);
    expect(enElPaso('secciones-y-segmentos', 9)).toEqual([
      { desde: 'seccion/text', hacia: 'segmento/codigo', que: '.text' },
    ]);
    expect(enElPaso('secciones-y-segmentos', 11).map(({ que }) => que)).toEqual([
      '.tdata',
      '.data.rel.ro',
      '.data',
      '.bss',
    ]);
  });

  it('cada hilo nuevo calca lo que es de cada hilo, y volver no mueve nada', () => {
    expect(enElPaso('cada-hilo-la-suya', 9)).toEqual([
      { desde: 'objeto/intentos', hacia: 'hilo/a/intentos', que: 'intentos' },
    ]);
    expect(enElPaso('tres-llamadas-en-la-pila', 4)).toEqual([]);
  });

  it('al cambiar una declaración, sale de donde estaba', () => {
    expect(
      enElPaso('donde-cae-cada-una', 8, {
        tipo: 'cambiar',
        nombre: 'total',
        cambio: { que: 'almacen', almacen: 'static' },
      }),
    ).toEqual([{ desde: 'marco/1/total', hacia: 'objeto/total', que: 'total' }]);
    expect(
      enElPaso('donde-cae-cada-una', 8, {
        tipo: 'cambiar',
        nombre: 'nadie',
        cambio: { que: 'constante', constante: true },
      }),
    ).toEqual([]);
  });
});
