import { describe, expect, it } from 'vitest';
import type {
  ConfiguracionDeCarriles,
  EstadoDeCarriles,
} from '#dominio/instrumentos/ins-particulas-versiones/carriles.ts';
import { carrilesDe } from '#dominio/instrumentos/ins-particulas-versiones/carriles.ts';
import { motor } from '#dominio/instrumentos/ins-particulas-versiones/motor.ts';
import type { Configuracion, Estado, Suceso } from '#dominio/instrumentos/ins-particulas-versiones/motor.ts';
import { ajustes } from './ajustes.ts';
import { aprovechados, planoDe, tiraDe } from './geometria.ts';
import { viajesDe } from './viajes.ts';

function recorrer(
  configuracion: Configuracion,
  pasos: number,
): { estado: Estado; sucesos: readonly Suceso[] } {
  let ahora: { estado: Estado; sucesos: readonly Suceso[] } = {
    estado: motor.iniciar(configuracion),
    sucesos: [],
  };
  for (let dados = 0; dados < pasos; dados += 1) ahora = motor.reducir(ahora.estado, { tipo: 'avanza' });
  return ahora;
}

const DIEZ: ConfiguracionDeCarriles = { que: 'empujar', cuantas: 36, semilla: 11, version: 'P7', celda: 4 };
function carriles(pasos: number, cambia: Partial<ConfiguracionDeCarriles> = {}): EstadoDeCarriles {
  const { estado } = recorrer({ ...DIEZ, ...cambia }, pasos);
  if (estado.que !== 'empujar') throw new Error('no son carriles');
  return estado;
}

describe('la caja', () => {
  it('pinta cada celda donde está, con la fila 0 abajo, y señala las nueve que se miran', () => {
    const { lado, celdas } = planoDe(carriles(0));
    expect(lado).toBe(3);
    expect(celdas[0]).toMatchObject({ x: 0, y: 2, ancho: 1, alto: 1, mira: true, suya: false });
    expect(celdas[4]).toMatchObject({ x: 1, y: 1, suya: true });
    expect(planoDe(carriles(0, { celda: 8 })).celdas.filter(({ mira }) => mira)).toHaveLength(4);
  });

  it('sale una raya a cada una de las que suman, y a nadie más', () => {
    for (const pasos of [1, 12, 20, 40, 60]) {
      const estado = carriles(pasos);
      const suman = carrilesDe(estado).flatMap((carril) =>
        carril.como === 'suma' ? [carril.particula] : [],
      );
      expect(planoDe(estado).empujones.map(({ id }) => id)).toEqual(suman);
    }
  });

  it('separa las de la celda que están en el registro de las que están en el otro bloque', () => {
    const cuantas = (pasos: number, papel: string): number =>
      planoDe(carriles(pasos)).puntos.filter((punto) => punto.papel === papel).length;
    // La celda va del sitio 13 al 22: tres en el primer bloque y siete en el segundo.
    expect([cuantas(1, 'en-el-registro'), cuantas(1, 'en-la-celda'), cuantas(1, 'apagada')]).toEqual([
      3, 7, 13,
    ]);
    expect([cuantas(37, 'en-el-registro'), cuantas(37, 'en-la-celda'), cuantas(37, 'apagada')]).toEqual([
      7, 3, 9,
    ]);
  });

  it('la que pasa viene de donde estaba la anterior', () => {
    expect(planoDe(carriles(0))).toMatchObject({ pasa: null, venia: null, empujones: [] });
    expect(planoDe(carriles(1)).venia).toBeNull();
    expect(planoDe(carriles(6)).venia).toEqual(planoDe(carriles(5)).pasa);
  });
});

describe('la memoria', () => {
  it('el marco empieza en la celda en P6 y de dieciséis en dieciséis en P7', () => {
    expect(tiraDe(carriles(1, { version: 'P6' })).ventana).toEqual({ desde: 13, cuantos: 10 });
    expect([1, 37].map((pasos) => tiraDe(carriles(pasos)).ventana)).toEqual([
      { desde: 0, cuantos: 16 },
      { desde: 16, cuantos: 16 },
    ]);
    expect(
      tiraDe(carriles(0))
        .sitios.filter(({ empieza }) => empieza)
        .map(({ sitio }) => sitio),
    ).toEqual([16, 32]);
  });

  it('una celda vacía no carga nada', () => {
    expect(tiraDe(carriles(0, { celda: 6, version: 'P6' })).ventana.cuantos).toBe(0);
  });
});

it('los carriles que pasan son dieciséis por vuelta', () => {
  expect(aprovechados(carriles(0))).toEqual({ suman: 0, pasados: 0, faltan: 1152 });
  const { suman, pasados, faltan } = aprovechados(carriles(72));
  expect([pasados, faltan]).toEqual([1152, 0]);
  expect(suman).toBe(aprovechados(carriles(36, { version: 'P6' })).suman);
});

describe('los viajes', () => {
  const de = (hilos: 1 | 2, pasos: number) =>
    viajesDe(recorrer({ que: 'repartir', cuantas: 16, semilla: 2026, hilos }, pasos));

  it('al contar va un uno, y al dar sitio, la partícula', () => {
    expect(de(1, 1)).toEqual([{ desde: 'llegada/p-0', hacia: 'cuentas-0/celda-0', que: '+1' }]);
    expect(de(1, 25)).toEqual([{ desde: 'llegada/p-4', hacia: 'repartidas/sitio-8', que: '4' }]);
    expect(de(2, 1)).toHaveLength(2);
  });

  it('al acumular, el sitio pasa por los dos hilos antes de cambiar de celda', () => {
    expect(de(1, 17)).toEqual([]);
    expect(de(2, 11)).toEqual([
      { desde: 'cuentas-1/celda-1', hacia: 'cuentas-0/celda-2', que: '8', tramo: [0, 0.5] },
      { desde: 'cuentas-0/celda-2', hacia: 'cuentas-1/celda-2', que: '9', tramo: [0.5, 1] },
    ]);
  });

  it('en los carriles no viaja nada', () => {
    expect(viajesDe(recorrer(DIEZ, 3))).toEqual([]);
  });
});

it('la versión y la celda solo se ofrecen con los carriles delante', () => {
  const reparto: Configuracion = { que: 'repartir', cuantas: 16, semilla: 2026, hilos: 1 };
  const salen = (configuracion: Configuracion): readonly string[] =>
    ajustes.filter(({ disponible }) => disponible?.(configuracion) ?? true).map(({ id }) => id);
  expect(salen(reparto)).toEqual(['semilla']);
  expect(salen(DIEZ)).toEqual(['version', 'celda', 'semilla']);
});
