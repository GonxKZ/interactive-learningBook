import { describe, expect, it } from 'vitest';
import { mesaDelRegistro } from '#dominio/instrumentos/ins-registro-de-perifericos/instrumento.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-registro-de-perifericos/motor.ts';
import { interpretar } from '#dominio/instrumentos/ins-registro-de-perifericos/programa.ts';
import { casillasDelBus, enCorto, enLetraYFlecha, loDeFuera, registrosQueLee, viajes } from './reparto.ts';

const { iniciar, reducir } = mesaDelRegistro.motor;

const PROGRAMA: Accion = { tipo: 'programa' };

const con = (escrito: string, resto: Partial<Configuracion> = {}): Configuracion => {
  const leido = interpretar(escrito);
  if ('error' in leido) throw new Error(leido.error);
  return {
    programa: leido.programa,
    conVolatile: true,
    luces: 0,
    avisos: 0,
    letra: null,
    fuera: [],
    ...resto,
  };
};

const viajesAl = (anterior: Estado, accion: Accion) => {
  const { sucesos } = reducir(anterior, accion);
  return viajes({ anterior, sucesos });
};

const tras = (configuracion: Configuracion, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => reducir(estado, accion).estado, iniciar(configuracion));

describe('el sitio que se guarda', () => {
  it('tiene un hueco por cada registro que se lee, sin repetir y en orden', () => {
    const estado = iniciar(con('AVISOS |= 1;\nx = DATO;\nx = AVISOS;\nPONER = 1;'));
    expect(registrosQueLee(estado)).toEqual(['AVISOS', 'DATO']);
  });

  it('no guarda copia de lo que el compilador no lee', () => {
    const estado = iniciar(con('PONER = 1;\nLUCES;', { conVolatile: false }));
    expect(registrosQueLee(estado)).toEqual([]);
  });
});

describe('los accesos que habrá en el bus', () => {
  it('tienen un sitio cada uno, y dos si es una espera', () => {
    const estado = iniciar(con('PONER = 1;\nwhile ((ESTADO & 1) == 0) {}\nx = DATO;\nLUCES |= 4;'));
    expect(casillasDelBus(estado)).toBe(6);
  });

  it('no cuentan los que el compilador borra', () => {
    expect(casillasDelBus(iniciar(con('LUCES = 1;\nLUCES = 0;', { conVolatile: false })))).toBe(1);
  });

  it.each(mesaDelRegistro.escenarios.map(({ id, configuracion }) => ({ id, configuracion })))(
    'no se quedan cortos en la escena «$id»',
    ({ configuracion }) => {
      let estado = iniciar(configuracion);
      const sitio = casillasDelBus(estado);
      for (let paso = 0; paso < 40; paso++) {
        const accion = mesaDelRegistro.motor.siguiente(estado);
        if (accion === null) break;
        estado = reducir(estado, accion).estado;
      }
      expect(estado.bus.length).toBeLessThanOrEqual(sitio);
    },
  );

  it('los viejos se quedan en una flecha y la inicial de su registro', () => {
    expect(enLetraYFlecha({ hace: 'leer', registro: 'DATO', veces: 1 })).toBe('↑D');
    expect(enLetraYFlecha({ hace: 'escribir', registro: 'PONER', veces: 1 })).toBe('↓P');
    expect(enLetraYFlecha({ hace: 'leer', registro: 'ESTADO', veces: 3 })).toBe('↑E×3');
  });
});

describe('lo de fuera', () => {
  const configuracion = con('LUCES |= 1;', {
    fuera: [
      { suceso: { tipo: 'enciende', bits: 2 }, tras: 1 },
      { suceso: { tipo: 'avisa', pata: 3 }, tras: 2 },
    ],
  });

  it('está entero desde el principio y se marca lo que ya ha ocurrido', () => {
    const estado = tras(configuracion, { tipo: 'fuera', suceso: { tipo: 'enciende', bits: 2 } });
    expect(loDeFuera(estado, configuracion)).toEqual([
      { id: 'fuera/enciende-2', que: 'LUCES |= 2', porLlegar: false },
      { id: 'fuera/avisa-3', que: 'pata 3', porLlegar: true },
    ]);
  });
});

