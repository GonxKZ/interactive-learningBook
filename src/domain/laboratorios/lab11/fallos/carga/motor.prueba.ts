import { describe, expect, it } from 'vitest';
import { avanzarCarga, estadoDePlomos, iniciarCarga, siguienteDeCarga } from './motor.ts';
import type { ConfiguracionDeCarga, EstadoDeCarga, SucesoDeCarga } from './tipos.ts';

const pagos = { puestos: 1, mediaMs: 100, reparto: 'fijo', cola: null, miraElPlazo: false } as const;
const catalogo = { puestos: 4, mediaMs: 10, reparto: 'fijo', cola: null, miraElPlazo: false } as const;
const sinReintentos = { maximo: 0, esperaMs: 0, crece: false, topeMs: 0, alAzar: false } as const;

const base: ConfiguracionDeCarga = {
  modo: 'carga',
  semilla: 1,
  llegadas: { compra: { cadaMs: 60, reparto: 'fijo', cuantas: 3 } },
  destinos: { pagos, catalogo },
  hilos: null,
  compartimentos: null,
  plazoMs: null,
  reintentos: sinReintentos,
  plomos: null,
  averias: [],
  lentitud: 5,
  tramoMs: null,
};
const con = (cambios: Partial<ConfiguracionDeCarga>): EstadoDeCarga => iniciarCarga({ ...base, ...cambios });

interface Contado {
  readonly ms: number;
  readonly suceso: SucesoDeCarga;
}

function correr(inicio: EstadoDeCarga): {
  readonly final: EstadoDeCarga;
  readonly contado: readonly Contado[];
} {
  let estado = inicio;
  const contado: Contado[] = [];
  for (let paso = 0; paso < 5000; paso += 1) {
    const accion = siguienteDeCarga(estado);
    if (accion === null) return { final: estado, contado };
    const transicion = avanzarCarga(estado, accion);
    ({ estado } = transicion);
    for (const suceso of transicion.sucesos) contado.push({ ms: estado.ahora / 1000, suceso });
  }
  throw new Error('la carga no termina');
}

const cuando = (contado: readonly Contado[], tipo: SucesoDeCarga['tipo']): readonly number[] =>
  contado.filter(({ suceso }) => suceso.tipo === tipo).map(({ ms }) => ms);

describe('una cola delante de un puesto', () => {
  it('cada compra espera a que acaben las de delante', () => {
    // Llegan en 60, 120 y 180 ms, y cada una tarda 100.
    const { final, contado } = correr(con({}));
    expect(cuando(contado, 'llega')).toEqual([60, 120, 180]);
    expect(cuando(contado, 'servida')).toEqual([160, 260, 360]);
    expect(final.cuentas.compra).toEqual({
      llegadas: 3,
      servidas: 3,
      fallidas: 0,
      esperaServidas: 100_000 + 140_000 + 180_000,
      esperaMayor: 180_000,
    });
    expect(final.trabajos.pagos).toMatchObject({ llamadas: 3, trabajo: 300_000, trabajoTirado: 0 });
  });

  it('el área bajo la curva de las que esperan es la suma de lo que ha esperado cada una', () => {
    const { final } = correr(con({}));
    expect(final.area).toBe(420_000);
    expect(final.estancias).toBe(420_000);
  });

  it('con dos puestos atiende dos a la vez, y cada una sabe en cuál está', () => {
    const { contado } = correr(con({ destinos: { pagos: { ...pagos, puestos: 2 }, catalogo } }));
    expect(cuando(contado, 'servida')).toEqual([160, 220, 280]);
    const puestos = contado.flatMap(({ suceso }) => (suceso.tipo === 'empieza' ? [suceso.puesto] : []));
    expect(puestos).toEqual([1, 2, 1]);
  });

  it('con la cola llena, la que llega se va sin que la atiendan', () => {
    const { final, contado } = correr(con({ destinos: { pagos: { ...pagos, cola: 0 }, catalogo } }));
    expect(cuando(contado, 'falla-el-intento')).toEqual([120]);
    expect(final.cuentas.compra).toMatchObject({ servidas: 2, fallidas: 1 });
    expect(final.trabajos.pagos.rechazadas).toBe(1);
  });
});

