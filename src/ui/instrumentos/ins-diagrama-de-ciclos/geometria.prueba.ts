import { describe, expect, it } from 'vitest';
import { mesaDelDiagrama } from '#dominio/instrumentos/ins-diagrama-de-ciclos/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import {
  escribirInstruccion,
  leerInstruccion,
} from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';
import { cablesDe, ciclosDeLaRegla, cuando, laQueEspera, tirasDe, trozosDe } from './geometria.ts';
import { viajes } from './viajes.ts';

function alEmpezar(escena: string, sinAtajos = false): Estado {
  const una = mesaDelDiagrama.escenarios.find(({ id }) => id === escena);
  if (una === undefined) throw new Error(`No hay ninguna escena «${escena}»`);
  return motor.iniciar(sinAtajos ? { ...una.configuracion, atajos: false } : una.configuracion);
}

function enElCiclo(estado: Estado, ciclo: number): Estado {
  let ahora = estado;
  while (ahora.ciclo < ciclo) ahora = motor.reducir(ahora, { tipo: 'avanzar' }).estado;
  return ahora;
}

const instruccion = (texto: string) => {
  const leida = leerInstruccion(texto);
  if (leida === null) throw new Error(`No se entiende «${texto}»`);
  return leida;
};

describe('el texto de una instrucción', () => {
  it.each(['add t1, t0, a1', 'addi a1, a1, 9', 'lw t0, -4(a0)', 'sw t2, 8(a0)', 'xor a0, a0, zero'])(
    'se parte sin perder una letra: %s',
    (texto) => {
      const trozos = trozosDe(instruccion(texto));
      expect(trozos.map((trozo) => trozo.texto).join('')).toBe(texto);
      expect(escribirInstruccion(instruccion(texto))).toBe(texto);
    },
  );

  it('cada registro sabe en qué hueco va, también en un almacenamiento, que se escribe al revés', () => {
    const huecos = (texto: string) =>
      trozosDe(instruccion(texto)).flatMap(({ registro }) =>
        registro === null ? [] : [`${registro.hueco} ${registro.cual}`],
      );
    expect(huecos('sw t2, 8(a0)')).toEqual(['rs2 t2', 'rs1 a0']);
    expect(huecos('sub t2, t1, a2')).toEqual(['rd t2', 'rs1 t1', 'rs2 a2']);
  });
});

describe('las tiras', () => {
  const enDosPalabras = (estado: Estado) =>
    tirasDe(estado).map(({ entra, dura, libres }) => `${entra} ${dura} ${libres}`);

  it('cada una empieza en el ciclo en que entra y dura lo que tarda', () => {
    // La suma espera un ciclo a la carga, y la de detrás, otro a que la suma se mueva. Lo que hace la suma no lo usa la
    // siguiente, sino la otra, y su cable sale un ciclo más tarde.
    expect(enDosPalabras(alEmpezar('hacer-de-compilador'))).toEqual(['0 5 4', '1 6 5', '2 6 4', '4 5 5']);
  });

  it('los ciclos de más dicen por quién se espera, o nada si es que la de delante no se mueve', () => {
    const [, suma, siguiente] = tirasDe(alEmpezar('hacer-de-compilador'));
    const deMas = (una: typeof suma) =>
      una?.casillas.flatMap(({ etapa, ciclos, espera }) =>
        espera === null ? [] : [`${etapa} ${ciclos} «${espera}»`],
      );
    expect(deMas(suma)).toEqual(['ID 2 «a0»']);
    expect(deMas(siguiente)).toEqual(['IF 2 «»']);
  });

  it('la punta del cable va en EX si llega por un atajo, y en ID si llega por el banco', () => {
    const puntas = (estado: Estado) =>
      tirasDe(estado).map(({ casillas }) =>
        casillas.flatMap(({ etapa, llega }) => (llega === null ? [] : [`${etapa} ${llega}`])).join(),
      );
    expect(puntas(alEmpezar('con-atajos-y-sin-ellos'))).toEqual(['', 'EX atajo', 'EX atajo', '']);
    expect(puntas(alEmpezar('con-atajos-y-sin-ellos', true))).toEqual(['', 'ID banco', 'ID banco', '']);
  });
});

describe('la regla', () => {
  it('mide lo que tardaba el programa del principio, aunque ahora tarde menos', () => {
    const estado = alEmpezar('dos-parejas');
    const movido = ['i6', 'i5'].reduce(
      (antes, linea) => motor.reducir(antes, { tipo: 'mover', linea, a: 2 }).estado,
      estado,
    );
    expect([estado.diagrama.ciclos, movido.diagrama.ciclos]).toEqual([14, 12]);
    expect(ciclosDeLaRegla(movido, false)).toBe(14);
  });

  it('es la misma con atajos y sin ellos, para poder compararlos', () => {
    const reglas = [false, true].map((sin) =>
      ciclosDeLaRegla(alEmpezar('con-atajos-y-sin-ellos', sin), true),
    );
    expect(reglas).toEqual([12, 12]);
  });
});

describe('los cables', () => {
  it('por un atajo se sale al acabar un ciclo y se entra al empezar el siguiente', () => {
    const [primero] = cablesDe(alEmpezar('con-atajos-y-sin-ellos'));
    // `lw` tiene el dato al acabar el ciclo 4, y `add` lo gasta en el 5.
    expect(primero).toEqual({ de: 'i2', a: 'i1', clase: 'atajo', llega: 5, camino: 'M412 100V60H388V52' });
  });

  it('si hay otra tira en medio, la cruza por la raya entre dos ciclos', () => {
    const cable = cablesDe(alEmpezar('hacer-de-compilador')).find(({ de, a }) => de === 'i4' && a === 'i2');
    expect(cable?.camino).toBe('M612 300V292H600V160H588V152');
  });

  it('por el banco va dentro del mismo ciclo: se escribe en la primera mitad y se lee en la segunda', () => {
    const [primero] = cablesDe(alEmpezar('con-atajos-y-sin-ellos', true));
    expect(primero).toMatchObject({ clase: 'banco', llega: 5, camino: 'M488 100V60H412V52' });
  });

  it('el dato viaja en el ciclo en que se usa, y no antes', () => {
    const estado = enElCiclo(alEmpezar('hacer-de-compilador'), 4);
    const paso = motor.reducir(estado, { tipo: 'avanzar' });
    expect(viajes({ sucesos: paso.sucesos, estado: paso.estado })).toEqual([
      { desde: 'i1', hacia: 'i2', que: 'a0' },
    ]);
    expect(viajes({ sucesos: [], estado: paso.estado })).toEqual([]);
  });
});

describe('cambiar el programa', () => {
  it('en la mano está la que hace perder ciclos, y si no hay ninguna, la primera', () => {
    const estado = alEmpezar('hacer-de-compilador');
    expect(laQueEspera(estado)?.id).toBe('i2');
    const { estado: arreglado } = motor.reducir(estado, { tipo: 'mover', linea: 'i3', a: 1 });
    expect(arreglado.diagrama.burbujas).toBe(0);
    expect(laQueEspera(arreglado)?.id).toBe('i1');
  });

  it('una etapa está por llegar, ahora o hecha', () => {
    const estado = enElCiclo(alEmpezar('hacer-de-compilador'), 3);
    const [fila] = estado.diagrama.filas;
    if (fila === undefined) throw new Error('No hay filas');
    expect([cuando(fila, 'ID', 3), cuando(fila, 'EX', 3), cuando(fila, 'MEM', 3)]).toEqual([
      'hecha',
      'ahora',
      'luego',
    ]);
  });
});