describe('un suceso en corto', () => {
  it.each([
    [{ tipo: 'enciende', bits: 0x81 }, 'LUCES |= 0x81'],
    [{ tipo: 'avisa', pata: 0 }, 'pata 0'],
    [{ tipo: 'letra', letra: 0x56 }, 'letra «V»'],
    [{ tipo: 'letra', letra: 0x0a }, 'byte 0x0a'],
  ] as const)('%o es «%s»', (suceso, dice) => {
    expect(enCorto(suceso)).toBe(dice);
  });
});

describe('lo que viaja', () => {
  it('al leer, el valor va del registro a su copia', () => {
    expect(viajesAl(iniciar(con('x = LUCES;', { luces: 5 })), PROGRAMA)).toEqual([
      { desde: 'luces', hacia: 'procesador/luces', que: '0x05' },
    ]);
  });

  it('al leer DATO viaja la letra que había antes de llevársela', () => {
    expect(viajesAl(iniciar(con('x = DATO;', { letra: 0x56 })), PROGRAMA)).toEqual([
      { desde: 'dato', hacia: 'procesador/dato', que: '0x56' },
    ]);
  });

  it('en una espera viaja lo que se ha mirado', () => {
    expect(viajesAl(iniciar(con('while ((ESTADO & 1) == 0) {}', { letra: 0x56 })), PROGRAMA)).toEqual([
      { desde: 'estado', hacia: 'procesador/estado', que: '1' },
    ]);
  });

  it('una constante sale de su línea y un valor calculado, de la copia', () => {
    expect(viajesAl(tras(con('PONER = 1;\nPONER = 2;'), PROGRAMA), PROGRAMA)).toEqual([
      { desde: 'programa/sentencia-2', hacia: 'poner', que: '0x02' },
    ]);
    expect(viajesAl(tras(con('LUCES |= 1;', { luces: 4 }), PROGRAMA), PROGRAMA)).toEqual([
      { desde: 'procesador/luces', hacia: 'luces', que: '0x05' },
    ]);
  });

  it('decidir con la copia no mueve nada', () => {
    const configuracion = con('while ((ESTADO & 1) == 0) {}', { conVolatile: false });
    expect(viajesAl(tras(configuracion, PROGRAMA), PROGRAMA)).toEqual([]);
  });

  it.each([
    [{ tipo: 'enciende', bits: 2 }, 'fuera/enciende-2', 'luces', '0x02'],
    [{ tipo: 'avisa', pata: 3 }, 'fuera/avisa-3', 'avisos', 'pata 3'],
    [{ tipo: 'letra', letra: 0x56 }, 'fuera/letra-86', 'dato', '0x56'],
  ] as const)('lo de fuera entra en su registro (%o)', (suceso, desde, hacia, que) => {
    const anterior = iniciar(con('LUCES;', { fuera: [{ suceso, tras: 0 }] }));
    expect(viajesAl(anterior, { tipo: 'fuera', suceso })).toEqual([{ desde, hacia, que }]);
  });

  it('la letra que se pierde también llega hasta el registro', () => {
    const suceso = { tipo: 'letra', letra: 0x57 } as const;
    const anterior = iniciar(con('LUCES;', { letra: 0x56, fuera: [{ suceso, tras: 0 }] }));
    expect(viajesAl(anterior, { tipo: 'fuera', suceso })).toEqual([
      { desde: 'fuera/letra-87', hacia: 'dato', que: '0x57' },
    ]);
  });

  it('lo que provoca el lector sin estar previsto no viaja desde ningún sitio', () => {
    const anterior = iniciar(con('LUCES;'));
    expect(viajesAl(anterior, { tipo: 'fuera', suceso: { tipo: 'avisa', pata: 1 } })).toEqual([]);
  });
});
