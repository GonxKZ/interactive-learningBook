import { describe, expect, it } from 'vitest';
import { faltaAlgunPaso, LIMITES, pasosQueTocan, POLITICAS, proximaImagen } from './estado.ts';
import type { Accion, Configuracion, Estado, Politica } from './estado.ts';
import { desfase, motor, repetirLaPartida } from './motor.ts';

const configuracion: Configuracion = {
  politica: 'fijo',
  nivel: 'llano',
  paso: 0.01,
  hercios: 50,
  costeDelPaso: 100,
  costeDeDibujar: 1000,
  tope: null,
  tirones: [],
  teclas: [],
  hasta: 200_000,
};
const de = (cambios: Partial<Configuracion> = {}): Estado => motor.iniciar({ ...configuracion, ...cambios });

const SEGUIR: Accion = { tipo: 'seguir' };
const seguir = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const tipos = (estado: Estado, accion: Accion = SEGUIR) =>
  motor.reducir(estado, accion).sucesos.map(({ tipo }) => tipo);

function hastaElFinal(estado: Estado): Estado {
  let actual = estado;
  while (motor.siguiente(actual) !== null) actual = seguir(actual, SEGUIR);
  return actual;
}
/** Da pasos hasta que toca empezar el fotograma `cual`. */
function hastaElFotograma(estado: Estado, cual: number): Estado {
  let actual = estado;
  while (actual.fotogramas.length < cual - 1 || actual.fase !== 'leer') actual = seguir(actual, SEGUIR);
  return actual;
}
const pasosDados = ({ fotogramas }: Estado): readonly number[] =>
  fotogramas.map(({ pasos: suyos }) => suyos.length);

describe('la pantalla', () => {
  it('enseña la imagen en el siguiente cambio, y si se llega justo, en el que viene después', () => {
    expect(proximaImagen(0, 50)).toBe(20_000);
    expect(proximaImagen(19_999, 50)).toBe(20_000);
    expect(proximaImagen(20_000, 50)).toBe(40_000);
    expect(proximaImagen(20_000, 60)).toBe(33_333);
  });
});

describe('un fotograma', () => {
  it('lee el reloj, da los pasos que caben y dibuja', () => {
    const segundo = hastaElFotograma(de(), 2);
    expect(segundo).toMatchObject({ reloj: 20_000, pasos: 0 });
    expect(tipos(segundo)).toEqual(['leido']);
    const leido = seguir(segundo, SEGUIR);
    expect(leido).toMatchObject({ fase: 'actualizar', leido: 0.02, acumulador: 0.02, reloj: 20_000 });
    const unPaso = seguir(leido, SEGUIR);
    expect(unPaso).toMatchObject({ fase: 'actualizar', pasos: 1, reloj: 20_100, tiempo: 0.01 });
    expect(unPaso.anterior.x).toBe(0);
    const dosPasos = seguir(unPaso, SEGUIR);
    expect(dosPasos).toMatchObject({ fase: 'dibujar', pasos: 2, acumulador: 0, anterior: unPaso.actual });
    const { estado, sucesos } = motor.reducir(dosPasos, SEGUIR);
    expect(estado).toMatchObject({ fase: 'leer', reloj: 40_000 });
    expect(estado.fotogramas[1]?.dibujo).toEqual({
      x: dosPasos.actual.x,
      y: 0,
      alfa: 1,
      instante: dosPasos.tiempo,
      visibleEn: 40_000,
    });
    expect(sucesos).toEqual([
      {
        tipo: 'dibujado',
        politica: 'fijo',
        numero: 2,
        alfa: 1,
        pasos: 2,
        total: 2,
        tarda: 20_000,
        visibleEn: 40_000,
      },
    ]);
  });

  it('empezado, se acaba aunque se pase la hora', () => {
    const final = hastaElFinal(de({ hasta: 100_000 }));
    expect(final.reloj).toBe(100_000);
    expect(final.fase).toBe('leer');
    expect(motor.siguiente(final)).toBeNull();
    // Se puede seguir a mano: la partida no se cierra, solo deja de avanzar sola.
    expect(seguir(final, SEGUIR).fotogramas).toHaveLength(final.fotogramas.length + 1);
  });
});

