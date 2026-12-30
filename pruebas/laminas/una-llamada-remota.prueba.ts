/** Los paquetes dibujados son los que manda el programa, y están donde cuenta la lámina en cada paso. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-una-llamada-remota/lamina.ts';
import { CAMPOS, estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-una-llamada-remota/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-una-llamada-remota/montaje.ts';

const bytesDe = (campos: ReturnType<typeof CAMPOS.ida>): readonly string[] =>
  campos.flatMap(({ bytes }) => bytes);
/** El número que hay en cuatro bytes, con el más alto delante. */
const numero = (bytes: readonly string[]): number => Number.parseInt(bytes.join(''), 16);

const buscar = (estado: Estado, cual: string) => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
/** Lo que se lee en una ficha. En blanco, si no lleva nada. */
const loQueDice = (estado: Estado, cual: string): string =>
  (buscar(estado, cual).impresos ?? []).map(({ texto }) => texto).join(' ');
/** Lo que se lee en un paquete, sin su rótulo. */
const loQueLleva = (estado: Estado, cual: 'ida' | 'vuelta'): readonly string[] =>
  montaje(estado).solidos.flatMap(({ id, impresos = [] }) =>
    id.startsWith(`${cual}/`) ? impresos.map(({ texto }) => texto) : [],
  );
const pasos = (recorrido: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, i) =>
    estadoDelPaso(recorrido, i),
  );

/** Lo que escribió `de_verdad.py` al mandarlos por UDP: quién manda cada paquete, lo que mide y sus bytes. */
const loQueMando = (
  quien: 'cliente' | 'servidor',
): { readonly mide: number; readonly bytes: readonly string[] } => {
  const { pasos: deVerdad } = z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(
      JSON.parse(
        readFileSync(
          resolve(import.meta.dirname, '../../ejemplos/llamadas-remotas/protocolo/resultados.json'),
          'utf8',
        ),
      ),
    );
  const salida = deVerdad.find(({ id }) => id === 'de-verdad')?.salida ?? '';
  const paquete = new RegExp(`^${quien} (\\d+) bytes\\n((?: +[0-9a-f ]+\\n)+)`, 'mu').exec(salida);
  return { mide: Number(paquete?.[1]), bytes: (paquete?.[2] ?? '').trim().split(/\s+/u) };
};

describe('los paquetes', () => {
  it('son byte a byte los que mandó el programa', () => {
    const [llamada, resultado] = [loQueMando('cliente'), loQueMando('servidor')];
    expect([llamada.mide, resultado.mide]).toEqual([31, 28]);
    expect(bytesDe(CAMPOS.ida(false))).toEqual(llamada.bytes);
    expect(bytesDe(CAMPOS.vuelta('resultado'))).toEqual(resultado.bytes);
  });

  it('cada campo ocupa los bytes que dice su ficha', () => {
    let desde = 0;
    for (const { campo, bytes } of CAMPOS.ida(false)) {
      const ocupa = lamina.piezas.find(({ id }) => id === `ida/${campo}`)?.ocupa;
      expect([campo, ocupa?.desde, ocupa?.hasta]).toEqual([campo, desde, desde + bytes.length - 1]);
      desde += bytes.length;
    }
  });

  it('la llamada lleva «ana», con su longitud delante', () => {
    const [a, b, c, d, ...letras] = bytesDe(CAMPOS.ida(false)).slice(24);
    expect(numero([a ?? '', b ?? '', c ?? '', d ?? ''])).toBe(letras.length);
    expect(String.fromCharCode(...letras.map((byte) => Number.parseInt(byte, 16)))).toBe('ana');
  });

  it('al repetirla solo cambia el byte con el que pide acuse', () => {
    const [una, otra] = [bytesDe(CAMPOS.ida(false)), bytesDe(CAMPOS.ida(true))];
    expect(una.flatMap((byte, i) => (byte === otra[i] ? [] : [i]))).toEqual([1]);
  });

  it('el resultado y el rechazo se distinguen en la clase', () => {
    const [si, no] = [bytesDe(CAMPOS.vuelta('resultado')), bytesDe(CAMPOS.vuelta('rechazo'))];
    expect(si.flatMap((byte, i) => (byte === no[i] ? [] : [i]))).toEqual([0]);
  });
});

describe('en el papel', () => {
  it('la llamada ha llegado al servidor, y el resultado, al cliente', () => {
    expect(buscar(REPOSO, 'ida').en[0]).toBeGreaterThan(0);
    expect(buscar(REPOSO, 'vuelta').en[0]).toBeLessThan(0);
    expect(loQueLleva(REPOSO, 'ida')).toEqual(bytesDe(CAMPOS.ida(false)));
    expect(loQueLleva(REPOSO, 'vuelta')).toEqual(bytesDe(CAMPOS.vuelta('resultado')));
  });

  it('el usuario recibe la butaca que va en el paquete', () => {
    expect(loQueDice(REPOSO, 'usuario-recibe')).toBe(
      String(numero(bytesDe(CAMPOS.vuelta('resultado')).slice(-4))),
    );
  });
});

describe('al contarlo', () => {
  it('sin rellenar, en cada casilla se lee el nombre de su campo', () => {
    const [parado] = pasos('ida-y-vuelta');
    if (parado === undefined) throw new Error('la compra tiene pasos');
    expect(loQueLleva(parado, 'ida')).toEqual(CAMPOS.ida(false).map(({ nombre }) => nombre));
    expect(loQueDice(parado, 'usuario-recibe')).toBe('');
  });

  it('primero se escribe el nombre, y la cabecera se pone al mandarlo', () => {
    const [, enElCabo, enLaRed] = pasos('ida-y-vuelta');
    if (enElCabo === undefined || enLaRed === undefined) throw new Error('la compra tiene pasos');
    expect(loQueLleva(enElCabo, 'ida').slice(-7)).toEqual(bytesDe(CAMPOS.ida(false)).slice(24));
    expect(loQueLleva(enElCabo, 'ida')).toContain('clase');
    expect(loQueLleva(enLaRed, 'ida')).toEqual(bytesDe(CAMPOS.ida(false)));
  });

  it('la repetida no vende otra entrada: el resultado ya estaba apuntado', () => {
    for (const estado of pasos('llega-dos-veces')) {
      expect(loQueLleva(estado, 'ida')).toEqual(bytesDe(CAMPOS.ida(true)));
      expect(loQueDice(estado, 'ultimas-2')).toBe('butaca 1');
      expect(buscar(estado, 'entrada-0').luz ?? 0).toBe(0);
    }
  });

  it('tras el reinicio, la fila tiene otro número y no el del paquete', () => {
    const delPaquete = String(numero(bytesDe(CAMPOS.ida(true)).slice(20, 24)));
    expect(loQueDice(REPOSO, 'exportado-2')).toBe(delPaquete);
    for (const estado of pasos('tras-un-reinicio')) {
      expect(loQueDice(estado, 'ultimas-0')).toBe('');
      expect(Number(loQueDice(estado, 'exportado-2'))).toBeGreaterThan(Number(delPaquete));
    }
  });
});
