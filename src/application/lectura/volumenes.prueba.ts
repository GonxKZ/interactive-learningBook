import { describe, expect, it } from 'vitest';
import { VOLUMENES } from '#dominio/compartido/identificadores.ts';
import { capitulo, volumen } from '#dominio/curriculo/_pruebas/plan.ts';
import { direccionDeVolumen, fichaDeVolumen, indiceDeVolumenes, ROMANOS } from './volumenes.ts';

const PLAN = [
  volumen(
    2,
    capitulo('procesos', {
      titulo: 'Un programa en marcha',
      pregunta: '¿Qué es un programa cuando se ejecuta?',
      promesa: 'Sabrás qué guarda el sistema.',
    }),
  ),
  volumen(
    1,
    capitulo('bits', { titulo: 'Todo son bits', pregunta: '¿Qué representa un bit?' }),
    capitulo('puertas', { titulo: 'Puertas', pregunta: '¿Cómo decide un circuito?' }),
  ),
];

const ESCRITOS = new Set(['puertas']);

describe('fichas e índice de volúmenes', () => {
  it('ordena los volúmenes por número y enlaza cada uno a su página', () => {
    expect(indiceDeVolumenes(PLAN)).toEqual([
      expect.objectContaining({
        numero: 1,
        romano: 'I',
        capitulos: 2,
        href: '/volumenes/1/',
      }),
      expect.objectContaining({
        numero: 2,
        romano: 'II',
        capitulos: 1,
        href: '/volumenes/2/',
      }),
    ]);
  });

  it('numera los ocho volúmenes en romanos', () => {
    expect(VOLUMENES.map((numero) => ROMANOS[numero])).toEqual([
      'I',
      'II',
      'III',
      'IV',
      'V',
      'VI',
      'VII',
      'VIII',
    ]);
  });

  it('construye la ficha del volumen con numeración, enlaces por direccionDe y vecinos', () => {
    const v1 = fichaDeVolumen(PLAN, 1, ESCRITOS);
    expect(v1?.anterior).toBeNull();
    expect(v1?.siguiente?.numero).toBe(2);
    expect(v1?.capitulos).toEqual([
      expect.objectContaining({
        id: 'bits',
        numero: 1,
        etiqueta: '1·1',
        href: '/libro/bits/',
        escrito: false,
      }),
      expect.objectContaining({
        id: 'puertas',
        numero: 2,
        etiqueta: '1·2',
        href: '/libro/puertas/',
        escrito: true,
      }),
    ]);

    const v2 = fichaDeVolumen(PLAN, 2, ESCRITOS, '/estratos/');
    expect(v2?.anterior?.href).toBe('/estratos/volumenes/1/');
    expect(v2?.siguiente).toBeNull();
    expect(v2?.capitulos[0]?.href).toBe('/estratos/libro/procesos/');
  });

  it('dice qué parte del libro queda atrás al abrir cada volumen', () => {
    expect(fichaDeVolumen(PLAN, 1, ESCRITOS)?.leido).toBe(0);
    expect(fichaDeVolumen(PLAN, 2, ESCRITOS)?.leido).toBeCloseTo(2 / 3, 12);
    expect(fichaDeVolumen([volumen(3)], 3, ESCRITOS)?.leido).toBe(0);
  });

  it('devuelve null para un volumen ausente y respeta la raíz en direcciones', () => {
    expect(fichaDeVolumen(PLAN, 8, ESCRITOS)).toBeNull();
    expect(direccionDeVolumen(3, '/base/')).toBe('/base/volumenes/3/');
  });
});
