/** Los textos de la mesa, de corrido y tal como los oye el lector. Se guardan en `relatos/`. */
import { describe, expect, it } from 'vitest';
import { mesaDeReemplazo } from '#dominio/laboratorios/lab03/reemplazo/mesa.ts';
import {
  configurar,
  POLITICAS,
  type AccionDeReemplazo,
} from '#dominio/laboratorios/lab03/reemplazo/motor.ts';
import { contarEscena, contarPaso, contarPiezas } from '../relato.ts';

const { motor, escenarios } = mesaDeReemplazo;

describe('las escenas', () => {
  it.each(escenarios.map((escena) => [escena.id, escena] as const))('%s', async (id, escena) => {
    await expect(contarEscena(mesaDeReemplazo, escena)).toMatchFileSnapshot(`relatos/${id}.txt`);
  });
});

it('cada política se presenta', async () => {
  const presentadas = POLITICAS.map((politica) => {
    const estado = motor.iniciar(configurar({ politica, marcos: 1, nsMemoria: 80, nsDisco: 50_000 }));
    return contarPiezas(motor, estado);
  });
  await expect(`${presentadas.join('\n\n')}\n`).toMatchFileSnapshot('relatos/politicas.txt');
});

it('lo que hace el lector, y lo que no procede', async () => {
  const guion: readonly AccionDeReemplazo[] = [
    { tipo: 'elegir' },
    { tipo: 'cargar' },
    { tipo: 'reanudar', proceso: 'A' },
    { tipo: 'suspender', proceso: 'Z' },
    { tipo: 'suspender', proceso: 'A' },
    { tipo: 'suspender', proceso: 'A' },
    { tipo: 'pedir', proceso: 'A', pagina: 1, escritura: false },
    { tipo: 'siguiente-peticion' },
    { tipo: 'elegir' },
    { tipo: 'siguiente-peticion' },
    { tipo: 'pedir', proceso: 'B', pagina: 5, escritura: true },
    { tipo: 'cambiar-ventana', ventana: 2 },
    { tipo: 'peticion-entera' },
    { tipo: 'pedir', proceso: 'B', pagina: 5, escritura: true },
    { tipo: 'cargar' },
    { tipo: 'pedir', proceso: 'B', pagina: 5, escritura: true },
    { tipo: 'pedir', proceso: 'B', pagina: 6, escritura: false },
    { tipo: 'cargar' },
    { tipo: 'peticion-entera' },
    { tipo: 'pedir', proceso: 'B', pagina: 100, escritura: false },
    { tipo: 'pedir', proceso: 'Z', pagina: 1, escritura: false },
    { tipo: 'cambiar-ventana', ventana: 1 },
    { tipo: 'cambiar-ventana', ventana: 1 },
    { tipo: 'cambiar-ventana', ventana: 21 },
    { tipo: 'siguiente-peticion' },
    { tipo: 'siguiente-peticion' },
    { tipo: 'peticion-entera' },
    { tipo: 'reanudar', proceso: 'A' },
    { tipo: 'peticion-entera' },
    { tipo: 'peticion-entera' },
    { tipo: 'peticion-entera' },
  ];
  const programas = [
    { proceso: 'A', peticiones: [{ pagina: 1, escritura: true }] },
    { proceso: 'B', peticiones: [{ pagina: 2 }, { pagina: 5 }] },
  ];
  const relatos = (['conjunto-de-trabajo', 'reloj-y-escritura'] as const).map((politica) => {
    let estado = motor.iniciar(configurar({ politica, marcos: 2, programas, primeraVez: 'ceros' }));
    const pasos = guion.map((accion) => {
      const contado = contarPaso(motor, estado, accion);
      ({ estado } = contado);
      return contado.texto;
    });
    return [...pasos, contarPiezas(motor, estado)].join('\n');
  });
  await expect(`${relatos.join('\n\n')}\n`).toMatchFileSnapshot('relatos/acciones-del-lector.txt');
});