describe('el plazo', () => {
  it('la tienda deja de esperar, y pagos termina un trabajo que ya no quiere nadie', () => {
    const { final, contado } = correr(con({ plazoMs: 130 }));
    // La segunda tardaría 140 ms y la tercera 180: las dos vencen antes.
    expect(cuando(contado, 'servida')).toEqual([160]);
    expect(cuando(contado, 'se-rinde')).toEqual([250, 310]);
    expect(cuando(contado, 'para-nadie')).toEqual([260, 360]);
    expect(final.trabajos.pagos).toMatchObject({ hechos: 3, trabajo: 300_000, trabajoTirado: 200_000 });
  });

  it('distingue el cliente que se ha ido del que espera otro intento de lo mismo', () => {
    const { contado, final } = correr(
      con({
        llegadas: { compra: { cadaMs: 10, reparto: 'fijo', cuantas: 1 } },
        plazoMs: 60,
        reintentos: { ...sinReintentos, maximo: 1 },
      }),
    );
    // El primer intento acaba a los 110 ms, con la tienda esperando el segundo; el segundo, cuando ya no está.
    const tirados = contado.flatMap(({ suceso }) =>
      suceso.tipo === 'para-nadie' ? [[suceso.intento, suceso.vaPor]] : [],
    );
    expect(tirados).toEqual([
      [1, 2],
      [2, null],
    ]);
    expect(final.cuentas.compra).toMatchObject({ llegadas: 1, servidas: 0, fallidas: 1 });
    expect(final.trabajos.pagos.hechos).toBe(2);
  });

  it('y si está entre un intento y otro, cuenta el que va a hacer', () => {
    const { contado } = correr(
      con({
        llegadas: { compra: { cadaMs: 10, reparto: 'fijo', cuantas: 1 } },
        plazoMs: 60,
        reintentos: { ...sinReintentos, maximo: 1, esperaMs: 200, topeMs: 200 },
      }),
    );
    expect(contado.find(({ suceso }) => suceso.tipo === 'para-nadie')?.suceso).toMatchObject({
      intento: 1,
      vaPor: 2,
    });
  });

  it('si pagos mira el plazo antes de empezar, se salta lo que ya no espera nadie', () => {
    const { final, contado } = correr(
      con({
        plazoMs: 50,
        llegadas: { compra: { cadaMs: 20, reparto: 'fijo', cuantas: 3 } },
        destinos: { pagos: { ...pagos, miraElPlazo: true }, catalogo },
      }),
    );
    // La primera ya estaba en el puesto cuando venció; las otras dos seguían en la cola.
    expect(cuando(contado, 'para-nadie')).toEqual([120]);
    expect(cuando(contado, 'salta')).toEqual([120, 120]);
    expect(final.trabajos.pagos).toMatchObject({ trabajo: 100_000, trabajoTirado: 100_000, saltados: 2 });
  });
});

