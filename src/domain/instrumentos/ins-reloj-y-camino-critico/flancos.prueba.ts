import { describe, expect, it } from 'vitest';
import { flancosDe } from './flancos.ts';
import { estaSumando, motor, periodoMinimo, porCambiar } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function dar(configuracion: Configuracion, pasos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < pasos; i += 1) ({ estado } = motor.reducir(estado, { tipo: 'paso' }));
  return estado;
}

const hastaElFinal = (configuracion: Configuracion): Estado =>
  dar(configuracion, configuracion.periodo * (configuracion.lista.length + 1));

const CINCO: Configuracion = { cifras: 4, periodo: 8, lista: [5, 3, 1, 4, 2] };

describe('lo que recuerda de los pasos anteriores', () => {
  it('apunta en cada uno cómo estaba el reloj y si el sumador seguía trabajando', () => {
    expect(motor.iniciar(CINCO).historia).toEqual([]);
    const estado = dar(CINCO, 13);
    expect(estado.historia).toHaveLength(13);
    // Sube en el paso 8 y baja a mitad del periodo.
    expect(estado.historia.map(({ reloj }) => reloj)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0]);
    // El 5 y el 0 no se llevan nada, y la suma acaba enseguida.
    expect(estado.historia.slice(0, 8).map(({ sumando }) => sumando)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(estaSumando(motor.iniciar(CINCO))).toBe(true);
    expect(estaSumando(dar(CINCO, 7))).toBe(false);
  });
});

describe('las cifras a las que les queda por cambiar', () => {
  const sumaLarga: Configuracion = { cifras: 8, periodo: 30, lista: [255, 1] };
  const delSumador = (estado: Estado): readonly number[] =>
    [...porCambiar(estado)].filter((id) => id.startsWith('sumador/')).map((id) => Number(id.at(-1)));

  it('el acarreo las recorre de la que menos pesa a la que más', () => {
    // Empieza la segunda suma, y tres pasos después el registro enseña el 255.
    const visitas = [36, 40, 44, 48].map((paso) => delSumador(dar(sumaLarga, paso)));
    for (const pendientes of visitas) expect(pendientes.length).toBeGreaterThan(0);
    const masAlta = visitas.map((pendientes) => Math.max(...pendientes));
    expect(masAlta).toEqual(masAlta.toSorted((una, otra) => una - otra));
    expect(new Set(masAlta).size).toBe(4);
  });

  it('no queda ninguna cuando todo está quieto, y las del sumador se acaban a la vez que la suma', () => {
    for (let paso = 0; paso < 60; paso += 1) {
      const estado = dar(sumaLarga, paso);
      expect(delSumador(estado).length > 0).toBe(estaSumando(estado));
    }
    expect([...porCambiar(dar(sumaLarga, 29))]).toEqual([]);
  });

  it('justo después del flanco, son las del registro que copian algo distinto', () => {
    const registro = [...porCambiar(dar({ ...sumaLarga, lista: [5, 1] }, 31))].filter((id) =>
      id.startsWith('registro/'),
    );
    expect(registro).toEqual(['registro/cifra-0', 'registro/cifra-2']);
  });

  it('si el registro copia lo que ya tenía, ninguna de sus cifras va a enseñar otra cosa', () => {
    // El último flanco guarda 15 encima de 15.
    for (const paso of [96, 95]) expect([...porCambiar(dar({ ...CINCO, periodo: 16 }, paso))]).toEqual([]);
  });
});

describe('los flancos', () => {
  it('cada uno dice qué se guardó y si la suma llevaba dos pasos quieta', () => {
    expect(flancosDe(dar(CINCO, 7))).toEqual([]);
    expect(flancosDe(hastaElFinal(CINCO))).toEqual([
      { paso: 8, aTiempo: true, guarda: 5, correcto: 5 },
      { paso: 16, aTiempo: false, guarda: 7, correcto: 8 },
      { paso: 24, aTiempo: false, guarda: 14, correcto: 9 },
      { paso: 32, aTiempo: false, guarda: 11, correcto: 13 },
      { paso: 40, aTiempo: false, guarda: 13, correcto: 15 },
      { paso: 48, aTiempo: false, guarda: undefined, correcto: 15 },
    ]);
  });

  it('con el periodo mínimo llegan todos a tiempo', () => {
    for (const lista of [
      [5, 3, 1, 4, 2],
      [15, 1, 15],
      [7, 2, 7],
    ]) {
      const flancos = flancosDe(hastaElFinal({ cifras: 4, periodo: periodoMinimo(4), lista }));
      expect(flancos.every(({ aTiempo }) => aTiempo)).toBe(true);
    }
  });

  it('si las sumas llegan a tiempo, lo guardado es lo que tenía que ser', () => {
    let vistos = 0;
    for (let periodo = 10; periodo <= 16; periodo += 1)
      for (let caso = 0; caso < 256; caso += 7) {
        const flancos = flancosDe(
          hastaElFinal({ cifras: 4, periodo, lista: [caso % 16, Math.floor(caso / 16), 1] }),
        );
        const primeroTarde = flancos.findIndex(({ aTiempo }) => !aTiempo);
        for (const { guarda, correcto } of flancos.slice(0, primeroTarde < 0 ? -1 : primeroTarde)) {
          vistos += 1;
          expect(guarda).toBe(correcto);
        }
      }
    expect(vistos).toBeGreaterThan(300);
  });

  it('con nueve pasos el reloj baja tan pronto que una suma que llega a tiempo puede no guardarse', () => {
    const [, segundo] = flancosDe(hastaElFinal({ cifras: 4, periodo: 9, lista: [5, 1, 1] }));
    expect(segundo).toEqual({ paso: 18, aTiempo: true, guarda: null, correcto: 6 });
  });
});
