import { describe, expect, it } from 'vitest';
import { mesaDelDiagrama } from '#dominio/instrumentos/ins-diagrama-de-ciclos/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import {
  escribirInstruccion,
  leerInstruccion,
} from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';
import { cablesDe, cuando, haCambiado, trozosDe } from './geometria.ts';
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

describe('los cables', () => {
  it('con atajos bajan por la raya entre dos ciclos, y sin ellos, por la casilla de WB', () => {
    const [primero] = cablesDe(alEmpezar('con-atajos-y-sin-ellos'));
    // `lw` tiene el dato al acabar el ciclo 4, y `add` lo gasta en el 5.
    expect(primero).toEqual({ de: 'i2', a: 'i1', clase: 'atajo', llega: 5, camino: 'M384 26h16V126h16' });
    const [sinAtajos] = cablesDe(alEmpezar('con-atajos-y-sin-ellos', true));
    expect(sinAtajos).toMatchObject({ clase: 'banco', llega: 5, camino: 'M450 26V126' });
  });

  it('el dato viaja en el ciclo en que se usa, y no antes', () => {
    const estado = enElCiclo(alEmpezar('hacer-de-compilador'), 4);
    const paso = motor.reducir(estado, { tipo: 'avanzar' });
    expect(viajes({ sucesos: paso.sucesos, estado: paso.estado })).toEqual([
      { desde: 'i1/mem', hacia: 'i2/ex', que: 'a0' },
    ]);
    expect(viajes({ sucesos: [], estado: paso.estado })).toEqual([]);
  });
});

describe('cambiar el programa', () => {
  it('se puede volver al del principio en cuanto se mueve una línea', () => {
    const estado = alEmpezar('dos-parejas');
    expect(haCambiado(estado)).toBe(false);
    const movido = motor.reducir(estado, { tipo: 'mover', linea: 'i6', a: 2 }).estado;
    expect(haCambiado(movido)).toBe(true);
    expect(haCambiado(motor.reducir(movido, { tipo: 'volver-al-original' }).estado)).toBe(false);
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
