import { describe, expect, it } from 'vitest';
import { EN_EL_EMULADOR } from './_pruebas/emulador.ts';
import type { Estado, Sitios } from './estado.ts';
import { palabraEn } from './memoria.ts';
import { motor } from './motor.ts';
import { BYTES_DE_PUNTOS, defectoDeSitio, principioDeLosPuntos } from './programa.ts';

const HABITUALES: Sitios = { caja: 0x20000000, quietas: 0x20000800, pila: 0x20002000 };

function ejecutar(sitios: Sitios): Estado {
  let estado = motor.iniciar({ ...sitios, guardia: null });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

describe('el programa del modelo hace lo mismo que el Cortex-M4 emulado', () => {
  it.each(EN_EL_EMULADOR)(
    'con la caja en $caja, quietas en $quietas y la pila en $pila',
    ({ caja, quietas, pila, fallo, enQuietas, ultima, primera }) => {
      const estado = ejecutar({ caja, quietas, pila });
      expect(estado.fallo?.direccion ?? null).toBe(fallo);
      const palabra = (direccion: number) => palabraEn(estado.sram, direccion);
      expect([palabra(caja + 2040), palabra(caja + 2044)]).toEqual(ultima);
      expect([palabra(caja), palabra(caja + 4)]).toEqual(primera);
      // Si el programa no ha llegado a escribir en `quietas`, lo que hay es ruido, y el modelo no lo inventa.
      expect(palabra(quietas) ?? enQuietas).toBe(enQuietas);
      if (fallo === null) expect(estado.cuenta).toBe(enQuietas);
    },
  );
});

describe('dónde se puede poner cada cosa', () => {
  it('los sitios de siempre valen', () => {
    expect(defectoDeSitio(HABITUALES)).toBeNull();
    for (const sitios of EN_EL_EMULADOR) expect(defectoDeSitio(sitios)).toBeNull();
  });

  it('las variables van en múltiplos de 4 y la pila, en múltiplos de 8', () => {
    expect(defectoDeSitio({ ...HABITUALES, quietas: 0x20000802 })).toBe('mal-alineado');
    expect(defectoDeSitio({ ...HABITUALES, caja: 0x20000001, quietas: 0x20000900 })).toBe('mal-alineado');
    expect(defectoDeSitio({ ...HABITUALES, pila: 0x20001ffc })).toBe('mal-alineado');
    expect(defectoDeSitio({ ...HABITUALES, pila: 0.5 })).toBe('mal-alineado');
  });

  it('todo tiene que empezar dentro de la SRAM', () => {
    expect(defectoDeSitio({ ...HABITUALES, caja: 0x1ffffffc })).toBe('fuera');
    expect(defectoDeSitio({ ...HABITUALES, caja: 0x20001804, quietas: 0x20000000 })).toBe('fuera');
    expect(defectoDeSitio({ ...HABITUALES, quietas: 0x20002000 })).toBe('fuera');
    expect(defectoDeSitio({ ...HABITUALES, pila: 0x20002008 })).toBe('fuera');
    expect(defectoDeSitio({ ...HABITUALES, pila: 0x20000000 })).toBe('fuera');
  });

  it('la caja y quietas no comparten bytes', () => {
    expect(defectoDeSitio({ ...HABITUALES, quietas: 0x200007fc })).toBe('se-pisan');
    expect(defectoDeSitio({ ...HABITUALES, caja: 0x20000004, quietas: 0x20000000 })).toBeNull();
  });

  it('los dos registros que se guardan al entrar en dibujar no caen encima de una variable', () => {
    expect(defectoDeSitio({ ...HABITUALES, pila: 0x20000808 })).toBe('pila-encima');
    expect(defectoDeSitio({ ...HABITUALES, pila: 0x20000800 })).toBe('pila-encima');
    expect(defectoDeSitio({ caja: 0x20000800, quietas: 0x20000000, pila: 0x20000800 })).toBeNull();
  });
});

describe('las cuentas del programa', () => {
  it('la pantalla va justo debajo de los dos registros', () => {
    expect(BYTES_DE_PUNTOS).toBe(6144);
    expect(principioDeLosPuntos(HABITUALES.pila)).toBe(0x200007f8);
  });
});
