/** Una simulación citada en un capítulo, con dibujo y sin él: nunca queda una figura vacía ni escondida. */
import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../pruebas/editorial/banco.ts';
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import { registroSinDefectos } from './registro.ts';
import { carpetasDe } from './vistas.ts';

/** `Instrumento.astro` y `Laboratorio.astro` cargan todos los motores del libro, y con la máquina ocupada tarda. */
const CARGAR_EL_REGISTRO = 240_000;

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, CARGAR_EL_REGISTRO);
afterAll(async () => {
  await banco.cerrar();
});

const dibujar = (componente: 'Mesa' | 'Instrumento' | 'Laboratorio', props: Record<string, unknown>) =>
  banco.dibujar(`/src/ui/laboratorio/${componente}.astro`, { locals: {}, props });

const SIMULADOR = 'Aquí irá un simulador que todavía se está construyendo.';
const LABORATORIO = 'Aquí irá un laboratorio que todavía se está construyendo.';

/** Lo que ve quien lee, y que no se carga nada para enseñarlo. */
function esperarAviso(html: string, frase: string, atributos: RegExp): void {
  expect(html).toContain(frase);
  expect(html).toMatch(atributos);
  expect(html).not.toMatch(/\shidden[\s=>]|<script|<estratos-banco|banco-marco|undefined/u);
}

const conDibujo = (id: IdMotor): boolean =>
  carpetasDe(id).some((carpeta) => existsSync(`.${carpeta}/Vista.tsx`));

describe('una simulación en su sitio de la página', () => {
  it('con dibujo, sale su lámina y no el aviso', async () => {
    const html = await dibujar('Mesa', { mesa: 'ins-muestra', escena: 'con-y-sin' });
    expect(html).toMatch(/<figure class="banco-marco" data-mesa="ins-muestra" data-escena="con-y-sin"/u);
    expect(html).toContain('<estratos-banco');
    expect(html).not.toContain('data-en-obras');
  });

  it('sin dibujo, dice que se está construyendo', async () => {
    const instrumento = { mesa: 'ins-sin-dibujo', escena: 'una', instrumento: 'ins-sin-dibujo' };
    esperarAviso(
      await dibujar('Mesa', instrumento),
      SIMULADOR,
      /<figure[^>]* data-en-obras[^>]* data-instrumento="ins-sin-dibujo" data-escena="una"/u,
    );
    const laboratorio = { mesa: 'lab99/sin-dibujo', escena: 'una', laboratorio: 'lab99' };
    esperarAviso(
      await dibujar('Mesa', laboratorio),
      LABORATORIO,
      /<figure[^>]* data-en-obras[^>]* data-laboratorio="lab99" data-escena="una"/u,
    );
  });

  it(
    'si aún no está en el registro, sale el mismo aviso',
    async () => {
      esperarAviso(
        await dibujar('Instrumento', { id: 'ins-por-hacer', escena: 'una' }),
        SIMULADOR,
        /data-instrumento="ins-por-hacer" data-escena="una"/u,
      );
      esperarAviso(await dibujar('Instrumento', { id: 'ins-por-hacer' }), SIMULADOR, /data-instrumento=/u);
      esperarAviso(
        await dibujar('Laboratorio', { id: 'lab99', escena: 'mesa/una' }),
        LABORATORIO,
        /data-laboratorio="lab99" data-escena="mesa\/una"/u,
      );
    },
    CARGAR_EL_REGISTRO,
  );

  // Cuando tengan todos su dibujo, aquí no quedará ninguno.
  it(
    'los que ya tienen motor y todavía no tienen dibujo también lo dicen',
    async () => {
      const { instrumentos, laboratorios } = registroSinDefectos();
      for (const id of [...instrumentos.keys()].filter((uno) => !conDibujo(uno)))
        esperarAviso(
          await dibujar('Instrumento', { id }),
          SIMULADOR,
          new RegExp(`data-instrumento="${id}"`, 'u'),
        );
      for (const [id, { mesas }] of laboratorios)
        for (const mesa of [...mesas.keys()].filter((una) => !conDibujo(una))) {
          const [escena] = mesas.get(mesa)?.usar(({ escenarios }) => escenarios.map((suya) => suya.id)) ?? [];
          const citada = `${mesa.slice(id.length + 1)}/${escena ?? ''}`;
          esperarAviso(
            await dibujar('Laboratorio', { id, escena: citada }),
            LABORATORIO,
            new RegExp(`data-laboratorio="${id}"`, 'u'),
          );
        }
    },
    CARGAR_EL_REGISTRO,
  );
});
