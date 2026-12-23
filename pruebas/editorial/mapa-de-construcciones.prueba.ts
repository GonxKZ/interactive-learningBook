import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-mapa-de-construcciones/lamina.ts';
import {
  CAJAS,
  estadoDelPaso,
  LINEAS,
  montaje,
} from '#contenido/laminas/lam-mapa-de-construcciones/montaje.ts';

const programa = readFileSync(
  new URL('../../ejemplos/leer-un-programa/particulas/particulas.c', import.meta.url),
  'utf8',
).split('\n');

const cajaDe = (id: string | null) => CAJAS.find(({ pieza }) => pieza.id === id);

describe('las bandejas', () => {
  it('cada una está entera dentro de la que la contiene', () => {
    for (const caja of CAJAS) {
      const madre = cajaDe(caja.pieza.padre);
      if (madre === undefined) continue;
      expect(caja.x).toBeGreaterThan(madre.x);
      expect(caja.z).toBeGreaterThan(madre.z);
      expect(caja.x + caja.ancho).toBeLessThan(madre.x + madre.ancho);
      expect(caja.z + caja.fondo).toBeLessThan(madre.z + madre.fondo);
    }
  });

  it('dos hermanas no se pisan', () => {
    for (const [i, una] of CAJAS.entries()) {
      for (const otra of CAJAS.slice(i + 1)) {
        if (una.pieza.padre !== otra.pieza.padre) continue;
        const seSeparan =
          una.x + una.ancho <= otra.x ||
          otra.x + otra.ancho <= una.x ||
          una.z + una.fondo <= otra.z ||
          otra.z + otra.fondo <= una.z;
        expect(seSeparan, `${una.pieza.id} y ${otra.pieza.id}`).toBe(true);
      }
    }
  });

  it('están todas las piezas, una vez cada una', () => {
    const nombres = montaje({ linea: null }).solidos.map(({ id }) => id);
    expect(nombres.toSorted()).toEqual(lamina.piezas.map(({ id }) => id).toSorted());
  });
});

describe('las líneas que se pueden encender', () => {
  it('existen en el programa y solo nombran piezas de la lámina', () => {
    const piezas = new Set(lamina.piezas.map(({ id }) => id));
    for (const [linea, construcciones] of Object.entries(LINEAS)) {
      expect(programa[Number(linea) - 1]?.trim()).not.toBe('');
      for (const pieza of construcciones) expect(piezas).toContain(pieza);
    }
  });

  it('dicen lo que hay en ellas', () => {
    const conSigno: Readonly<Record<string, RegExp>> = {
      include: /#include/u,
      define: /#define/u,
      'tipo-nuevo': /^struct \w+ \{/u,
      repetir: /\b(?:for|while)\b/u,
      decidir: /\b(?:if|switch)\b/u,
      saltar: /\breturn\b/u,
      acceso: /\]|->|\.\w/u,
      puntero: /&\w|\*\w/u,
      inicial: / = /u,
      operador: /[-+*/%<>?]|==|&&|!=/u,
      llamada: /\b(?!for|while|if|switch|return)\w+\(/u,
    };
    for (const [linea, construcciones] of Object.entries(LINEAS)) {
      const texto = programa[Number(linea) - 1] ?? '';
      for (const pieza of construcciones) {
        const signo = conSigno[pieza];
        if (signo !== undefined) expect(texto, `línea ${linea}, ${pieza}`).toMatch(signo);
      }
    }
  });

  it('enciende las de la línea elegida y deja apagadas las demás', () => {
    const encendidas = montaje({ linea: 27 })
      .solidos.filter(({ luz }) => luz === 1)
      .map(({ id }) => id);
    expect(encendidas.toSorted()).toEqual([...LINEAS[27]].toSorted());
  });
});

describe('los recorridos', () => {
  it('en cada paso se enciende una construcción más, la que se cuenta', () => {
    for (const { id, pasos } of lamina.recorridos)
      for (const paso of pasos.keys()) {
        const encendidas = montaje(estadoDelPaso(id, paso)).solidos.filter(({ luz = 0 }) => luz > 0);
        expect(encendidas).toHaveLength(paso + 1);
        expect(encendidas.map(({ pieza }) => pieza)).toContain(pasos[paso]?.pieza);
      }
  });

  it('cada uno enciende la línea de la que habla', () => {
    for (const { id } of lamina.recorridos) expect(`linea-${String(estadoDelPaso(id, 0).linea)}`).toBe(id);
  });
});
