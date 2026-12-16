import { describe, expect, it } from 'vitest';
import {
  afectadasSinEstaPieza,
  ancestrosDe,
  defectosDeAnatomia,
  padreDe,
  partesDe,
  vinculosDe,
} from './anatomia.ts';
import type { Anatomia, Pieza } from './anatomia.ts';
import { LECTURAS } from './relacion.ts';
import type { Relacion } from './relacion.ts';

const pieza = (id: string): Pieza => ({ id, nombre: id, queEs: `Es ${id}`, porQue: 'Hacía falta' });
const relacion = (desde: string, tipo: Relacion['tipo'], hacia: string): Relacion => ({
  desde,
  tipo,
  hacia,
  explicacion: 'Porque sí',
});

const memoria: Anatomia = {
  piezas: ['nucleo', 'nucleo/l1d', 'nucleo/l1d/linea', 'nucleo/tlb', 'l2', 'dram'].map(pieza),
  relaciones: [
    relacion('l2', 'alimenta', 'nucleo/l1d'),
    relacion('nucleo/l1d', 'necesita', 'nucleo/tlb'),
    relacion('l2', 'necesita', 'dram'),
    relacion('nucleo/l1d', 'necesita', 'l2'),
  ],
  recorridos: [
    {
      id: 'fallo',
      titulo: 'Un fallo en L1',
      pasos: [
        { pieza: 'nucleo/l1d', texto: 'No está' },
        { pieza: 'l2', texto: 'Aquí sí' },
      ],
    },
  ],
};

describe('jerarquía de piezas', () => {
  it('la jerarquía se lee en el identificador', () => {
    expect(padreDe('nucleo/l1d/linea')).toBe('nucleo/l1d');
    expect(padreDe('nucleo')).toBeNull();
    expect(ancestrosDe('nucleo/l1d/linea')).toEqual(['nucleo/l1d', 'nucleo']);
    expect(ancestrosDe('nucleo')).toEqual([]);
  });

  it('partesDe da solo las partes directas, y con null las de primer nivel', () => {
    expect(partesDe(memoria, 'nucleo').map((p) => p.id)).toEqual(['nucleo/l1d', 'nucleo/tlb']);
    expect(partesDe(memoria, null).map((p) => p.id)).toEqual(['nucleo', 'l2', 'dram']);
  });
});

describe('vínculos', () => {
  it('se ven desde los dos extremos', () => {
    const [primero] = vinculosDe(memoria, 'l2');
    expect(primero).toMatchObject({ otra: 'nucleo/l1d', sentido: 'sale' });
    expect(vinculosDe(memoria, 'nucleo/l1d').map((v) => [v.otra, v.sentido])).toEqual([
      ['l2', 'llega'],
      ['nucleo/tlb', 'sale'],
      ['l2', 'sale'],
    ]);
  });
});

describe('¿y si no existiera?', () => {
  it('cae lo que la necesita, en cadena, con todas sus partes', () => {
    expect([...afectadasSinEstaPieza(memoria, 'dram')].sort()).toEqual([
      'l2',
      'nucleo/l1d',
      'nucleo/l1d/linea',
    ]);
  });

  it('recibir datos no es necesitar: quitar la L1 no tumba la L2', () => {
    expect([...afectadasSinEstaPieza(memoria, 'nucleo/l1d')]).toEqual(['nucleo/l1d/linea']);
  });

  it('termina aunque dos piezas se necesiten mutuamente', () => {
    const circular: Anatomia = {
      piezas: [pieza('a'), pieza('b')],
      relaciones: [relacion('a', 'necesita', 'b'), relacion('b', 'necesita', 'a')],
      recorridos: [],
    };
    expect([...afectadasSinEstaPieza(circular, 'a')]).toEqual(['b']);
  });
});

describe('defectos', () => {
  it('una anatomía completa no tiene ninguno', () => {
    expect(defectosDeAnatomia(memoria)).toEqual([]);
  });

  it('señala piezas repetidas, huérfanas e inexistentes, y vínculos repetidos o consigo mismas', () => {
    const rota: Anatomia = {
      piezas: [pieza('a'), pieza('a'), pieza('b/c')],
      relaciones: [
        relacion('a', 'alimenta', 'z'),
        relacion('y', 'alimenta', 'a'),
        relacion('a', 'controla', 'a'),
        relacion('a', 'apunta', 'b/c'),
        relacion('a', 'apunta', 'b/c'),
      ],
      recorridos: [
        {
          id: 'x',
          titulo: 'X',
          pasos: [
            { pieza: 'a', texto: '' },
            { pieza: 'q', texto: '' },
          ],
        },
      ],
    };
    expect(defectosDeAnatomia(rota)).toEqual([
      'La pieza «a» está declarada dos veces',
      '«b/c» cuelga de «b», que no existe',
      'La relación a —alimenta→ z menciona la pieza inexistente «z»',
      'La relación y —alimenta→ a menciona la pieza inexistente «y»',
      'La relación a —controla→ a une una pieza consigo misma',
      'La relación a —apunta→ b/c está repetida',
      'El recorrido «x» menciona la pieza inexistente «q»',
    ]);
  });
});

describe('vocabulario de relaciones', () => {
  const lecturas = Object.values(LECTURAS);

  it('cada relación se lee como una frase completa desde los dos extremos', () => {
    for (const { directa, inversa } of lecturas) {
      for (const lectura of [directa, inversa])
        expect(lectura).toMatch(/^[a-záéíóúñü]{2,}( [a-záéíóúñü]+)+$/u);
    }
  });

  it('ninguna lectura es ambigua: dos relaciones distintas nunca se leen igual', () => {
    const todas = lecturas.flatMap(({ directa, inversa, simetrica }) =>
      simetrica ? [directa] : [directa, inversa],
    );
    expect(new Set(todas).size).toBe(todas.length);
  });
});
