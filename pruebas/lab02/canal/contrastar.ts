/**
 * Contraste de la mesa `canal`:
 * 1. Ejecuta 500 programas RV32IMF al azar a través del cauce de cinco etapas (rotando las ocho
 *    combinaciones de adelantamiento, resolución de salto y puerto de memoria) y contrasta su estado
 *    arquitectónico final contra el segundo intérprete binario independiente.
 * 2. Verifica ciclo a ciclo los cinco cuadros clásicos de las fuentes del catálogo.
 *
 * Uso: `node pruebas/lab02/canal/contrastar.ts`
 */
import { writeFileSync } from 'node:fs';
import { ensamblar } from '#dominio/laboratorios/lab02/comun/riscv/ensamblador.ts';
import { motorDeCanal } from '#dominio/laboratorios/lab02/canal/motor.ts';
import type { ConfiguracionDeCanal, EstadoDeCanal } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import { BYTES_DE_DATOS, LIMITE_DE_PASOS, generarCaso } from '../riscv/generador.ts';
import { ejecutarBinario } from '../riscv/interprete-independiente.ts';

export const SEMILLA_CANAL = 20260202;
export const CASOS_CANAL = 500;

interface CuadroVerificado {
  readonly nombre: string;
  readonly fuente: string;
  readonly ciclos: number;
  readonly retiradas: number;
  readonly burbujas: number;
  readonly coincideCicloACiclo: boolean;
}

export interface ResumenContrasteCanal {
  readonly semilla: number;
  readonly casosAlAzar: {
    readonly total: number;
    readonly instruccionesRetiradas: number;
    readonly ciclosSimulados: number;
    readonly diferencias: number;
  };
  readonly cuadrosDeFuentes: readonly CuadroVerificado[];
}

function ejecutarCanal(config: ConfiguracionDeCanal, maxCiclos = 60_000): EstadoDeCanal {
  let estado = motorDeCanal.iniciar(config);
  for (let i = 0; i < maxCiclos && estado.parada === null; i += 1) {
    estado = motorDeCanal.reducir(estado, { tipo: 'ciclo' }).estado;
  }
  return estado;
}

function verificarCuadros(): CuadroVerificado[] {
  const cuadros: CuadroVerificado[] = [];

  // 1. Tres instrucciones independientes (Dive into Systems §5.7): 7 ciclos con cauce
  const c1 = ejecutarCanal({
    programa: ['addi t0, zero, 1', 'addi t1, zero, 2', 'addi t2, zero, 3'].join('\n'),
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  });
  const fila3 = c1.diagrama[2];
  const ok1 =
    c1.ciclo === 7 &&
    c1.diagrama[0]?.etapas.if === 1 &&
    fila3?.etapas.ex === 1 &&
    fila3.etapas.id === 2 &&
    fila3.etapas.if === 3 &&
    c1.diagrama[6]?.etapas.wb === 3;
  cuadros.push({
    nombre: 'Tres instrucciones independientes (cauce de 5 etapas)',
    fuente: 'dive-into-systems-2020-c5-pipelining §5.7',
    ciclos: c1.ciclo,
    retiradas: c1.contadores.retiradas,
    burbujas: c1.totalBurbujasRegistradas,
    coincideCicloACiclo: ok1,
  });

  // 2. RAW sin adelantamiento (Patterson & Hennessy RISC-V §4.7): 2 burbujas, 8 ciclos
  const c2 = ejecutarCanal({
    programa: ['add t0, a0, a1', 'sub t1, t0, a2'].join('\n'),
    registros: [
      { banco: 'x', numero: 10, valor: 10 },
      { banco: 'x', numero: 11, valor: 5 },
      { banco: 'x', numero: 12, valor: 3 },
    ],
    segmentado: true,
    adelantamiento: false,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  });
  const ok2 =
    c2.ciclo === 8 &&
    c2.contadores.burbujasDatos === 2 &&
    c2.diagrama[3]?.burbujaEnEx === 'datos-raw' &&
    c2.diagrama[4]?.burbujaEnEx === 'datos-raw' &&
    c2.diagrama[5]?.etapas.ex === 2 &&
    c2.x[6] === 12;
  cuadros.push({
    nombre: 'Dependencia RAW sin adelantamiento (add → sub)',
    fuente: 'ref-patterson-hennessy-2020-cod-riscv §4.7',
    ciclos: c2.ciclo,
    retiradas: c2.contadores.retiradas,
    burbujas: c2.totalBurbujasRegistradas,
    coincideCicloACiclo: ok2,
  });

  // 3. Carga-uso con adelantamiento (Patterson & Hennessy RISC-V §4.7): 1 burbuja, 7 ciclos
  const c3 = ejecutarCanal({
    programa: ['lw t0, 0(s0)', 'sub t1, t0, a2'].join('\n'),
    datos: [40],
    registros: [
      { banco: 'x', numero: 8, valor: 0x2000 },
      { banco: 'x', numero: 12, valor: 7 },
    ],
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  });
  const ok3 =
    c3.ciclo === 7 &&
    c3.contadores.burbujasCargaUso === 1 &&
    c3.diagrama[3]?.burbujaEnEx === 'datos-carga-uso' &&
    c3.diagrama[4]?.etapas.ex === 2 &&
    c3.x[6] === 33;
  cuadros.push({
    nombre: 'Riesgo de carga y uso con adelantamiento (lw → sub)',
    fuente: 'ref-patterson-hennessy-2020-cod-riscv §4.7',
    ciclos: c3.ciclo,
    retiradas: c3.contadores.retiradas,
    burbujas: c3.totalBurbujasRegistradas,
    coincideCicloACiclo: ok3,
  });

  // 4. Salto tomado resuelto en EX vs ID (Patterson & Hennessy RISC-V §4.8): 2 burbujas en EX, 1 en ID
  const progSalto = [
    'beq zero, zero, fin',
    'addi t0, zero, 1',
    'addi t1, zero, 2',
    'fin:',
    'addi t2, zero, 9',
  ].join('\n');
  const c4Ex = ejecutarCanal({
    programa: progSalto,
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  });
  const c4Id = ejecutarCanal({
    programa: progSalto,
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'id',
    puertoUnicoDeMemoria: false,
  });
  const ok4 =
    c4Ex.ciclo === 8 &&
    c4Ex.contadores.burbujasControl === 2 &&
    c4Id.ciclo === 7 &&
    c4Id.contadores.burbujasControl === 1 &&
    c4Ex.x[7] === 9 &&
    c4Id.x[7] === 9;
  cuadros.push({
    nombre: 'Salto tomado resuelto en EX (2 burbujas) frente a ID (1 burbuja)',
    fuente: 'ref-patterson-hennessy-2020-cod-riscv §4.8',
    ciclos: c4Ex.ciclo,
    retiradas: c4Ex.contadores.retiradas,
    burbujas: c4Ex.totalBurbujasRegistradas,
    coincideCicloACiclo: ok4,
  });

  // 5. Riesgo estructural de memoria de puerto único (Patterson & Hennessy §4.6)
  const c5 = ejecutarCanal({
    programa: ['lw t0, 0(s0)', 'addi t1, zero, 1', 'addi t2, zero, 2', 'addi t3, zero, 3'].join('\n'),
    datos: [99],
    registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: true,
  });
  const ok5 =
    c5.ciclo === 9 &&
    c5.contadores.burbujasEstructurales === 1 &&
    c5.diagrama[3]?.burbujaEnIf === 'estructural' &&
    c5.x[5] === 99;
  cuadros.push({
    nombre: 'Riesgo estructural con puerto único de memoria (IF frente a MEM)',
    fuente: 'ref-patterson-hennessy-2020-cod-riscv §4.6',
    ciclos: c5.ciclo,
    retiradas: c5.contadores.retiradas,
    burbujas: c5.totalBurbujasRegistradas,
    coincideCicloACiclo: ok5,
  });

  return cuadros;
}

