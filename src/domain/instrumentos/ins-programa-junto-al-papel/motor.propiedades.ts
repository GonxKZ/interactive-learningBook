import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelPrograma } from './instrumento.ts';
import { arrancar, avanzar, terminada } from './maquina.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';
import { leerPrograma } from './sintaxis.ts';

const accion = fc.record<Accion>({ tipo: fc.constantFrom('sentencia', 'vuelta', 'salir', 'final') });

probarAccionesDelLector(mesaDelPrograma, accion, { historias: 40 });

test.prop([fc.array(accion, { maxLength: 60 })], { numRuns: casos(60) })(
  'se avance como se avance, el programa acaba escribiendo lo mismo',
  (acciones) => {
    const configuracion = { donde: 1, preguntas: 'en-orden', ritmo: 'sentencia' } as const;
    const deUnTiron = motor.reducir(motor.iniciar(configuracion), { tipo: 'final' }).estado;
    const aSuManera = [...acciones, { tipo: 'final' } as const].reduce(
      (estado, una) => motor.reducir(estado, una).estado,
      motor.iniciar(configuracion),
    );
    expect(aSuManera).toEqual(deUnTiron);
  },
);

/** Una cuenta con enteros pequeños, escrita en C y calculada aquí con enteros sin límite. */
interface Cuenta {
  readonly texto: string;
  readonly valor: bigint | null;
}

const numero = fc.integer({ min: 0, max: 999 }).map((n): Cuenta => ({ texto: String(n), valor: BigInt(n) }));

const cuenta = fc.letrec<{ cuenta: Cuenta }>((atar) => ({
  cuenta: fc.oneof(
    { maxDepth: 4 },
    numero,
    fc
      .tuple(atar('cuenta'), fc.constantFrom('+', '-', '*', '/', '%'), atar('cuenta'))
      .map(([a, signo, b]): Cuenta => {
        const texto = `(${a.texto} ${signo} ${b.texto})`;
        if (a.valor === null || b.valor === null) return { texto, valor: null };
        if ((signo === '/' || signo === '%') && b.valor === 0n) return { texto, valor: null };
        const hacer = {
          '+': (): bigint => (a.valor ?? 0n) + (b.valor ?? 0n),
          '-': (): bigint => (a.valor ?? 0n) - (b.valor ?? 0n),
          '*': (): bigint => (a.valor ?? 0n) * (b.valor ?? 0n),
          '/': (): bigint => (a.valor ?? 0n) / (b.valor ?? 1n),
          '%': (): bigint => (a.valor ?? 0n) % (b.valor ?? 1n),
        }[signo];
        const valor = hacer();
        return { texto, valor: BigInt.asIntN(32, valor) === valor ? valor : null };
      }),
  ),
})).cuenta;

test.prop([cuenta])(
  'una cuenta con `int` da su valor exacto, o detiene la máquina si no lo tiene',
  ({ texto, valor }) => {
    const programa = leerPrograma(`int main(void) {\n  int r = ${texto};\n  return r;\n}\n`);
    let maquina = arrancar(programa);
    while (!terminada(maquina)) maquina = avanzar(programa, maquina).maquina;
    if (valor === null) expect(maquina.problema?.linea).toBe(2);
    else expect(maquina.codigo).toBe(Number(valor));
  },
);
