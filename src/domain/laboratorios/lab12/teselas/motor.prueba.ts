/** Lo que se puede hacer en la mesa de las teselas y lo que no puede pasar nunca. */
import { describe, expect, it } from 'vitest';
import { HASTA_EL_FINAL, atender, avanzar, cambiar, hacer, motor, multiplicar } from './_pruebas/historia.ts';
import { claveDe, conElCambio, vale } from './montaje.ts';
import type { AccionDeTeselas, Cambio } from './montaje.ts';
import { estaAcabado } from './motor.ts';
import type { EstadoDeTeselas } from './motor.ts';
import type { Producto } from './programa.ts';

describe('avanzar', () => {
  const hechas = (...bucles: readonly number[]): number =>
    hacer(multiplicar({ tesela: 3 }), ...bucles.map(avanzar)).estado.trabajo.hechas;

  it('llega hasta que el bucle pedido acaba una vuelta', () => {
    expect([5, 4, 3, 2, 1, 0, -1].map((bucle) => hechas(bucle))).toEqual([1, 3, 9, 27, 54, 108, 216]);
  });

  it('si ya iba por medio de esa vuelta, acaba la que tenía empezada', () => {
    expect(hechas(5, 4)).toBe(3);
    expect(hechas(5, 5, 5, 4)).toBe(6);
    expect(hechas(3, 0, 5, 1)).toBe(162);
  });

  it('un bucle que no existe es ir hasta el final', () => {
    expect(hechas(6)).toBe(216);
  });

  it('al acabar guarda lo que ha viajado entre cada mesa y la siguiente', () => {
    const { estado } = hacer(multiplicar({ tesela: 3 }, { sitios: [25, 300] }), HASTA_EL_FINAL);
    expect(estaAcabado(estado)).toBe(true);
    expect(estado.rastro).toEqual([
      { programa: estado.programa, sitios: [25, 300], traidos: [180, 108], devueltos: [36, 36] },
    ]);
  });

  it('un programa que se repite no deja dos puntos: el suyo pasa al final', () => {
    const { estado } = hacer(
      multiplicar({ tesela: 3 }),
      HASTA_EL_FINAL,
      cambiar({ mando: 'tesela', a: 2 }),
      HASTA_EL_FINAL,
      cambiar({ mando: 'tesela', a: 3 }),
      HASTA_EL_FINAL,
    );
    expect(estado.rastro.map(({ programa }) => programa.tesela)).toEqual([2, 3]);
  });

  it('después del final no hace nada', () => {
    const { estado } = hacer(multiplicar(), HASTA_EL_FINAL);
    expect(motor.reducir(estado, HASTA_EL_FINAL).estado).toBe(estado);
  });
});

describe('cambiar', () => {
  it('vacía la mesa y empieza otra vez, sin borrar los puntos', () => {
    const antes = hacer(multiplicar(), HASTA_EL_FINAL).estado;
    const { estado } = hacer(antes, cambiar({ mando: 'sitio', a: 36 }));
    expect(estado.trabajo.hechas).toBe(0);
    expect(estado.trabajo.mesas.map(({ dentro }) => dentro.length)).toEqual([0]);
    expect(estado.rastro).toBe(antes.rastro);
    expect(estado.sitios).toEqual([36]);
  });

  it('cada mando cambia lo suyo', () => {
    const con = (cambio: Cambio) => conElCambio(multiplicar({ tesela: 1 }, { sitios: [25, 300] }), cambio);
    expect(con({ mando: 'sitio', a: 64 })?.sitios).toEqual([64, 300]);
    expect(con({ mando: 'sitio-grande', a: 450 })?.sitios).toEqual([25, 450]);
    expect(con({ mando: 'sitio-grande', a: 0 })?.sitios).toEqual([25]);
    expect(con({ mando: 'orden', a: 'kji' })?.programa).toMatchObject({ orden: 'kji' });
    expect(con({ mando: 'grande', a: 3 })?.programa).toMatchObject({ grande: 3 });
    expect(con({ mando: 'tesela', a: 2 })?.programa).toMatchObject({ tesela: 2 });
    expect(con({ mando: 'manera', a: 'guardada' })).toBeNull();
    expect(con({ mando: 'posiciones', a: 12 })).toBeNull();
    const deLaAtencion = (cambio: Cambio) => conElCambio(atender(), cambio);
    expect(deLaAtencion({ mando: 'manera', a: 'por-teselas' })?.programa).toMatchObject({
      manera: 'por-teselas',
    });
    expect(deLaAtencion({ mando: 'posiciones', a: 24 })?.programa).toMatchObject({ posiciones: 24 });
    expect(deLaAtencion({ mando: 'orden', a: 'kji' })).toBeNull();
    expect(deLaAtencion({ mando: 'grande', a: 6 })).toBeNull();
  });
});

describe('qué montajes valen', () => {
  const producto = (cambios: Partial<Producto>, sitios: readonly number[] = [25]): boolean =>
    vale(multiplicar({ lado: 12, ...cambios }, { sitios }));

  it('las teselas caben un número justo de veces', () => {
    expect([1, 2, 3, 4, 6, 12].map((tesela) => producto({ tesela }))).toEqual(
      Array.from({ length: 6 }, () => true),
    );
    expect([0, 5, 8, 24].map((tesela) => producto({ tesela }))).toEqual([false, false, false, false]);
  });

  it('las grandes contienen a las pequeñas y son menores que la matriz', () => {
    expect(producto({ tesela: 2, grande: 6 })).toBe(true);
    expect(producto({ tesela: 4, grande: 6 })).toBe(false);
    expect(producto({ tesela: 6, grande: 6 })).toBe(false);
    expect(producto({ tesela: 3, grande: 12 })).toBe(false);
    expect(producto({ tesela: 1, grande: 5 })).toBe(false);
    expect(producto({ tesela: 1, grande: 8 })).toBe(false);
  });

  it('las mesas son de los tamaños que hay', () => {
    expect(producto({}, [25, 300])).toBe(true);
    expect(producto({}, [26])).toBe(false);
    expect(producto({}, [25, 26])).toBe(false);
    expect(producto({}, [])).toBe(false);
  });

  it('en la atención, también', () => {
    expect(vale(atender())).toBe(true);
    expect(vale(atender({ tesela: 5 }))).toBe(false);
    expect(vale(atender({ tesela: 8 }))).toBe(false);
    expect(vale(atender({ posiciones: 8 }))).toBe(false);
    expect(vale(atender({}, { sitios: [26] }))).toBe(false);
  });
});

