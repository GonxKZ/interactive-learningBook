import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDeCuenta, motorDeCuenta } from './_pruebas/cuenta.ts';
import { buscarEscena, registrarModulos } from './registro.ts';

const NOMBRES = ['cache', 'canal', 'coherencia', 'orden', 'tlb'] as const;
type Situacion = 'hecha' | 'prevista' | 'desconocida';

const CARPETA = '/src/domain/laboratorios/lab02';

/** El laboratorio en el que cada mesa está en la situación que se dice. */
function laboratorioCon(situaciones: readonly Situacion[]) {
  const que = (buscada: Situacion) => NOMBRES.filter((_, indice) => situaciones[indice] === buscada);
  const mesas = que('hecha').map((nombre) => {
    const id = `lab02/${nombre}` as const;
    const mesa = {
      ...mesaDeCuenta,
      ficha: { ...mesaDeCuenta.ficha, id },
      motor: { ...motorDeCuenta, id },
    };
    return [`${CARPETA}/${nombre}/mesa.ts`, registrar(mesa)] as const;
  });
  const portada = {
    id: 'lab02',
    titulo: 'La CPU por dentro',
    resumen: 'Varias mesas para ver qué hace un núcleo.',
    mesas: que('hecha'),
    previstas: que('prevista'),
  };
  return registrarModulos({
    portadas: { [`${CARPETA}/laboratorio.ts`]: portada },
    mesas: Object.fromEntries(mesas),
    instrumentos: {},
  });
}

const situaciones = fc
  .array(fc.constantFrom<Situacion>('hecha', 'prevista', 'desconocida'), {
    minLength: NOMBRES.length,
    maxLength: NOMBRES.length,
  })
  .filter((lista) => lista.includes('hecha'));

describe('un laboratorio a medias', () => {
  it('no tiene defectos, y cada cita sale según esté su mesa', () => {
    fc.assert(
      fc.property(situaciones, (lista) => {
        const { defectos, laboratorios } = laboratorioCon(lista);
        expect(defectos).toEqual([]);
        const lab02 = laboratorios.get('lab02');
        if (lab02 === undefined) throw new Error('Falta el laboratorio');
        NOMBRES.forEach((nombre, indice) => {
          const hallada = buscarEscena(lab02, `${nombre}/dos-hilos`);
          const esperada = {
            hecha: { mesa: `lab02/${nombre}`, escena: 'dos-hilos' },
            prevista: { prevista: `lab02/${nombre}` },
            desconocida: { error: `«lab02» no tiene ninguna mesa que se llame «${nombre}»` },
          } as const;
          expect(hallada).toEqual(esperada[lista[indice] ?? 'desconocida']);
        });
      }),
    );
  });
});
