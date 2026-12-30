import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeMapa } from '#dominio/laboratorios/lab04/mapa/mesa.ts';
import type { EstadoDeMapa } from '#dominio/laboratorios/lab04/mapa/motor.ts';
import {
  buscanSitio,
  caminoEntre,
  dondeEsta,
  hilosDe,
  loQueAsoma,
  loQueOcupa,
  objetosEn,
  porRenglones,
  tironesDe,
} from './geometria.ts';

const { motor, escenarios } = mesaDeMapa;

/** El estado de una escena después de unos cuantos pasos. */
function trasPasos(escena: string, pasos: number, segunda = false): EstadoDeMapa {
  const una = escenarios.find(({ id }) => id === escena);
  const configuracion = segunda ? una?.comparar?.configuracion : una?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${escena}»`);
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) estado = motor.reducir(estado, { tipo: 'avanzar' }).estado;
  return estado;
}

const objetoDe = ({ archivo }: EstadoDeMapa, nombre: string) => {
  const objeto = archivo.objetos.find((uno) => uno.nombre === nombre);
  if (objeto === undefined) throw new Error(`no se declara «${nombre}»`);
  return objeto;
};

describe('lo que hay en cada papel', () => {
  it('una sección tiene lo que ya se ha colocado, en el orden del código', () => {
    const estado = trasPasos('donde-cae-cada-una', 6);
    expect(objetosEn(estado, 'data').map(({ nombre }) => nombre)).toEqual(['limite', 'saludo', 'veces']);
    expect(objetosEn(trasPasos('donde-cae-cada-una', 1), 'data')).toEqual([]);
  });

  it('un array de ceros mide lo mismo en la memoria y nada en el disco', () => {
    expect(loQueOcupa(trasPasos('los-ceros-no-ocupan', 6))).toEqual({ disco: 0, memoria: 2 ** 20 });
    expect(loQueOcupa(trasPasos('los-ceros-no-ocupan', 6, true))).toEqual({
      disco: 2 ** 20,
      memoria: 2 ** 20,
    });
    expect(loQueOcupa(trasPasos('los-ceros-no-ocupan', 0))).toEqual({ disco: 0, memoria: 0 });
  });

  it('una local está una vez en cada marco de su función, y al volver no está', () => {
    const [antes, dentro, fuera] = [2, 3, 4].map((pasos) => trasPasos('tres-llamadas-en-la-pila', pasos));
    if (antes === undefined || dentro === undefined || fuera === undefined) throw new Error('faltan estados');
    const tasa = objetoDe(dentro, 'tasa');
    expect(dondeEsta(antes, tasa)).toEqual([]);
    expect(dondeEsta(dentro, tasa)).toEqual(['marco/3/tasa']);
    expect(dondeEsta(fuera, tasa)).toEqual([]);
  });

  it('lo que no es automático está en su sección en cuanto se coloca', () => {
    const estado = trasPasos('donde-cae-cada-una', 1);
    expect(dondeEsta(estado, objetoDe(estado, 'pedidos'))).toEqual(['objeto/pedidos']);
    expect(dondeEsta(estado, objetoDe(estado, 'limite'))).toEqual([]);
  });
});

describe('los hilos', () => {
  it('de cada puntero a lo suyo, y el de lo que acaba de buscar sitio', () => {
    const estado = trasPasos('donde-cae-cada-una', 7);
    expect(hilosDe(estado, [])).toEqual([
      { desde: 'objeto/saludo', hacia: 'literal/hola' },
      { desde: 'marco/1/copia', hacia: 'bloque/1' },
    ]);
    expect(hilosDe(estado, ['total'])).toContainEqual({ desde: 'codigo/total', hacia: 'marco/1/total' });
  });

  it('busca sitio lo que coloca el paso, lo que cambia el lector y las locales de quien se llama', () => {
    const antes = trasPasos('donde-cae-cada-una', 6);
    const llamada = motor.reducir(antes, { tipo: 'avanzar' });
    expect(buscanSitio(llamada.sucesos, llamada.estado)).toEqual(['total', 'fijo', 'copia']);
    const primero = trasPasos('donde-cae-cada-una', 0);
    const colocado = motor.reducir(primero, { tipo: 'avanzar' });
    expect(buscanSitio(colocado.sucesos, colocado.estado)).toEqual(['pedidos']);
    const cambio = motor.reducir(antes, {
      tipo: 'cambiar',
      nombre: 'total',
      cambio: { que: 'almacen', almacen: 'static' },
    });
    expect(buscanSitio(cambio.sucesos, cambio.estado)).toEqual(['total']);
    const segmento = motor.reducir(trasPasos('secciones-y-segmentos', 7), { tipo: 'avanzar' });
    expect(buscanSitio(segmento.sucesos, segmento.estado)).toEqual([]);
    const nada = motor.reducir(antes, {
      tipo: 'cambiar',
      nombre: 'x',
      cambio: { que: 'constante', constante: true },
    });
    expect(buscanSitio(nada.sucesos, nada.estado)).toEqual([]);
  });

  it('de una caja que asoma a medias se usa lo que se ve, y de la que no asoma, nada', () => {
    const papel = { x: 0, y: 0, ancho: 100, alto: 50 };
    expect(loQueAsoma({ x: 10, y: 40, ancho: 20, alto: 20 }, papel)).toEqual({
      x: 10,
      y: 40,
      ancho: 20,
      alto: 10,
    });
    expect(loQueAsoma({ x: 10, y: -20, ancho: 20, alto: 24 }, papel)).toBeNull();
    expect(loQueAsoma({ x: 10, y: 60, ancho: 20, alto: 20 }, papel)).toBeNull();
    expect(loQueAsoma({ x: 110, y: 10, ancho: 20, alto: 20 }, papel)).toBeNull();
    expect(loQueAsoma({ x: 10, y: 10, ancho: 20, alto: 4 }, papel)).toEqual({
      x: 10,
      y: 10,
      ancho: 20,
      alto: 4,
    });
  });

  const en = (x: number, y: number, papel: number) => ({
    caja: { x, y, ancho: 20, alto: 10 },
    papel: { x: papel, y: 0, ancho: 40, alto: 100 },
  });

  it('entre dos papeles que están al lado va de costado a costado', () => {
    expect(caminoEntre(en(10, 0, 0), en(64, 40, 60))).toBe('M30 5C47 5 47 45 64 45M60 42L64 45L60 48');
  });

  it('si hay otro papel en medio, pasa por detrás de él', () => {
    const tapa = { x: 50, y: 0, ancho: 40, alto: 100 };
    expect(caminoEntre(en(10, 0, 0), en(104, 40, 100), { tapa })).toBe(
      'M30 5C40 5 40 45 50 45M90 45H104M100 42L104 45L100 48',
    );
  });

  it('dentro de un papel, o entre dos que están uno encima de otro, va por el margen y por su carril', () => {
    expect(caminoEntre(en(0, 0, 0), en(5, 40, 0))).toBe(
      'M20 5H40Q43 5 43 8V42Q43 45 40 45H25M29 42L25 45L29 48',
    );
    expect(caminoEntre(en(5, 40, 0), en(0, 0, 0), { carril: 2 })).toBe(
      'M25 45H46Q49 45 49 42V8Q49 5 46 5H20M24 2L20 5L24 8',
    );
  });

  it('nunca pinta un número que no lo sea, ni con las dos piezas a la misma altura', () => {
    expect(caminoEntre(en(0, 0, 0), en(5, 0, 0))).toBe('M20 5H43Q43 5 43 5V5Q43 5 43 5H25M29 2L25 5L29 8');
  });
});

describe('lo que se puede cambiar de una declaración', () => {
  const estado = trasPasos('libre', 0);
  const de = (nombre: string) => tironesDe(objetoDe(estado, nombre), estado.archivo);

  it('cada tirón dice cómo está ahora y pide lo contrario', () => {
    expect(de('veces')).toMatchObject([
      { que: 'static', puesto: true, cambio: { almacen: null } },
      { que: 'hilo', puesto: false, cambio: { almacen: 'hilo' } },
      { que: 'const', puesto: false, cambio: { constante: true } },
      { que: 'valor', dice: '= 1', cambio: { valor: 'ninguno' } },
      { que: 'donde', dice: 'en contar', cambio: { donde: 'main' } },
    ]);
  });

  it('el valor se lee como en su declaración', () => {
    const valorDe = (nombre: string) => de(nombre).find(({ que }) => que === 'valor')?.dice;
    expect(['saludo', 'copia', 'suma', 'limite'].map(valorDe)).toEqual([
      '= "hola"',
      '= malloc',
      'sin valor',
      '= 1',
    ]);
  });

  it('dar la vuelta entera a los sitios vuelve al principio', () => {
    let objeto = objetoDe(estado, 'limite');
    const sitios = [0, 1, 2].map(() => {
      const donde = tironesDe(objeto, estado.archivo).at(-1);
      if (donde?.cambio.que !== 'donde') throw new Error('falta el sitio');
      objeto = { ...objeto, donde: donde.cambio.donde };
      return donde.dice;
    });
    expect(sitios).toEqual(['fuera', 'en contar', 'en main']);
    expect(objeto.donde).toBe('archivo');
  });
});

describe('lo que se corre un papel', () => {
  const ventana = { alto: 100, renglon: 25 };

  it('no se mueve si lo que ha cambiado ya se ve', () => {
    expect(porRenglones(50, { arriba: 75, abajo: 125 }, ventana)).toBe(50);
  });

  it('sube o baja lo justo, por renglones enteros', () => {
    expect(porRenglones(50, { arriba: 25, abajo: 50 }, ventana)).toBe(25);
    expect(porRenglones(0, { arriba: 125, abajo: 150 }, ventana)).toBe(50);
  });

  it('si no cabe, lo enseña desde el principio', () => {
    expect(porRenglones(0, { arriba: 50, abajo: 300 }, ventana)).toBe(50);
  });

  test.prop([
    fc.integer({ min: 0, max: 30 }),
    fc.integer({ min: 0, max: 30 }),
    fc.integer({ min: 1, max: 8 }),
    fc.integer({ min: 1, max: 10 }),
  ])('deja la ventana en un renglón y con el principio a la vista', (corrido, primero, cuantos, caben) => {
    const suya = { arriba: primero * 25, abajo: (primero + cuantos) * 25 };
    const nuevo = porRenglones(corrido * 25, suya, { alto: caben * 25, renglon: 25 });
    expect(nuevo % 25).toBe(0);
    expect(suya.arriba).toBeGreaterThanOrEqual(nuevo);
    expect(suya.arriba).toBeLessThan(nuevo + caben * 25);
  });
});
