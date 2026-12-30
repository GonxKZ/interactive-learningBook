import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { correr } from './_pruebas/cuadro.ts';
import {
  antesDeLlegarALaMemoria,
  cadenaOAbanico,
  elMismoNombreDosVeces,
  enUnZen4,
  escenas,
  laQueSeAdelanta,
  libre,
  loQueSeTira,
  seRetiraEnOrden,
  unFalloLargoEnMedio,
} from './escenarios.ts';
import type { EscenaDeNucleo } from './escenarios.ts';
import { motorDeNucleo } from './motor.ts';
import { valoresRetirados } from './nucleo.ts';
import type { EstadoDeNucleo } from './tipos.ts';

function respuesta(escena: EscenaDeNucleo): readonly [string | undefined, string] {
  const dada = responderEscena(motorDeNucleo, escena);
  if (dada?.clase !== 'respondida') throw new Error(JSON.stringify(dada));
  return [escena.prediccion?.opciones[dada.opcion], dada.explicacion];
}

/** Cómo acaban la historia de la escena y, si la hay, la de al lado. */
const finales = ({ configuracion, comparar }: EscenaDeNucleo): readonly EstadoDeNucleo[] =>
  [configuracion, comparar?.configuracion].flatMap((una) =>
    una === undefined ? [] : [correr(una.programa, una)],
  );
const ciclos = (escena: EscenaDeNucleo): readonly number[] => finales(escena).map(({ ciclo }) => ciclo);

describe('lo que pasa en cada escena', () => {
  it('todas acaban antes de su horizonte y la última es la libre', () => {
    expect(escenas.at(-1)).toBe(libre);
    for (const { id, configuracion, horizonte, fotogramas } of escenas) {
      let estado = motorDeNucleo.iniciar(configuracion);
      let pasos = 0;
      for (let accion = motorDeNucleo.siguiente(estado); accion !== null; pasos += 1) {
        ({ estado } = motorDeNucleo.reducir(estado, accion));
        accion = motorDeNucleo.siguiente(estado);
      }
      expect(pasos, id).toBeLessThanOrEqual(horizonte);
      expect(fotogramas.at(-1), id).toBe(pasos);
    }
  });

  it('la que se adelanta', () => {
    expect(ciclos(laQueSeAdelanta)).toEqual([18, 21]);
    const [suelto, enFila] = finales(laQueSeAdelanta);
    expect(suelto?.cuentas.adelantos).toBe(3);
    expect(enFila?.cuentas.adelantos).toBe(0);
    expect(respuesta(laQueSeAdelanta)).toEqual([
      '3',
      expect.stringMatching(/^Acaban 3, .* En orden no acaba ninguna, .* tarda 18 ciclos en vez de 21,/u),
    ]);
  });

  it('el mismo nombre dos veces', () => {
    expect(ciclos(elMismoNombreDosVeces)).toEqual([19, 27]);
    for (const estado of finales(elMismoNombreDosVeces))
      expect(valoresRetirados(estado, 'x').slice(5, 8)).toEqual([5, 60, 10]);
    expect(respuesta(elMismoNombreDosVeces)).toEqual([
      '60, porque suma el resultado de la división',
      expect.stringContaining('27 ciclos en vez de 19'),
    ]);
  });

  it('una cadena o un abanico', () => {
    expect(ciclos(cadenaOAbanico)).toEqual([59, 29]);
    // Seis veces 1 + 2 + 3 son 36 de las dos maneras: con números así de redondos no se pierde nada.
    for (const estado of finales(cadenaOAbanico)) expect(valoresRetirados(estado, 'f')[10]).toBe(0x42100000);
    expect(respuesta(cadenaOAbanico)).toEqual([
      'Más del doble',
      expect.stringMatching(/^Tarda 59 ciclos frente a 29\./u),
    ]);
  });

  it('se retira en orden', () => {
    const [estado] = finales(seRetiraEnOrden);
    expect(estado?.parada).toMatchObject({ causa: 'carga-fuera-de-memoria', direccion: 0 });
    expect(estado?.cuentas).toMatchObject({ retiradas: 1, tiradas: 2 });
    expect(respuesta(seRetiraEnOrden)).toEqual([
      '0, como si no se hubiera ejecutado',
      expect.stringMatching(/^Queda 0, y en `t0` queda 30\. .* en el ciclo 16,/u),
    ]);
  });

  it('un fallo largo en medio', () => {
    expect(ciclos(unFalloLargoEnMedio)).toEqual([89, 53]);
    expect(finales(unFalloLargoEnMedio).map(({ cuentas }) => cuentas.masEnVuelo)).toEqual([12, 18]);
    expect(respuesta(unFalloLargoEnMedio)).toEqual([
      'Unos 50 ciclos',
      expect.stringMatching(/^Tarda 53 ciclos, y el otro 89\./u),
    ]);
  });

  it('antes de llegar a la memoria', () => {
    const [estado] = finales(antesDeLlegarALaMemoria);
    expect(estado?.cuentas.reenvios).toBe(1);
    expect(respuesta(antesDeLlegarALaMemoria)).toEqual([
      '60, el valor que `sw` va a escribir',
      expect.stringMatching(/^Lee 60\./u),
    ]);
  });

  it('lo que se tira deja una línea que depende del secreto, y ningún registro', () => {
    const [tres, cinco] = finales(loQueSeTira);
    expect([tres?.huellas, cinco?.huellas]).toEqual([[0x21c0 / 64], [0x2240 / 64]]);
    expect(tres === undefined ? [] : valoresRetirados(tres, 'x')).toEqual(
      cinco === undefined ? null : valoresRetirados(cinco, 'x'),
    );
    expect(tres === undefined ? null : valoresRetirados(tres, 'x')[7]).toBe(0);
    expect(respuesta(loQueSeTira)).toEqual([
      'Sí: cuál es la línea que se ha quedado en la caché',
      expect.stringMatching(/`t2` vale 0 .* en 0x21c0 si el secreto es 3 y en 0x2240 si es 5/u),
    ]);
  });

  it('en un Zen 4', () => {
    expect(ciclos(enUnZen4)).toEqual([159, 41]);
    expect(respuesta(enUnZen4)).toEqual([
      '6',
      expect.stringMatching(/^Hacen falta 6, .* acaba en 41 ciclos y con una en 159\./u),
    ]);
  });

  it('la libre multiplica las dos listas y suma', () => {
    const [estado] = finales(libre);
    // 3 × 2 + 5 × 4 + 8 × 6 + 13 × 8.
    expect(estado === undefined ? null : valoresRetirados(estado, 'x')[10]).toBe(178);
    expect(estado?.memoria.paginas[0]?.[8]).toBe(178);
    expect(libre.prediccion).toBeUndefined();
  });
});
