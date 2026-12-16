/**
 * Mide la compartición falsa en la máquina real (dos hilos fijados a los núcleos 0 y 2) y guarda
 * las cifras junto con las del modelo `lab02/coherencia` en `resultados.json`.
 *
 * Uso (siempre bajo el cerrojo de CPU):
 *   flock /tmp/estratos-cpu.lock node pruebas/lab02/coherencia/generar.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mesaDeCoherencia } from '#dominio/laboratorios/lab02/coherencia/mesa.ts';
import { motorDeCoherencia } from '#dominio/laboratorios/lab02/coherencia/motor.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));

function ejecutar(orden: string, argumentos: readonly string[]): string {
  return execFileSync(orden, argumentos, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function mediana(valores: readonly number[]): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.floor(ordenados.length / 2)] ?? 0;
}

function principal(): void {
  const compilador = (ejecutar('gcc', ['--version']).split('\n')[0] ?? '').trim();
  const cpu = (
    ejecutar('lscpu', [])
      .split('\n')
      .find((linea) => linea.startsWith('Model name:') || linea.startsWith('Nombre del modelo:')) ?? ''
  )
    .split(':')
    .slice(1)
    .join(':')
    .trim();

  const temporal = mkdtempSync(join(tmpdir(), 'estratos-falso-compartido-'));
  try {
    const binario = join(temporal, 'falso_compartido');
    ejecutar('gcc', ['-O2', '-pthread', join(CARPETA, 'falso_compartido.c'), '-o', binario]);
    const salida = ejecutar(binario, []);
    const rondas: { readonly juntosMs: number; readonly separadosMs: number }[] = [];
    for (const linea of salida.split('\n')) {
      const m = /juntos_ms=([\d.]+)\s+separados_ms=([\d.]+)/u.exec(linea);
      if (m === null) continue;
      rondas.push({ juntosMs: Number(m[1]), separadosMs: Number(m[2]) });
    }
    if (rondas.length === 0) throw new Error(`Salida inesperada:\n${salida}`);

    const medianaJuntosMs = Number(mediana(rondas.map((r) => r.juntosMs)).toFixed(3));
    const medianaSeparadosMs = Number(mediana(rondas.map((r) => r.separadosMs)).toFixed(3));
    const factorReal = Number((medianaJuntosMs / medianaSeparadosMs).toFixed(2));

    const escena = mesaDeCoherencia.escenarios.find(({ id }) => id === 'falso-compartir-mesi');
    if (escena?.comparar === undefined) throw new Error('Falta la escena falso-compartir-mesi.');

    const correrModelo = (configuracion: typeof escena.configuracion) => {
      let estado = motorDeCoherencia.iniciar(configuracion);
      for (let i = 0; i < escena.horizonte; i += 1) {
        const accion = motorDeCoherencia.siguiente(estado);
        if (accion === null) break;
        estado = motorDeCoherencia.reducir(estado, accion).estado;
      }
      return estado;
    };

    const juntas = correrModelo(escena.configuracion);
    const separadas = correrModelo(escena.comparar.configuracion);

    const resultado = {
      compilador,
      cpu,
      nucleosFijados: [0, 2],
      iteracionesPorHilo: 50_000_000,
      rondas,
      medianaJuntosMs,
      medianaSeparadosMs,
      factorReal,
      modelo: {
        escena: escena.id,
        mismaLinea: {
          transferencias: juntas.cuentas.transferenciasDeLinea,
          invalidaciones: juntas.cuentas.invalidaciones,
          ciclos: juntas.ciclos,
        },
        lineasDistintas: {
          transferencias: separadas.cuentas.transferenciasDeLinea,
          invalidaciones: separadas.cuentas.invalidaciones,
          ciclos: separadas.ciclos,
        },
        proporcionTransferencias: Number(
          (juntas.cuentas.transferenciasDeLinea / separadas.cuentas.transferenciasDeLinea).toFixed(2),
        ),
        proporcionCiclos: Number((juntas.ciclos / separadas.ciclos).toFixed(2)),
      },
    };
    writeFileSync(join(CARPETA, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`, 'utf8');
    process.stdout.write(
      `✓ Compartición falsa medida: ${medianaJuntosMs} ms juntos vs ${medianaSeparadosMs} ms separados (${factorReal}x). Modelo: ${juntas.cuentas.transferenciasDeLinea} vs ${separadas.cuentas.transferenciasDeLinea} transferencias (${resultado.modelo.proporcionTransferencias}x).\n`,
    );
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal();
}