describe('qué hace cada bucle con 25 ms', () => {
  // Con 40 Hz, el segundo fotograma lee 25 ms.
  const pasosDe = (politica: Politica): readonly number[] =>
    hastaElFotograma(de({ politica, hercios: 40 }), 3).fotogramas[1]?.pasos.map(({ dt }) => dt) ?? [];

  it('el atado da uno de los suyos; el variable, uno de 25', () => {
    expect(pasosDe('atado')).toEqual([0.01]);
    expect(pasosDe('variable')).toEqual([0.025]);
  });

  it('el semifijo los parte y el último dura lo que sobra', () => {
    const [a, b, c, ...mas] = pasosDe('semifijo');
    expect([a, b]).toEqual([0.01, 0.01]);
    expect(c).toBeCloseTo(0.005, 12);
    expect(mas).toEqual([]);
  });

  it('el fijo da dos y guarda cinco, que se juntan con los siguientes', () => {
    expect(pasosDe('fijo')).toEqual([0.01, 0.01]);
    const estado = hastaElFotograma(de({ hercios: 40 }), 3);
    expect(estado.acumulador).toBeCloseTo(0.005, 12);
    expect(pasosDados(hastaElFotograma(estado, 6))).toEqual([0, 2, 3, 2, 3]);
  });

  it.each(POLITICAS)(
    'con el %s, falta algún paso solo si le queda tiempo o no ha dado ninguno',
    (politica) => {
      const estado = de({ politica });
      const deUno = politica === 'atado' || politica === 'variable';
      expect(faltaAlgunPaso({ ...estado, acumulador: 0.01 }, 0)).toBe(true);
      expect(faltaAlgunPaso({ ...estado, acumulador: 0.01 }, 1)).toBe(!deUno);
      expect(faltaAlgunPaso({ ...estado, acumulador: 0.009 }, 0)).toBe(deUno || politica === 'semifijo');
      expect(faltaAlgunPaso({ ...estado, acumulador: 0 }, 0)).toBe(deUno);
    },
  );
});

describe('contar los pasos que tocan', () => {
  it('se cuentan restando, como los da el bucle', () => {
    // Al dividir salen 3. Restando 0,01 dos veces quedan 0,009999999999999998, que ya no llega.
    expect(0.03 / 0.01).toBe(3);
    expect(pasosQueTocan({ ...de(), acumulador: 0.03 })).toBe(2);
  });

  it.each(POLITICAS)('con el %s, se dicen al leer los mismos que se dan después', (politica) => {
    let estado = de({ politica, hercios: 30, tirones: [{ desde: 50_000, dura: 70_000 }] });
    const dichos: number[] = [];
    while (motor.siguiente(estado) !== null) {
      const { estado: despues, sucesos } = motor.reducir(estado, SEGUIR);
      for (const uno of sucesos) if (uno.tipo === 'leido') dichos.push(uno.caben);
      estado = despues;
    }
    expect(dichos).toEqual(pasosDados(estado));
  });
});

describe('interpolar', () => {
  it('dibuja entre los dos últimos pasos, un paso por detrás del reloj', () => {
    const estado = hastaElFotograma(de({ politica: 'interpolado', hercios: 40 }), 3);
    const [, segundo] = estado.fotogramas;
    // Dos pasos y medio: se ve el punto medio entre el primero y el segundo.
    expect(segundo?.dibujo?.alfa).toBeCloseTo(0.5, 12);
    expect(segundo?.dibujo?.x).toBeCloseTo(0.075, 12);
    expect(segundo?.dibujo?.instante).toBeCloseTo(0.015, 12);
  });

  it('antes del primer paso, enseña la salida', () => {
    const [primero] = hastaElFotograma(de({ politica: 'interpolado' }), 2).fotogramas;
    expect(primero?.dibujo).toMatchObject({ x: 0, y: 0, instante: 0 });
  });
});

