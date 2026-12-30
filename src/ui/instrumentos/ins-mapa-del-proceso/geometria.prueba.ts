import { describe, expect, it } from 'vitest';
import { mapaDelProceso } from '#dominio/instrumentos/ins-mapa-del-proceso/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-mapa-del-proceso/instrumento.ts';
import { anchoDe, asomar, filasDe, porNombrar, queGuarda } from './geometria.ts';

const { motor, escenarios } = mapaDelProceso;

/** Una escena, después de unos cuantos pasos de los que da sola. */
function tras(escena: string, pasos: number): Estado {
  const configuracion = escenarios.find(({ id }) => id === escena)?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${escena}»`);
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion !== null) ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

describe('las filas del mapa', () => {
  it('van de arriba abajo, y entre todas cuentan cada byte que hay entre la primera y la última', () => {
    const { regiones } = tras('hasta-main', 20);
    const filas = filasDe(tras('hasta-main', 20));
    expect(filas.map(({ region }) => region.id)).toEqual(regiones.map(({ id }) => id).toReversed());
    const [arriba] = filas;
    const abajo = filas.at(-1);
    const suma = filas.reduce((total, { region, hueco }) => total + region.hasta - region.desde + hueco, 0);
    expect(suma).toBe((arriba?.region.hasta ?? 0) - (abajo?.region.desde ?? 0));
    expect(abajo?.hueco).toBe(0);
  });

  it('las de un mismo archivo van pegadas', () => {
    const delPrograma = filasDe(tras('hasta-main', 4)).filter(({ dueno }) => dueno === 'programa');
    expect(delPrograma.map(({ hueco }) => hueco)).toEqual([0, 0, 0, 0]);
  });

  it('sin nombres, cada una lo gana cuando se acierta, y se pregunta por la más baja', () => {
    const filas = filasDe(tras('sin-nombres', 0));
    expect(filas.every(({ dueno }) => dueno === null)).toBe(true);
    expect(porNombrar(filas)?.id).toBe('programa-0');
    const despues = filasDe(tras('sin-nombres', 1));
    expect(despues.filter(({ dueno }) => dueno === 'programa')).toHaveLength(5);
    expect(porNombrar(despues)?.id).toBe('monton');
    expect(porNombrar(filasDe(tras('sin-nombres', 11)))).toBeUndefined();
  });
});

describe('lo que mide un hueco', () => {
  it('sale en la unidad más grande en la que pasa de uno', () => {
    expect(anchoDe(4096)).toBe('4 KiB');
    expect(anchoDe(1023 * 1024)).toBe('1023 KiB');
    expect(anchoDe(1024 ** 2)).toBe('1 MiB');
    expect(anchoDe(3 * 1024 ** 4)).toBe('3 TiB');
    expect(anchoDe(2 ** 60)).toBe('1 EiB');
    expect(anchoDe(2 ** 74)).toBe('16\u202F384 EiB');
  });

  it('avisa si está redondeado', () => {
    expect(anchoDe(1.5 * 1024 ** 3)).toBe('unos 2 GiB');
    expect(anchoDe(1024 ** 2 + 4096)).toBe('unos 1 MiB');
  });
});

describe('los nombres de las regiones', () => {
  it('ninguna se queda con su identificador', () => {
    for (const { id } of escenarios) {
      for (let paso = 0; paso <= 20; paso += 1) {
        for (const { region } of filasDe(tras(id, paso)))
          expect(queGuarda(region.id)).toMatch(/^(?:vDSO|[a-zéóñ]+)$/u);
      }
    }
  });

  it('dicen lo mismo en los tres archivos', () => {
    expect(['programa-1', 'enlazador-1', 'biblioteca-1'].map(queGuarda)).toEqual(
      Array.from({ length: 3 }, () => 'código'),
    );
    expect(queGuarda('biblioteca-3-cerrada')).toBe('tablas');
    expect(queGuarda('biblioteca-0-resto')).toBe('reserva');
  });
});

describe('cuánto se corre el mapa', () => {
  it('nada si ya se ve, y lo justo si no', () => {
    expect(asomar(40, { arriba: 50, abajo: 90 }, 100)).toBe(40);
    expect(asomar(0, { arriba: 150, abajo: 180 }, 100)).toBe(80);
    expect(asomar(200, { arriba: 150, abajo: 180 }, 100)).toBe(150);
    expect(asomar(0, { arriba: 50, abajo: 400 }, 100)).toBe(50);
    expect(asomar(10, { arriba: -4, abajo: 20 }, 100)).toBe(0);
  });
});
