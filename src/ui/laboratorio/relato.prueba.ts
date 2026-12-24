import { describe, expect, it } from 'vitest';
import { crearReproductor } from '#aplicacion/laboratorio/reproductor.ts';
import { mesaDeMuestra } from './_muestra/ins-muestra/mesa.ts';
import { lasOpcionesMasLargas, losQueMasOcupan, momentoMasLargo, relatosDe } from './relato.ts';
import type { Relato } from './relato.ts';

const reproductor = crearReproductor(mesaDeMuestra);
const historias = (escena: string) =>
  reproductor
    .abrir(escena, { apuesta: 'pasada' })
    .pistas.map((pista) => relatosDe(mesaDeMuestra.motor, {}, pista));

describe('lo que se lee en cada paso', () => {
  it('va de antes de empezar al último, con lo que se puede elegir en cada uno', () => {
    const [suya = []] = historias('elige-el-orden');
    expect(suya).toHaveLength(7);
    expect(suya[0]).toEqual({
      texto: 'Todavía no ha ocurrido nada.',
      cierre: null,
      posibles: ['El hilo 1 lee la cuenta', 'El hilo 2 lee la cuenta'],
    });
    expect(suya.at(-1)).toMatchObject({ cierre: 'terminada', posibles: [] });
    expect(suya.slice(0, -1).every(({ cierre }) => cierre === null)).toBe(true);
  });

  it('no dice cómo acaba una historia que aún se está calculando', () => {
    const [pista] = reproductor.abrir('elige-el-orden').pistas;
    if (pista === undefined) throw new Error('Falta la historia');
    const relatos = relatosDe(mesaDeMuestra.motor, {}, { ...pista, cierre: 'calculando' });
    expect(relatos.every(({ cierre }) => cierre === null)).toBe(true);
  });

  it('lo que añade el dibujo se suma a lo del motor, sin repetirlo', () => {
    const [pista] = reproductor.abrir('elige-el-orden').pistas;
    if (pista === undefined) throw new Error('Falta la historia');
    const [primero] = relatosDe(mesaDeMuestra.motor, { acciones: () => [1, 0] }, pista);
    expect(primero?.posibles).toHaveLength(2);
  });
});

const relato = (texto: string, posibles: readonly string[] = []): Relato => ({
  texto,
  cierre: null,
  posibles,
});

describe('los que más ocupan', () => {
  it('van primero, sin repetir, y una casilla cuenta como un renglón entero', () => {
    const [corto, largo, conCasillas] = [relato('a'), relato('a'.repeat(100)), relato('a', ['b', 'c'])];
    expect(losQueMasOcupan([corto, largo, corto, conCasillas])).toEqual([conCasillas, largo, corto]);
  });

  it('no son más de veinticuatro, por larga que sea la historia', () => {
    const muchos = Array.from({ length: 200 }, (_, paso) => relato('a'.repeat(paso)));
    const elegidos = losQueMasOcupan(muchos);
    expect(elegidos).toHaveLength(24);
    expect(elegidos[0]?.texto).toHaveLength(199);
  });
});

describe('las opciones más largas', () => {
  it('salen de todos los pasos, sin repetir y con la más larga delante', () => {
    const pasos = [relato('uno', ['va', 'espera']), relato('dos'), relato('tres', ['espera', 'despierta'])];
    expect(lasOpcionesMasLargas(pasos)).toEqual(['despierta', 'espera', 'va']);
  });

  it('no son más de veinticuatro, por muchas que ofrezca la historia', () => {
    const muchas = Array.from({ length: 200 }, (_, cual) => 'a'.repeat(cual + 1));
    const elegidas = lasOpcionesMasLargas([relato('uno', muchas)]);
    expect(elegidas).toHaveLength(24);
    expect(elegidas[0]).toHaveLength(200);
  });
});

describe('el momento más largo', () => {
  it('es el que más letras lleva, y ninguno si el motor no tiene reloj', () => {
    const { pistas } = reproductor.abrir('con-y-sin');
    const reloj = {
      momento: ({ cuenta }: { readonly cuenta: number }) => cuenta,
      describir: (cuenta: number) => (cuenta === 1 ? 'la primera vuelta' : `vuelta ${cuenta}`),
    };
    expect(momentoMasLargo({ reloj }, pistas)).toBe('la primera vuelta');
    expect(momentoMasLargo({}, pistas)).toBeNull();
  });
});
