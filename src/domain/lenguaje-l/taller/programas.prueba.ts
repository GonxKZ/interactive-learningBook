import { describe, expect, it } from 'vitest';
import { instanciar } from '../../../ui/lenguaje-l/instanciar-wasm.ts';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { analizar } from '../analisis.ts';
import { CONDICIONES, type Particula } from '../anfitrion.ts';
import { analizarMarcado } from '../../texto/marcado.ts';
import { abrirCaja } from '../wasm/ejecutar-wasm.ts';
import { ponerEnHojas } from './hojas.ts';
import { HOJAS } from './nombres-de-hojas.ts';
import { PROGRAMAS_DEL_TALLER } from './programas.ts';

const particulas = Array.from({ length: 50 }, (_, id): Particula => ({
  id: BigInt(id),
  x: 2 * id + 1,
  y: 50,
  vx: id % 7,
  vy: -(id % 5),
  edad: 0n,
}));
const dentro = ({ x, y }: Particula): boolean => x >= 0 && x <= 100 && y >= 0 && y <= 100;

describe.each(PROGRAMAS_DEL_TALLER.map((uno) => [uno.id, uno] as const))(
  'el programa «%s» del taller',
  (id, { fuente, elegido }) => {
    it('tiene una sola vez el trozo que aparece elegido', () => {
      expect(fuente.split(elegido)).toHaveLength(2);
    });

    it('mueve las partículas durante diez segundos y las mantiene a la vista', () => {
      const caja = abrirCaja(instanciar, comprobar(fuente), particulas, CONDICIONES);
      const fallos = new Set<bigint>();
      for (let paso = 0; paso < 600; paso += 1)
        for (const fallida of caja.avanzar(1 / 60).fallos) fallos.add(fallida.id);
      const alFinal = particulas.map((_, cual) => caja.leer(cual));
      // Las que caen al centro pasan tan cerca que alguna sale despedida.
      const quedan = alFinal.filter(dentro).length;
      expect(quedan).toBeGreaterThanOrEqual(id === 'giran' ? 25 : 50);
      expect(alFinal.filter(({ x }, cual) => x !== particulas[cual]?.x).length).toBeGreaterThan(40);
      expect(Array.from(fallos)).toEqual(id === 'se-para' ? [0n, 10n, 20n, 30n, 40n] : []);
    });

    it('se puede leer en todas las hojas, y cada línea tiene una explicación bien escrita', () => {
      const { comprobado, fichas } = analizar(fuente);
      if (comprobado === null) throw new TypeError('Tenía que estar bien escrito');
      const programa = ponerEnHojas(fuente, comprobado, fichas);
      for (const cual of HOJAS) {
        const renglones = programa.hoja(cual).flatMap((trozo) => trozo.renglones);
        expect(renglones.length).toBeGreaterThan(10);
        for (const { glosa } of renglones) expect(analizarMarcado(glosa).errores).toEqual([]);
      }
    });
  },
);
