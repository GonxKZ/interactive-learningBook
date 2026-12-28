import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeNoCopiar } from './instrumento.ts';
import { enTiempo, motor, total } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { CAMBIOS, dura, laMasLarga, MANERAS, vuelta, VUELTAS } from './vueltas.ts';

function dar(configuracion: Configuracion): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    estado = despues;
    dicho.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, dicho };
}
const valorDe = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('lo medido con 256 MiB', () => {
  const laVuelta = (manera: Configuracion['manera'], cambia: Configuracion['cambia'], cual: number): number =>
    dura(vuelta({ manera, cambia, mib: 256 }, cual));

  it('la primera vuelta es llevarlo todo y calcular', () => {
    expect(laVuelta('copiar', 'todo', 0)).toBeCloseTo(20.7 + 2.5, 9);
    expect(laVuelta('fallos', 'todo', 0)).toBeCloseTo(176.5, 9);
    expect(laVuelta('prefetch', 'todo', 0)).toBeCloseTo(65.1 + 2.5, 9);
  });

  it('después, lo que toque la CPU y lo que se alargue el kernel', () => {
    expect(laVuelta('fallos', 'todo', 1)).toBeCloseTo(292.7 + 218.1, 9);
    expect(laVuelta('fallos', 'una', 1)).toBeCloseTo(0.21 + 3.25, 9);
    expect(laVuelta('copiar', 'una', 1)).toBeCloseTo(0.0118 + 2.5, 9);
  });

  it('si nadie toca nada, las tres maneras tardan lo mismo desde la segunda', () => {
    for (const manera of MANERAS) expect(laVuelta(manera, 'nada', 2)).toBe(2.5);
  });

  it('las cuentas duran lo mismo se haga como se haga', () => {
    for (const manera of MANERAS)
      for (const cambia of CAMBIOS)
        expect(valorDe(dar({ manera, cambia, mib: 256 }).estado, 'calcular')).toBe('7,5 ms');
  });
});

describe('el bucle', () => {
  it('sin copias, tocándolo todo, tarda diecisiete veces más', () => {
    const [copia, falla] = [
      dar({ manera: 'copiar', cambia: 'todo', mib: 256 }),
      dar({ manera: 'fallos', cambia: 'todo', mib: 256 }),
    ];
    expect(total(falla.estado) / total(copia.estado)).toBeCloseTo(17.2, 1);
    expect(copia.dicho[1]).toBe(
      'La CPU ha cambiado todas las páginas en su copia, y se suben todas. La vuelta tarda 23,2 ms.',
    );
    expect(falla.dicho[0]).toMatch(/^Los datos están en la CPU y nadie los copia\./u);
    expect(falla.dicho).toHaveLength(VUELTAS);
  });

  it('ninguna vuelta es más larga que la escala del dibujo', () => {
    for (const manera of MANERAS)
      for (const cambia of CAMBIOS)
        for (const cual of [0, 1, 2])
          expect(dura(vuelta({ manera, cambia, mib: 64 }, cual))).toBeLessThanOrEqual(
            laMasLarga({ manera, cambia, mib: 64 }),
          );
  });
});

it('los tiempos se escriben con la unidad que les va', () => {
  expect([0.0118, 23.2, 1198.1].map(enTiempo)).toEqual(['11,8 µs', '23,2 ms', '1,2 s']);
});

probarMesa(mesaDeNoCopiar);
