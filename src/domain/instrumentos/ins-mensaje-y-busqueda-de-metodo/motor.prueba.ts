import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { cadenaDe } from './mundo.ts';

const DE_SALIDA: Configuracion = {
  manera: 'clases',
  receptor: 'camion',
  mensaje: 'tarifa',
  escritos: ['object/nombre', 'vehiculo/tarifa', 'vehiculo/recibo', 'camion/tarifa', 'frigorifico/tarifa'],
  pide: 'super',
};

function historia(cambios: Partial<Configuracion>) {
  let estado: Estado = motor.iniciar({ ...DE_SALIDA, ...cambios });
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return {
    estado,
    textos,
    da: estado.resultado?.tipo === 'da' ? estado.resultado.valor : estado.resultado?.tipo,
  };
}

describe('la búsqueda', () => {
  it.each([
    ['coche', 'tarifa', 2, 1],
    ['camion', 'tarifa', 9, 1],
    ['coche', 'recibo', 2, 2],
    ['camion', 'recibo', 9, 3],
    ['frigorifico', 'tarifa', 12, 2],
    ['frigorifico', 'recibo', 12, 5],
    ['frigorifico', 'nombre', 'un objeto', 4],
    ['camion', 'vuela', 'no-lo-entiende', 3],
  ] as const)('%s recibe %s y da %s después de mirar %i sitios', (receptor, mensaje, da, miradas) => {
    const { estado, da: sale } = historia({ receptor, mensaje });
    expect(sale).toBe(da);
    expect(estado.miradas).toHaveLength(miradas);
  });

  it('con `self` en lugar de `super` no acaba', () => {
    expect(historia({ receptor: 'frigorifico', pide: 'self' }).da).toBe('no-acaba');
  });

  it('empieza por el propio objeto con prototipos', () => {
    expect(cadenaDe('camion', 'prototipos')).toEqual(['propio', 'camion', 'vehiculo', 'object']);
    const suyo = historia({
      manera: 'prototipos',
      mensaje: 'recibo',
      escritos: [...DE_SALIDA.escritos, 'propio/tarifa'],
    });
    expect(suyo.da).toBe(0);
    expect(historia({ manera: 'prototipos', mensaje: 'recibo' }).da).toBe(9);
  });

  it('con clases no mira lo que haya en el objeto', () => {
    expect(historia({ escritos: [...DE_SALIDA.escritos, 'propio/tarifa'] }).da).toBe(9);
  });
});

describe('lo que cuenta', () => {
  it('dice dónde mira y dónde vuelve a empezar', () => {
    expect(historia({ mensaje: 'recibo' }).textos).toEqual([
      '`recibo` no está en Camion. Se mira en Vehiculo.',
      '`recibo` está en Vehiculo.',
      'El método pide `tarifa` a `self`. Es el mismo objeto, y la búsqueda empieza otra vez en Camion.',
      '`tarifa` está en Camion.',
      'El método da 9.',
      'Contesta lo que le ha llegado, 9.',
    ]);
  });

  it('con `super` empieza encima de donde está escrito, sea cual sea el objeto', () => {
    expect(historia({ receptor: 'frigorifico' }).textos).toContain(
      'El método pide `tarifa` a `super`. También es el mismo objeto, pero se empieza a buscar en Camion, encima de donde está escrito esto.',
    );
  });
});

describe('el ejercicio del frigorífico', () => {
  it.each([
    ['clases', DE_SALIDA.escritos, 5, 12],
    ['clases', DE_SALIDA.escritos.filter((uno) => uno !== 'camion/tarifa'), 6, 5],
    ['prototipos', DE_SALIDA.escritos, 7, 12],
  ] as const)('con %s y %j mira en %i sitios y da %i', (manera, escritos, sitios, da) => {
    const { estado, da: contesta } = historia({
      receptor: 'frigorifico',
      mensaje: 'recibo',
      manera,
      escritos,
    });
    expect(estado.miradas).toHaveLength(sitios);
    expect(contesta).toBe(da);
  });
});

describe('lo que se puede cambiar', () => {
  it('borrar un método deja que atienda el de encima', () => {
    const { estado } = historia({});
    const sinSuya = motor.reducir(estado, { tipo: 'escribe-o-borra', metodo: 'camion/tarifa' }).estado;
    expect(sinSuya.resultado).toBeNull();
    expect(historia(sinSuya).da).toBe(2);
    const otraVez = motor.reducir(sinSuya, { tipo: 'escribe-o-borra', metodo: 'camion/tarifa' }).estado;
    expect(historia(otraVez).da).toBe(9);
  });

  it('seguir después del final no cambia nada', () => {
    const { estado } = historia({});
    expect(motor.reducir(estado, { tipo: 'sigue' })).toEqual({ estado, sucesos: [{ tipo: 'ya-esta' }] });
  });
});
