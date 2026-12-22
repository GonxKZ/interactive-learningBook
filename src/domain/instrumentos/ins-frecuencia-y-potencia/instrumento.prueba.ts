import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeFrecuenciaYPotencia } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';
import { MAXIMO_DE_NUCLEOS, PASO, FRECUENCIA_MAXIMA, consumo, tensionPara } from './modelo.ts';

const { motor, escenarios } = mesaDeFrecuenciaYPotencia;
const escena = (id: string) => {
  const encontrada = escenarios.find((escenario) => escenario.id === id);
  if (encontrada === undefined) throw new Error(`No hay escena «${id}»`);
  return encontrada;
};
const con = (nucleos: number, frecuencia = 2000): Estado =>
  motor.iniciar({ nucleos, frecuencia, limite: 65_000 });
const hastaElFinal = (estado: Estado): Estado => {
  const accion = motor.siguiente(estado);
  return accion === null ? estado : hastaElFinal(motor.reducir(estado, accion).estado);
};
const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;
const cuenta = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('la tensión que hace falta', () => {
  it('no baja de 0,7 V y desde 2 GHz sube 0,2 V por cada GHz', () => {
    expect([200, 2000, 3000, 4000, 5000].map(tensionPara)).toEqual([700, 700, 900, 1100, 1300]);
  });
});

describe('lo que gasta', () => {
  it('a 4 GHz, un núcleo gasta 48,4 W en trabajar y 3,3 en fugas', () => {
    expect(consumo({ nucleos: 1, frecuencia: 4000 })).toEqual({
      trabajando: 48_400,
      fuga: 3300,
      total: 51_700,
    });
  });

  it('dos núcleos a la mitad de frecuencia hacen lo mismo con menos de la mitad', () => {
    const uno = consumo({ nucleos: 1, frecuencia: 4000 }).total;
    const dos = consumo({ nucleos: 2, frecuencia: 2000 }).total;
    expect(dos / uno).toBeCloseTo(0.46, 2);
  });

  const nucleos = fc.integer({ min: 1, max: MAXIMO_DE_NUCLEOS });
  const frecuencia = fc.integer({ min: 1, max: FRECUENCIA_MAXIMA / PASO - 1 }).map((pasos) => pasos * PASO);

  test.prop([nucleos, frecuencia])('sube con la frecuencia, y más que ella', (cuantos, antes) => {
    const despues = antes + PASO;
    const subida =
      consumo({ nucleos: cuantos, frecuencia: despues }).trabajando /
      consumo({ nucleos: cuantos, frecuencia: antes }).trabajando;
    expect(subida).toBeGreaterThan((despues / antes) * 0.999);
    if (antes >= 2000) expect(subida).toBeGreaterThan((despues / antes) * 1.02);
  });

  test.prop([nucleos, frecuencia])('cada núcleo gasta lo mismo que uno solo', (cuantos, cada) => {
    const uno = consumo({ nucleos: 1, frecuencia: cada }).total;
    expect(consumo({ nucleos: cuantos, frecuencia: cada }).total).toBe(uno * cuantos);
  });

  test.prop([nucleos, frecuencia])('el piloto se queda en lo más alto que cabe', (cuantos, desde) => {
    const final = hastaElFinal(con(cuantos, desde));
    expect(consumo(final).total).toBeLessThanOrEqual(final.limite);
    if (final.frecuencia < FRECUENCIA_MAXIMA)
      expect(consumo({ ...final, frecuencia: final.frecuencia + PASO }).total).toBeGreaterThan(final.limite);
  });
});

describe('el mismo calor', () => {
  it('con un núcleo se llega a 4,4 GHz', () => {
    const final = hastaElFinal(motor.iniciar(escena('el-mismo-calor').configuracion));
    expect(valor(final, 'nucleos')).toBe('un núcleo a 4,4 GHz');
    expect(valor(final, 'tension')).toBe('1,18 V');
    expect(valor(final, 'potencia')).toBe('64,8 W de 65 W');
    expect(valor(final, 'trabajo')).toBe('4,4 miles de millones por segundo');
  });

  it('con dos, a 3,2 GHz y con más trabajo hecho', () => {
    const final = hastaElFinal(con(2));
    expect(valor(final, 'nucleos')).toBe('2 núcleos a 3,2 GHz');
    expect(valor(final, 'trabajo')).toBe('6,4 miles de millones por segundo');
  });

  it('la pregunta tiene la respuesta que da el modelo', () => {
    const { prediccion } = escena('el-mismo-calor');
    const respuesta = responderEscena(motor, escena('el-mismo-calor'));
    if (respuesta?.clase !== 'respondida') throw new Error('la escena no tiene respuesta');
    expect(prediccion?.opciones[respuesta.opcion]).toBe('Entre una cuarta parte y la mitad más');
    expect(respuesta.explicacion).toContain('un 45 % más');
  });

  it('dieciséis núcleos hacen menos que cuatro', () => {
    const { prediccion } = escena('muchos-nucleos');
    const respuesta = responderEscena(motor, escena('muchos-nucleos'));
    if (respuesta?.clase !== 'respondida') throw new Error('la escena no tiene respuesta');
    expect(prediccion?.opciones[respuesta.opcion]).toBe('Los 4');
    expect(respuesta.explicacion).toContain('8,8');
    expect(respuesta.explicacion).toContain('6,4');
    expect(respuesta.explicacion).toContain('el 52 % de su calor es corriente que se escapa');
  });
});

