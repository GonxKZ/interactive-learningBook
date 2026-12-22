import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Caja, Sentido } from './caja.ts';
import { cajaDelCapitulo, darPaso, estaDentro } from './caja.ts';
import type { IdConjetura } from './conjeturas.ts';
import { cumple, examinarConjetura, examinarUnaVez } from './conjeturas.ts';
import type { Accion } from './estado.ts';
import { hojaDe } from './estado.ts';
import { mesaDeLaCaja } from './instrumento.ts';
import { motor } from './motor.ts';

const nombres = fc.constantFrom('A', 'B', 'C', 'D', 'Z');
/** Con pocas cajas distintas: cada una obliga a mirar 160 000 estados la primera vez que se examina. */
const conCuatroCajas: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'paso' }),
  fc.constant<Accion>({ tipo: 'probar' }),
  fc.constantFrom(0, 1, 12, 0.5).map((casilla): Accion => ({ tipo: 'poner', nombre: 'A', casilla })),
  fc.constantFrom<IdConjetura>('bandos', 'suma-impar').map((conjetura): Accion => ({
    tipo: 'proponer',
    conjetura,
  })),
);
const conLaMano: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'paso' }),
  fc.record({ tipo: fc.constant('poner'), nombre: nombres, casilla: fc.integer({ min: -2, max: 11 }) }),
  fc.record({ tipo: fc.constant('girar'), nombre: nombres }),
);

probarAccionesDelLector(mesaDeLaCaja, conCuatroCajas);

describe('leyes de la caja como mesa', () => {
  test.prop([fc.array(conLaMano, { maxLength: 30 })])(
    'la nota basta: con la última fila y la regla sale lo mismo que con toda la historia',
    (acciones) => {
      let estado = motor.iniciar({ caja: cajaDelCapitulo, rebote: true, conjetura: null });
      for (const accion of acciones) estado = motor.reducir(estado, accion).estado;
      const hoja = hojaDe(estado);
      expect(hoja).toHaveLength(estado.t + 1);
      expect(hoja.at(-1)).toEqual(estado.ahora);
      expect(motor.reducir(estado, { tipo: 'paso' }).estado.ahora).toEqual(darPaso(estado.ahora, true));
    },
  );

  test.prop([fc.array(conLaMano, { maxLength: 30 })])(
    'sin rebote, nadie está junto a nadie en una casilla que no existe, y las letras que faltan se explican',
    (acciones) => {
      let estado = motor.iniciar({ caja: cajaDelCapitulo, rebote: false, conjetura: null });
      for (const accion of acciones) {
        const paso = motor.reducir(estado, accion);
        estado = paso.estado;
        const { ancho, particulas } = estado.ahora;
        for (const suceso of paso.sucesos) {
          if (suceso.tipo === 'coinciden') expect(estaDentro(suceso.casilla, ancho)).toBe(true);
        }
        const fila = motor.examinar(estado, `hoja/t-${estado.t}`);
        const letras = (fila?.valor.match(/o/gu) ?? []).length;
        const [, porque = ''] = fila?.explicacion.split(', porque ') ?? [];
        const fuera = particulas.filter(({ x }) => !estaDentro(x, ancho));
        expect(porque.includes('salido')).toBe(fuera.length > 0);
        expect(porque.includes('comparten')).toBe(particulas.length - fuera.length > letras);
      }
    },
  );

  const dosEnCinco = fc
    .tuple(fc.nat(4), fc.nat(4), fc.constantFrom<Sentido>(1, -1), fc.constantFrom<Sentido>(1, -1))
    .map(([a, b, va, vb]): Caja => ({
      ancho: 5,
      particulas: [
        { nombre: 'A', x: a, v: va },
        { nombre: 'B', x: b, v: vb },
      ],
    }));
  /** Hace con la mano lo que pide un texto, y si no pide nada deja la caja como está. */
  const hacerCaso = (caja: Caja, texto: string): Caja => ({
    ...caja,
    particulas: caja.particulas.map((una) => {
      const orden = new RegExp(
        `a ${una.nombre}(?: en la (\\d))?(?: hacia la (derecha|izquierda))?`,
        'u',
      ).exec(/Pon [^.]+/u.exec(texto)?.[0] ?? '');
      const [, casilla, lado] = orden ?? [];
      return {
        ...una,
        x: casilla === undefined ? una.x : Number(casilla),
        v: lado === undefined ? una.v : lado === 'derecha' ? 1 : -1,
      };
    }),
  });

  test.prop([
    dosEnCinco,
    fc.constantFrom<IdConjetura>('bandos', 'a-sola', 'suma-impar', 'suma-fija', 'dos-y-dos'),
  ])('quien hace lo que pide el texto ve el fallo que se le cuenta', (caja, conjetura) => {
    let estado = motor.iniciar({ caja, rebote: true, conjetura });
    const textos = [1, 2, 3].map(() => {
      const paso = motor.reducir(estado, { tipo: 'probar' });
      estado = paso.estado;
      return paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
    });
    const [, segundo = '', tercero = ''] = textos;
    if (segundo.includes('No la conserva')) {
      const cuando = Number(/En t = (\d+) se cumple/u.exec(segundo)?.[1] ?? 0);
      let antes = hacerCaso(caja, segundo);
      for (let t = 0; t < cuando; t += 1) antes = darPaso(antes, true);
      expect(cumple(conjetura, antes, caja)).toBe(true);
      expect(cumple(conjetura, darPaso(antes, true), caja)).toBe(false);
    }
    if (tercero.includes('se queda corta')) {
      const acompanada = hacerCaso(caja, tercero);
      expect(cumple(conjetura, acompanada, caja)).toBe(true);
      expect(cumple('a-sola', acompanada)).toBe(false);
    }
  });

  test.prop([fc.constantFrom<IdConjetura>('bandos', 'a-sola', 'suma-fija', 'dentro'), fc.boolean()], {
    numRuns: casos(8),
  })('recordar un examen no cambia lo que dice', (id, rebote) => {
    const caja = { ancho: 5, particulas: cajaDelCapitulo.particulas.slice(0, 2) };
    const recien = examinarConjetura(id, caja, rebote);
    expect(examinarUnaVez(id, caja, rebote)).toEqual(recien);
    expect(examinarUnaVez(id, caja, rebote)).toEqual(recien);
  });
});