describe('el tope', () => {
  const conTiron = { tirones: [{ desde: 0, dura: 100_000 }], tope: 0.05 };

  it('tira el tiempo que pasa de él, y la partida se queda atrás', () => {
    const estado = seguir(hastaElFotograma(de(conTiron), 2), SEGUIR);
    const [, segundo] = estado.fotogramas;
    expect(segundo).toMatchObject({ leidoEn: 120_000, lapso: 0.05 });
    expect(segundo?.recortado).toBeCloseTo(0.07, 12);
    expect(estado.acumulador).toBe(0.05);
    expect(Math.abs(desfase(estado))).toBeLessThan(1e-9);
  });

  it('no hace nada si no se llega', () => {
    const [, segundo] = seguir(hastaElFotograma(de({ tope: 0.05 }), 2), SEGUIR).fotogramas;
    expect(segundo).toMatchObject({ lapso: 0.02, recortado: 0 });
  });
});

describe('los tirones', () => {
  it('retrasan el dibujo una vez', () => {
    const estado = hastaElFotograma(de({ tirones: [{ desde: 15_000, dura: 30_000 }] }), 4);
    // El segundo dibuja a los 20 ms y pico, con el tirón ya vencido: 20 + 0,2 + 1 + 30 → 60 ms.
    expect(estado.fotogramas.map(({ dibujo }) => dibujo?.visibleEn)).toEqual([20_000, 60_000, 80_000]);
  });

  it('los que han coincidido se suman, y el lector puede añadir los suyos', () => {
    const casi = seguir(
      de({
        tirones: [
          { desde: 0, dura: 10_000 },
          { desde: 0, dura: 20_000 },
        ],
      }),
      SEGUIR,
    );
    const conOtro = motor.reducir(casi, { tipo: 'tiron', dura: 40_000 });
    expect(conOtro.sucesos).toEqual([{ tipo: 'tiron-pedido', dura: 40_000 }]);
    const { estado, sucesos } = motor.reducir(conOtro.estado, SEGUIR);
    expect(sucesos[0]).toEqual({ tipo: 'tiron', dura: 70_000 });
    expect(estado).toMatchObject({ reloj: 80_000, tironPendiente: 0, tironesPasados: 2 });
  });

  it('los del lector no pasan del límite, ni bajan del mínimo', () => {
    const { maximo, minimo } = LIMITES.tiron;
    expect(seguir(de(), { tipo: 'tiron', dura: 1e12 }, { tipo: 'tiron', dura: 5 }).tironPendiente).toBe(
      maximo,
    );
    expect(seguir(de(), { tipo: 'tiron', dura: NaN }).tironPendiente).toBe(minimo);
  });
});

describe('la tecla', () => {
  it('se mira una vez por fotograma y la usa el primer paso', () => {
    const estado = hastaElFotograma(de({ teclas: [25_000, 30_000] }), 3);
    expect(estado).toMatchObject({ reloj: 40_000, quiereSaltar: false, teclasPulsadas: 0 });
    expect(tipos(estado)).toEqual(['leido', 'tecla']);
    const leida = seguir(estado, SEGUIR);
    expect(leida).toMatchObject({ quiereSaltar: true, teclasPulsadas: 2 });
    const tras = seguir(leida, SEGUIR);
    expect(tras.quiereSaltar).toBe(false);
    expect(tras.actual.vy).toBeCloseTo(7.8, 12);
    expect(tras.fotogramas[2]?.pasos.map(({ salta }) => salta)).toEqual([true]);
  });

  it('no se pierde si el fotograma no da ningún paso', () => {
    // Con pasos de 50 ms y 50 Hz, los fotogramas 2 y 3 no dan ninguno.
    const estado = hastaElFotograma(de({ paso: 0.05, teclas: [10_000] }), 4);
    expect(pasosDados(estado)).toEqual([0, 0, 0]);
    expect(estado.quiereSaltar).toBe(true);
    expect(hastaElFotograma(estado, 5).actual.y).toBeGreaterThan(0);
  });

  it('el lector la pulsa cuando quiere, y dos veces es lo mismo que una', () => {
    const { estado, sucesos } = motor.reducir(de(), { tipo: 'pulsar' });
    expect(sucesos).toEqual([{ tipo: 'pulsada', yaEstaba: false }]);
    expect(estado.quiereSaltar).toBe(true);
    expect(motor.reducir(estado, { tipo: 'pulsar' })).toEqual({
      estado,
      sucesos: [{ tipo: 'pulsada', yaEstaba: true }],
    });
  });
});