it('la clave junta lo que hace los mismos viajes', () => {
  expect(claveDe(atender({ tesela: 2 }))).toBe(claveDe(atender({ tesela: 4 })));
  const porTeselas = [2, 4].map((tesela) => claveDe(atender({ manera: 'por-teselas', tesela })));
  expect(porTeselas).toEqual(['atencion-12-por-teselas-2-25', 'atencion-12-por-teselas-4-25']);
  expect(claveDe(multiplicar({ grande: 3 }, { sitios: [25, 300] }))).toBe('producto-6-ijk-1-3-25-300');
});

describe('el guion', () => {
  const guion: readonly AccionDeTeselas[] = [
    avanzar(2),
    avanzar(1),
    cambiar({ mando: 'tesela', a: 2 }),
    avanzar(5),
    cambiar({ mando: 'tesela', a: 3 }),
  ];
  const solo = (desde: EstadoDeTeselas): readonly AccionDeTeselas[] => {
    const hechas: AccionDeTeselas[] = [];
    let estado = desde;
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      hechas.push(accion);
      ({ estado } = motor.reducir(estado, accion));
    }
    return hechas;
  };

  it('se hace en orden, y cada programa se acaba antes de cambiarlo', () => {
    expect(solo(multiplicar({}, { guion }))).toEqual([
      avanzar(2),
      avanzar(1),
      HASTA_EL_FINAL,
      cambiar({ mando: 'tesela', a: 2 }),
      avanzar(5),
      HASTA_EL_FINAL,
      cambiar({ mando: 'tesela', a: 3 }),
      HASTA_EL_FINAL,
    ]);
  });

  it('si el lector acaba el programa por su cuenta, sigue con el cambio', () => {
    const { estado } = hacer(multiplicar({}, { guion }), HASTA_EL_FINAL);
    expect(motor.siguiente(estado)).toEqual(cambiar({ mando: 'tesela', a: 2 }));
  });

  it('si el lector se adelanta a un cambio, ese y lo de antes se tachan', () => {
    const { estado } = hacer(multiplicar({}, { guion }), cambiar({ mando: 'tesela', a: 2 }));
    expect(estado.guion).toEqual(guion.slice(3));
    const otro = hacer(multiplicar({}, { guion }), cambiar({ mando: 'tesela', a: 6 })).estado;
    expect(otro.guion).toEqual(guion);
  });

  it('se salta los cambios que ya no cambian nada', () => {
    const { estado } = hacer(
      multiplicar({ tesela: 2 }, { guion: [cambiar({ mando: 'tesela', a: 2 })] }),
      HASTA_EL_FINAL,
    );
    expect(motor.siguiente(estado)).toBeNull();
  });
});

describe('los invariantes', () => {
  const bueno = hacer(multiplicar({ tesela: 3 }, { sitios: [25, 300] }), HASTA_EL_FINAL).estado;
  const incumplidos = (estado: EstadoDeTeselas): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  const LLENA = 'en una mesa nunca hay más números de los que caben';
  const MINIMO = 'ningún producto baja del mínimo de viajes';
  const AL_REVES = 'lo que falta en la mesa pequeña se trae de la grande o de fuera, y nunca al revés';
  const conRastro = (traidos: readonly number[], devueltos: readonly number[]): EstadoDeTeselas => ({
    ...bueno,
    rastro: bueno.rastro.map((uno) => ({ ...uno, traidos, devueltos })),
  });

  it('se cumplen en un programa acabado', () => {
    expect(incumplidos(bueno)).toEqual([]);
    expect(incumplidos(hacer(atender(), HASTA_EL_FINAL).estado)).toEqual([]);
  });

  it('notan una mesa con más de lo que cabe', () => {
    expect(incumplidos({ ...bueno, sitios: [24, 300] })).toEqual([LLENA]);
    expect(incumplidos({ ...bueno, sitios: [25] })).toEqual([LLENA]);
  });

  it('notan un producto que baja del mínimo en cualquiera de las dos mesas', () => {
    expect(incumplidos(conRastro([108, 108], [36, 36]))).toEqual([]);
    expect(incumplidos(conRastro([107, 108], [36, 36]))).toEqual([MINIMO]);
    expect(incumplidos(conRastro([108, 107], [36, 36]))).toEqual([MINIMO]);
    expect(incumplidos(conRastro([108, 108], [36, 35]))).toEqual([MINIMO]);
    expect(incumplidos(conRastro([], []))).toEqual([MINIMO]);
  });

  it('notan que a la mesa grande llegue más que a la pequeña', () => {
    const [pequena, grande] = bueno.trabajo.mesas;
    const mesas = pequena === undefined || grande === undefined ? [] : [grande, pequena];
    expect(incumplidos({ ...bueno, sitios: [300, 300], trabajo: { ...bueno.trabajo, mesas } })).toEqual([
      AL_REVES,
    ]);
  });
});
