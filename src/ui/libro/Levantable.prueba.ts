/** `<Levantable>` dibujado de verdad, con una lámina pequeña y sin guion. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../pruebas/editorial/banco.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relato } from '#dominio/anatomia/relato.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

const lamina: Lamina = {
  id: 'lam-de-prueba',
  titulo: 'Una pieza',
  pregunta: '¿Qué se lee de ella?',
  omite: ['Los demás miembros.'],
  fuentes: [{ recurso: 'r-c23', lugar: '§6.2.5' }],
  piezas: [
    {
      id: 'gramos',
      padre: null,
      nombre: 'Los gramos',
      categoria: 'norma',
      queEs: 'Un `int`.',
      porQue: 'Se pesan.',
    },
  ],
  relaciones: [],
  recorridos: [],
};
const relatos: Readonly<Record<string, Relato>> = {
  gramos: {
    apartados: [
      { parrafos: ['Cuántos hay.'] },
      { titulo: 'Con `unsigned`, un −3 pasaría por bueno', parrafos: ['Se convertiría en otro número.'] },
    ],
  },
};

describe('<Levantable>', () => {
  it(
    'escribe como código lo que en el título de un apartado va entre acentos',
    { timeout: 60_000 },
    async () => {
      const html = await banco.dibujar('/src/ui/libro/Levantable.astro', {
        props: { lamina, relatos },
        slots: { dibujo: '<svg></svg>' },
      });
      const titulo = /<h4[^>]*>([\s\S]*?)<\/h4>/u.exec(html)?.[1];
      expect(titulo).toContain('<code>unsigned</code>');
      expect(titulo).not.toContain('`');
    },
  );
});