describe('lo que cuenta', () => {
  it('al subir dentro del límite', () => {
    expect(cuenta(con(1), { tipo: 'cambiar-frecuencia', a: 2200 })).toBe(
      'Sube a 2,2 GHz. Hacen falta 0,74 V y gasta 14,3 W de 65 W.',
    );
  });

  it('al pasarse del límite', () => {
    expect(cuenta(con(1, 4400), { tipo: 'cambiar-frecuencia', a: 4600 })).toBe(
      'Sube a 4,6 GHz. Hacen falta 1,22 V y gasta 72,1 W, que son 7,1 W más de los que puede soltar.',
    );
  });

  it('al bajar y al cambiar de núcleos', () => {
    expect(cuenta(con(1, 4600), { tipo: 'cambiar-frecuencia', a: 4400 })).toBe(
      'Baja a 4,4 GHz. Hacen falta 1,18 V y gasta 64,8 W de 65 W.',
    );
    expect(cuenta(con(1), { tipo: 'cambiar-nucleos', a: 2 })).toBe(
      'Ahora hay 2 núcleos a 2 GHz. Hacen falta 0,7 V y gasta 23,8 W de 65 W.',
    );
    expect(cuenta(con(2), { tipo: 'cambiar-nucleos', a: 1 })).toBe(
      'Ahora hay un núcleo a 2 GHz. Hacen falta 0,7 V y gasta 11,9 W de 65 W.',
    );
  });

  it.each<[Accion, string]>([
    [{ tipo: 'cambiar-frecuencia', a: 2000 }, 'Ya va a 2 GHz.'],
    [{ tipo: 'cambiar-frecuencia', a: 2100 }, 'La frecuencia va de 0,2 en 0,2 GHz, hasta 5,6.'],
    [{ tipo: 'cambiar-frecuencia', a: 0 }, 'La frecuencia va de 0,2 en 0,2 GHz, hasta 5,6.'],
    [{ tipo: 'cambiar-frecuencia', a: 5800 }, 'La frecuencia va de 0,2 en 0,2 GHz, hasta 5,6.'],
    [{ tipo: 'cambiar-nucleos', a: 1 }, 'Ya tiene un núcleo.'],
    [{ tipo: 'cambiar-nucleos', a: 0 }, 'Se puede poner de 1 a 16 núcleos.'],
    [{ tipo: 'cambiar-nucleos', a: 17 }, 'Se puede poner de 1 a 16 núcleos.'],
    [{ tipo: 'cambiar-nucleos', a: 1.5 }, 'Se puede poner de 1 a 16 núcleos.'],
  ])('%j no procede', (accion, motivo) => {
    const estado = con(1);
    expect(motor.reducir(estado, accion).estado).toBe(estado);
    expect(cuenta(estado, accion)).toBe(motivo);
  });

  it.each([
    { nucleos: 1.5, frecuencia: 2000 },
    { nucleos: 0, frecuencia: 2000 },
    { nucleos: 17, frecuencia: 2000 },
    { nucleos: 1, frecuencia: 2100 },
    { nucleos: 1, frecuencia: 0 },
    { nucleos: 1, frecuencia: 5800 },
  ])('nota que %j no se puede poner', (ajuste) => {
    const seCumplen = (estado: Estado): boolean =>
      motor.invariantes.every(({ seCumple }) => seCumple(estado));
    expect(seCumplen(con(1))).toBe(true);
    expect(seCumplen({ ...con(1), ...ajuste })).toBe(false);
  });

  it('la potencia se abre en lo que gasta trabajando y lo que se escapa', () => {
    const estado = con(16);
    expect(motor.examinar(estado, 'potencia')?.partes).toEqual(['potencia/trabajando', 'potencia/fuga']);
    expect(valor(estado, 'potencia/trabajando')).toBe('156,8 W');
    expect(valor(estado, 'potencia/fuga')).toBe('33,6 W');
    expect(motor.examinar(estado, 'otra')).toBeNull();
  });
});