function ejecutarContraste(): void {
  let instruccionesRetiradas = 0;
  let ciclosSimulados = 0;
  let diferencias = 0;

  for (let indice = 0; indice < CASOS_CANAL; indice += 1) {
    const caso = generarCaso(SEMILLA_CANAL, indice);
    const ens = ensamblar(caso.fuente);
    if (!ens.correcto) throw new Error(`Caso ${String(indice)} no ensambla`);
    const palabras = ens.programa.instrucciones.map((i) => i.palabra);
    const ref = ejecutarBinario(palabras, caso.datos, BYTES_DE_DATOS, LIMITE_DE_PASOS);

    const adelantamiento = (indice & 1) === 0;
    const resolucionDeSalto = (indice & 2) === 0 ? 'ex' : 'id';
    const puertoUnicoDeMemoria = (indice & 4) !== 0;

    const fin = ejecutarCanal({
      programa: caso.fuente,
      datos: caso.datos,
      bytesDeDatos: BYTES_DE_DATOS,
      segmentado: true,
      adelantamiento,
      resolucionDeSalto,
      puertoUnicoDeMemoria,
    });

    instruccionesRetiradas += fin.contadores.retiradas;
    ciclosSimulados += fin.ciclo;

    const memCanal = fin.memoria.paginas.flatMap((p) => [...p]);
    const igual =
      fin.contadores.retiradas === ref.retiradas &&
      (fin.parada?.causa ?? null) === (ref.parada?.causa ?? null) &&
      (fin.parada?.pc ?? null) === (ref.parada?.pc ?? null) &&
      (fin.parada?.direccion ?? null) === (ref.parada?.direccion ?? null) &&
      fin.x.every((v, i) => v === ref.x[i]) &&
      fin.f.every((v, i) => v === ref.f[i]) &&
      memCanal.every((v, i) => v === ref.memoria[i]);

    if (!igual) {
      diferencias += 1;
      if (diferencias <= 3) {
        process.stderr.write(
          `Diferencia en caso ${String(indice)} (adel=${String(adelantamiento)}, salto=${resolucionDeSalto}, puerto=${String(puertoUnicoDeMemoria)}): canal=${String(fin.contadores.retiradas)}/${fin.parada?.causa ?? 'null'} ref=${String(ref.retiradas)}/${ref.parada?.causa ?? 'null'}\n`,
        );
      }
    }
  }

  const cuadrosDeFuentes = verificarCuadros();
  const resumen: ResumenContrasteCanal = {
    semilla: SEMILLA_CANAL,
    casosAlAzar: {
      total: CASOS_CANAL,
      instruccionesRetiradas,
      ciclosSimulados,
      diferencias,
    },
    cuadrosDeFuentes,
  };

  writeFileSync(
    new URL('./resultados.json', import.meta.url),
    `${JSON.stringify(resumen, null, 2)}\n`,
    'utf8',
  );
  process.stdout.write(
    `Contraste canal completado: ${String(CASOS_CANAL)} programas (${String(instruccionesRetiradas)} instrucciones, ${String(ciclosSimulados)} ciclos), ${String(diferencias)} diferencias; ${String(cuadrosDeFuentes.filter((c) => c.coincideCicloACiclo).length)}/${String(cuadrosDeFuentes.length)} cuadros exactos.\n`,
  );
  if (diferencias > 0 || cuadrosDeFuentes.some((c) => !c.coincideCicloACiclo)) {
    process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1] ?? ''}`) {
  ejecutarContraste();
}