describe('la espiral', () => {
  it('si un paso cuesta más de lo que dura, cada fotograma tarda más; con tope, no', () => {
    const lenta = { costeDelPaso: 12_000, costeDeDibujar: 4000, hercios: 60, hasta: 600_000 };
    const dados = pasosDados(hastaElFinal(de(lenta))).slice(1);
    dados.slice(1).forEach((cuantos, lugar) => expect(cuantos).toBeGreaterThan(dados[lugar] ?? 0));
    expect(Math.max(...pasosDados(hastaElFinal(de({ ...lenta, tope: 0.05 }))))).toBeLessThanOrEqual(5);
  });
});

describe('lo que se puede pedir', () => {
  it('se lleva a lo que se puede simular, y lo demás se ordena', () => {
    const { configuracion: ajustada } = de({
      paso: 0,
      hercios: 1e9,
      costeDelPaso: -5,
      costeDeDibujar: NaN,
      tope: 9,
      hasta: 1,
      teclas: [5, 1, 3.4, ...Array<number>(10).fill(9)],
      tirones: [
        { desde: 9, dura: 0 },
        { desde: 2, dura: 1e9 },
      ],
    });
    expect(ajustada).toMatchObject({
      paso: LIMITES.paso.minimo,
      hercios: 240,
      costeDelPaso: 0,
      costeDeDibujar: 0,
      tope: 1,
      hasta: 100_000,
      teclas: [1, 3, 5, 9, 9, 9, 9, 9],
      tirones: [
        { desde: 2, dura: LIMITES.tiron.maximo },
        { desde: 9, dura: LIMITES.tiron.minimo },
      ],
    });
  });
});

describe('los invariantes', () => {
  const cumple = (estado: Estado) => motor.invariantes.map(({ seCumple }) => seCumple(estado));
  const exigibles = (politica: Politica) =>
    motor.invariantes.map(({ exigible }) => exigible?.(de({ politica })) ?? true);

  it('cada bucle responde de lo suyo', () => {
    expect(exigibles('fijo')).toEqual([true, true, true]);
    expect(exigibles('interpolado')).toEqual([true, true, true]);
    expect(exigibles('atado')).toEqual([true, false, true]);
    expect(exigibles('variable')).toEqual([true, true, false]);
    expect(exigibles('semifijo')).toEqual([true, true, false]);
  });

  it('con pasos fijos se cumplen los tres, y la partida se puede repetir', () => {
    const estado = hastaElFinal(de({ teclas: [30_000], hercios: 60 }));
    expect(cumple(estado)).toEqual([true, true, true]);
    expect(repetirLaPartida(estado)).toEqual(estado.actual);
  });

  it('con el paso variable, repetirla con pasos fijos acaba en otro sitio', () => {
    expect(cumple(hastaElFinal(de({ politica: 'variable' })))).toEqual([true, true, false]);
  });

  it('atado, el tiempo de la partida se separa del reloj', () => {
    expect(cumple(hastaElFinal(de({ politica: 'atado' })))).toEqual([true, false, true]);
  });

  it('se rompen si el acumulador se queda con un paso entero o la partida se adelanta', () => {
    const estado = hastaElFotograma(de(), 3);
    expect(cumple({ ...estado, acumulador: 0.01 })[0]).toBe(false);
    expect(cumple({ ...estado, acumulador: -0.001 })[0]).toBe(false);
    expect(cumple({ ...estado, tiempo: estado.tiempo + 0.001 })).toEqual([true, false, true]);
    expect(cumple({ ...estado, actual: { ...estado.actual, x: estado.actual.x + 1e-15 } })[2]).toBe(false);
    expect(cumple({ ...estado, actual: { ...estado.actual, vy: -0 } })[2]).toBe(false);
    expect(cumple({ ...estado, actual: { ...estado.actual, apoyado: false } })[2]).toBe(false);
  });
});

describe('el reloj', () => {
  it('se lee en milisegundos', () => {
    expect(motor.reloj?.momento(hastaElFotograma(de(), 2))).toBe(20_000);
    expect(motor.reloj?.describir(16_667)).toBe('16,7 ms');
  });
});