describe('los reintentos', () => {
  const unaSola = { compra: { cadaMs: 10, reparto: 'fijo', cuantas: 1 } } as const;
  const apagado = [{ destino: 'pagos', enMs: 0, salud: 'apagado' }] as const;

  it('sin espera, vuelve a llamar en cuanto vence el plazo', () => {
    const { final, contado } = correr(
      con({
        llegadas: unaSola,
        averias: apagado,
        plazoMs: 100,
        reintentos: { ...sinReintentos, maximo: 2 },
      }),
    );
    expect(cuando(contado, 'llama')).toEqual([10, 110, 210]);
    expect(cuando(contado, 'se-rinde')).toEqual([310]);
    expect(final.trabajos.pagos.llamadas).toBe(3);
    expect(final.cuentas.compra).toMatchObject({ llegadas: 1, servidas: 0, fallidas: 1 });
  });

  it('con espera creciente, cada vez espera el doble hasta el tope', () => {
    const { contado } = correr(
      con({
        llegadas: unaSola,
        averias: apagado,
        plazoMs: 100,
        reintentos: { maximo: 4, esperaMs: 50, crece: true, topeMs: 120, alAzar: false },
      }),
    );
    // Esperas de 50, 100, 120 y 120 ms detrás de cada plazo de 100.
    expect(cuando(contado, 'llama')).toEqual([10, 160, 360, 580, 800]);
  });

  it('al azar, cada espera cae entre cero y la que tocaría', () => {
    const { contado } = correr(
      con({
        llegadas: { compra: { cadaMs: 10, reparto: 'fijo', cuantas: 40 } },
        averias: apagado,
        plazoMs: 100,
        reintentos: { maximo: 1, esperaMs: 80, crece: false, topeMs: 80, alAzar: true },
      }),
    );
    const esperas = contado.flatMap(({ suceso }) => (suceso.tipo === 'volvera' ? [suceso.espera] : []));
    expect(esperas).toHaveLength(40);
    for (const espera of esperas) {
      expect(espera).toBeGreaterThanOrEqual(0);
      expect(espera).toBeLessThan(80_000);
    }
    expect(new Set(esperas).size).toBeGreaterThan(30);
  });

  it('los reintentos no cambian a qué hora llegan los clientes ni lo que cuesta su primer intento', () => {
    const azarosa: Partial<ConfiguracionDeCarga> = {
      llegadas: { compra: { cadaMs: 40, reparto: 'exponencial', cuantas: 30 } },
      destinos: { pagos: { ...pagos, puestos: 30, reparto: 'exponencial' }, catalogo },
    };
    const llegadas = (cambios: Partial<ConfiguracionDeCarga>): readonly number[] =>
      cuando(correr(con({ ...azarosa, ...cambios })).contado, 'llega');
    expect(llegadas({ plazoMs: 50, reintentos: { ...sinReintentos, maximo: 3 } })).toEqual(llegadas({}));
  });
});

describe('los plomos', () => {
  const conPlomos = con({
    llegadas: { compra: { cadaMs: 100, reparto: 'fijo', cuantas: 12 } },
    destinos: { pagos: { ...pagos, mediaMs: 20 }, catalogo },
    averias: [
      { destino: 'pagos', enMs: 0, salud: 'apagado' },
      { destino: 'pagos', enMs: 850, salud: 'bien' },
    ],
    plazoMs: 50,
    plomos: { umbral: 3, descansoMs: 300 },
  });

  it('saltan al tercer fallo seguido, y desde entonces no sale ninguna llamada', () => {
    const { contado } = correr(conPlomos);
    // Fallan las de 100, 200 y 300, cada una 50 ms después.
    expect(cuando(contado, 'saltan-los-plomos')[0]).toBe(350);
    expect(cuando(contado, 'llama').slice(0, 4)).toEqual([100, 200, 300, 700]);
  });

  it('pasado el descanso dejan pasar una sola, y si falla vuelven a saltar', () => {
    const { contado, final } = correr(conPlomos);
    expect(cuando(contado, 'prueba-suerte')).toEqual([700, 1100]);
    expect(cuando(contado, 'saltan-los-plomos')).toEqual([350, 750]);
    // La de 1100 encuentra a pagos funcionando.
    expect(cuando(contado, 'vuelve-la-luz')).toEqual([1120]);
    expect(contado.find(({ suceso }) => suceso.tipo === 'vuelve-la-luz')?.suceso).toMatchObject({
      eraLaPrueba: true,
    });
    expect(final.cortadas).toBe(6);
    expect(estadoDePlomos(final)).toBe('cerrado');
  });

  it('el descanso vuelve a empezar si después falla una llamada que había salido antes', () => {
    const { contado } = correr(
      con({
        llegadas: { compra: { cadaMs: 40, reparto: 'fijo', cuantas: 12 } },
        averias: [{ destino: 'pagos', enMs: 0, salud: 'apagado' }],
        plazoMs: 100,
        plomos: { umbral: 2, descansoMs: 150 },
      }),
    );
    // Salen las de 40, 80, 120 y 160. Vencen a los 140 y 180, y ahí salta; las otras dos, a los 220 y 260.
    expect(cuando(contado, 'saltan-los-plomos')[0]).toBe(180);
    expect(cuando(contado, 'descansa-de-nuevo').slice(0, 2)).toEqual([220, 260]);
    // Con el descanso contado desde el salto, la prueba habría sido la de 360.
    expect(cuando(contado, 'prueba-suerte')[0]).toBe(440);
  });

  it('una respuesta buena de una llamada anterior los baja sin que haya habido prueba', () => {
    const { contado, final } = correr(
      con({
        llegadas: { compra: { cadaMs: 20, reparto: 'fijo', cuantas: 3 } },
        destinos: { pagos: { ...pagos, puestos: 1, mediaMs: 100, cola: 0 }, catalogo },
        plazoMs: 500,
        plomos: { umbral: 2, descansoMs: 1000 },
      }),
    );
    // La primera ocupa el puesto. A las otras dos les dicen que no, y salta; la primera contesta a los 120.
    expect(cuando(contado, 'saltan-los-plomos')).toEqual([60]);
    expect(contado.find(({ suceso }) => suceso.tipo === 'vuelve-la-luz')).toMatchObject({
      ms: 120,
      suceso: { eraLaPrueba: false },
    });
    expect(final.plomos).toMatchObject({ fallos: 0, prueba: null });
  });

  it('dicen en qué estado están', () => {
    let estado = conPlomos;
    const vistos = new Set<string>([estadoDePlomos(estado)]);
    for (let accion = siguienteDeCarga(estado); accion !== null; accion = siguienteDeCarga(estado)) {
      ({ estado } = avanzarCarga(estado, accion));
      vistos.add(estadoDePlomos(estado));
    }
    expect([...vistos].sort()).toEqual(['abierto', 'cerrado', 'probando']);
  });
});

