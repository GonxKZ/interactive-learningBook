import { describe, expect, it } from 'vitest';
import { mesaDelCuelloDeBotella } from '#dominio/instrumentos/ins-cuello-de-botella/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-cuello-de-botella/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { ajustables, ajustes } from './ajustes.ts';
import { memoriasDe, pasoDeLaCuenta } from './geometria.ts';
import { viajes } from './viajes.ts';

const { motor, escenarios } = mesaDelCuelloDeBotella;

function configuracionDe(id: string): Configuracion {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena «${id}»`);
  return escena.configuracion;
}

/** El estado después de unos cuantos turnos, con lo que viaja en el último. */
function trasTurnos(
  configuracion: Configuracion,
  turnos: number,
): { readonly estado: Estado; readonly viajan: readonly Viaje[] } {
  let estado = motor.iniciar(configuracion);
  let viajan: readonly Viaje[] = [];
  for (let turno = 0; turno < turnos; turno += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    viajan = viajes(paso);
  }
  return { estado, viajan };
}

const escritos = (viajan: readonly Viaje[]): readonly string[] =>
  viajan.map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`);

describe('las memorias que se dibujan', () => {
  it('con un tubo hay una, con sus órdenes, su suma y su lista', () => {
    const memorias = memoriasDe(motor.iniciar(configuracionDe('el-bucle')));
    expect(memorias.map(({ id, tubo }) => [id, tubo])).toEqual([['memoria', 'tubo']]);
    const [memoria] = memorias;
    expect(memoria?.celdas).toHaveLength(16);
    expect(memoria?.celdas.slice(0, 2).map(({ orden }) => orden)).toEqual(['LOAD 10', 'JZ 15']);
    expect(memoria?.celdas.map(({ nombre }) => nombre).slice(8)).toEqual([
      null,
      'suma',
      'lista',
      'lista',
      'lista',
      'lista',
      'lista',
      null,
    ]);
  });

  it('con dos, las órdenes solo se leen como órdenes en la suya', () => {
    const { estado } = trasTurnos(configuracionDe('bucle-partido'), 9);
    const [deOrdenes, deDatos] = memoriasDe(estado);
    expect(deOrdenes?.celdas[0]).toMatchObject({ numero: 26, orden: 'LOAD 10' });
    expect(deDatos?.celdas.every(({ orden }) => orden === null)).toBe(true);
  });

  it('señalan la celda que se toca, y una sola en cada tubo', () => {
    for (const { configuracion } of escenarios) {
      for (let turnos = 0; turnos <= 20; turnos += 1) {
        const { estado } = trasTurnos(configuracion, turnos);
        for (const { viaje, celdas } of memoriasDe(estado)) {
          const tocadas = celdas.filter(({ toca }) => toca !== null);
          expect(tocadas.map(({ celda }) => celda)).toEqual(viaje === null ? [] : [viaje.celda]);
        }
      }
    }
  });
});

describe('lo que viaja', () => {
  it('cada palabra pasa por su tubo camino del procesador', () => {
    const { viajan } = trasTurnos(configuracionDe('el-bucle'), 1);
    expect(viajan).toEqual([
      { desde: 'memoria', hacia: 'tubo', que: '26', tramo: [0, 0.5] },
      { desde: 'tubo', hacia: 'procesador', que: '26', tramo: [0.5, 1] },
    ]);
  });

  it('al guardar va al revés', () => {
    const alGuardar = Array.from({ length: 14 }, (_, turno) =>
      trasTurnos(configuracionDe('el-bucle'), turno + 1),
    )
      .map(({ viajan }) => escritos(viajan))
      .filter(([primero]) => primero?.startsWith('procesador') === true);
    expect(alGuardar).toEqual([
      ['procesador → tubo: 5', 'tubo → memoria: 5'],
      ['procesador → tubo: 27', 'tubo → memoria: 27'],
    ]);
  });

  it('con dos tubos van dos palabras a la vez, cada una por el suyo', () => {
    const { viajan } = trasTurnos(configuracionDe('dos-tubos'), 2);
    expect(viajan.map(({ desde }) => desde)).toEqual([
      'memoria-de-ordenes',
      'tubo-de-ordenes',
      'memoria-de-datos',
      'tubo-de-datos',
    ]);
  });

  it('con la máquina parada no viaja nada', () => {
    const { estado } = trasTurnos(configuracionDe('sin-bucle'), 100);
    expect(motor.siguiente(estado)).toBeNull();
    const parada = motor.reducir(estado, { tipo: 'turno' });
    expect(viajes(parada)).toEqual([]);
  });
});

describe('las tres cuentas', () => {
  it('caben en su barra en todas las escenas', () => {
    for (const { configuracion } of escenarios) {
      const { estado } = trasTurnos(configuracion, 100);
      const paso = pasoDeLaCuenta(estado.turnos);
      for (const cuantas of Object.values(estado.cuenta)) expect(cuantas * paso).toBeLessThanOrEqual(1);
    }
    expect(pasoDeLaCuenta(0)).toBe(1);
  });
});

describe('la lista', () => {
  const [ajuste] = ajustes;
  if (ajuste?.clase !== 'texto') throw new Error('La lista se escribe');
  const poner = (escrito: string) => ajuste.poner(configuracionDe('el-bucle'), escrito);

  it('admite de uno a cinco números, separados como se quiera', () => {
    expect(ajuste.leer(configuracionDe('el-bucle'))).toBe('5 3 1 4 2');
    expect(poner('7, 255')).toMatchObject({ lista: [7, 255] });
    expect(poner(' 9;8  7 ')).toMatchObject({ lista: [9, 8, 7] });
  });

  it.each([
    ['', 'La lista necesita entre 1 y 5 números.'],
    ['1 2 3 4 5 6', 'La lista necesita entre 1 y 5 números.'],
    ['3 siete', '«siete» no es un número del 1 al 255.'],
    ['256', '«256» no es un número del 1 al 255.'],
    ['-1', '«-1» no es un número del 1 al 255.'],
    ['4 0 2', 'Con un 0 en medio, el programa creería que la lista acaba ahí.'],
  ])('con «%s» dice qué falla', (escrito, error) => {
    expect(poner(escrito)).toEqual({ error });
  });

  it('se cambia solo donde hay una historia', () => {
    for (const id of ajustables) expect(escenarios.find((una) => una.id === id)?.comparar).toBeUndefined();
  });
});