describe('los hilos de la tienda', () => {
  const mezcla: Partial<ConfiguracionDeCarga> = {
    llegadas: {
      compra: { cadaMs: 10, reparto: 'fijo', cuantas: 4 },
      consulta: { cadaMs: 45, reparto: 'fijo', cuantas: 2 },
    },
    averias: [{ destino: 'pagos', enMs: 0, salud: 'apagado' }],
    plazoMs: 200,
  };

  it('compartidos, las compras atascadas dejan sin hilo a las consultas', () => {
    const { contado, final } = correr(con({ ...mezcla, hilos: 4 }));
    expect(cuando(contado, 'sin-hilo')).toEqual([45, 90]);
    // Se quedan esperando a que venza la primera compra, en 210 ms.
    expect(final.cuentas.consulta).toMatchObject({ servidas: 2, esperaMayor: 175_000 });
  });

  it('repartidos en compartimentos, las consultas ni se enteran', () => {
    const { contado, final } = correr(
      con({ ...mezcla, hilos: 4, compartimentos: { compra: 2, consulta: 2 } }),
    );
    expect(final.cuentas.consulta).toMatchObject({ servidas: 2, esperaMayor: 10_000 });
    // Las compras tercera y cuarta esperan a que las dos primeras suelten su hilo.
    expect(cuando(contado, 'sin-hilo')).toEqual([30, 40]);
  });

  it('delante de quien espera un hilo solo están los que esperan los mismos hilos', () => {
    const delante = (compartimentos: ConfiguracionDeCarga['compartimentos']): readonly number[] =>
      correr(
        con({
          llegadas: {
            compra: { cadaMs: 10, reparto: 'fijo', cuantas: 3 },
            consulta: { cadaMs: 35, reparto: 'fijo', cuantas: 2 },
          },
          averias: [
            { destino: 'pagos', enMs: 0, salud: 'apagado' },
            { destino: 'catalogo', enMs: 0, salud: 'apagado' },
          ],
          plazoMs: 500,
          hilos: 2,
          compartimentos,
        }),
      ).contado.flatMap(({ suceso }) => (suceso.tipo === 'sin-hilo' ? [suceso.delante] : []));
    // Juntos esperan la tercera compra y las dos consultas. Aparte, la segunda y la tercera compra, y la
    // segunda consulta, que no tiene delante a ninguna de las suyas.
    expect(delante(null)).toEqual([0, 1, 2]);
    expect(delante({ compra: 1, consulta: 1 })).toEqual([0, 1, 0]);
  });
});

describe('las averías', () => {
  it('al apagarse, un servicio pierde todo lo que tenía entre manos', () => {
    const { final, contado } = correr(
      con({
        plazoMs: 500,
        averias: [
          { destino: 'pagos', enMs: 190, salud: 'apagado' },
          { destino: 'pagos', enMs: 200, salud: 'bien' },
        ],
      }),
    );
    const cambio = contado.find(({ suceso }) => suceso.tipo === 'cambia')?.suceso;
    expect(cambio).toMatchObject({ salud: 'apagado', perdidos: 2 });
    expect(final.cuentas.compra).toMatchObject({ servidas: 1, fallidas: 2 });
  });

  it('lento, tarda más en lo que empieza desde ese momento', () => {
    const { contado } = correr(con({ averias: [{ destino: 'pagos', enMs: 0, salud: 'lento' }] }));
    expect(cuando(contado, 'servida')).toEqual([560, 1060, 1560]);
  });

  it('el lector puede apagarlo cuando quiera, y no dos veces seguidas', () => {
    const apagado = avanzarCarga(con({}), { tipo: 'cambia', destino: 'pagos', salud: 'apagado' }).estado;
    expect(apagado.destinos.pagos.salud).toBe('apagado');
    const otraVez = avanzarCarga(apagado, { tipo: 'cambia', destino: 'pagos', salud: 'apagado' });
    expect(otraVez.estado).toBe(apagado);
    expect(otraVez.sucesos[0]?.tipo).toBe('no-procede');
  });

  it('si el lector se adelanta a una avería prevista, a su hora no cambia nada', () => {
    const configuracion = con({ averias: [{ destino: 'pagos', enMs: 0, salud: 'apagado' }] });
    const apagado = avanzarCarga(configuracion, { tipo: 'cambia', destino: 'pagos', salud: 'apagado' });
    const { estado, sucesos } = avanzarCarga(apagado.estado, { tipo: 'sigue' });
    expect(sucesos).toEqual([{ tipo: 'ya-estaba', destino: 'pagos', salud: 'apagado' }]);
    expect(estado.destinos).toEqual(apagado.estado.destinos);
  });
});

describe('avanzar de un golpe', () => {
  it('da lo mismo que ir paso a paso', () => {
    const dePaso = correr(con({ plazoMs: 130 })).final;
    let deGolpe = con({ plazoMs: 130 });
    for (let vez = 0; vez < 40; vez += 1) {
      deGolpe = avanzarCarga(deGolpe, { tipo: 'adelanta', ms: 10 }).estado;
    }
    expect(deGolpe.cuentas).toEqual(dePaso.cuentas);
    expect(deGolpe.trabajos).toEqual(dePaso.trabajos);
    expect(deGolpe.area).toBe(dePaso.area);
  });

  it('cuenta cuántas se han servido y cuántas han fallado en ese rato', () => {
    const { sucesos, estado } = avanzarCarga(con({}), { tipo: 'adelanta', ms: 300 });
    expect(sucesos).toEqual([{ tipo: 'pasa-el-tiempo', desde: 0, hasta: 300_000, servidas: 2, fallidas: 0 }]);
    expect(estado.ahora).toBe(300_000);
  });

  it('no hace nada si el rato no es un número de milisegundos mayor que cero, o si ya no queda nada', () => {
    const estado = con({});
    for (const ms of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(avanzarCarga(estado, { tipo: 'adelanta', ms }).estado).toBe(estado);
    }
    const { final } = correr(estado);
    expect(avanzarCarga(final, { tipo: 'adelanta', ms: 10 }).estado).toBe(final);
    expect(avanzarCarga(final, { tipo: 'sigue' }).estado).toBe(final);
  });
});

describe('la gráfica', () => {
  it('reparte lo que pasa en tramos y apunta cuántas quedan en pagos al acabar cada uno', () => {
    const { final } = correr(con({ tramoMs: 100 }));
    expect(final.tramos).toEqual([
      { llamadas: 1, servidas: 0, fallidas: 0, enPagos: 1 },
      { llamadas: 2, servidas: 1, fallidas: 0, enPagos: 2 },
      { llamadas: 0, servidas: 1, fallidas: 0, enPagos: 1 },
      { llamadas: 0, servidas: 1, fallidas: 0, enPagos: 0 },
    ]);
  });
});
