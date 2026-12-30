import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { Opcion } from '#dominio/instrumentos/ins-el-compilador-supone/reglas.ts';
import { Fotogramas } from '#ui/laboratorio/Fotogramas.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import registrada from './Vista.tsx';

/** Los cuatro pasos de la función del principio con esas opciones, dibujados uno detrás de otro. */
const dibujada = (opcion: Opcion): string =>
  registrada.usar((mesa, dibujo) => {
    const [escena] = mesa.escenarios;
    const ajuste = dibujo.ajustes?.find(({ id }) => id === 'opcion');
    if (ajuste?.clase !== 'elegir') throw new Error('Falta el mando de las opciones');
    const configuracion = ajuste.poner(escena.configuracion, opcion);
    const vista = registrarVista({ ...mesa, escenarios: [{ ...escena, configuracion }] }, dibujo);
    return renderToStaticMarkup(<Fotogramas registrada={vista} escena={escena.id} respuesta={null} />);
  });

it('solo se tacha un apunte que se ha hecho', () => {
  expect(dibujada('o2')).not.toContain('ya no se fía');
  expect(dibujada('o2-sin-regla')).toContain('ya no se fía');
  expect(dibujada('sin-optimizar')).not.toContain('ya no se fía');
  expect(dibujada('sin-optimizar')).toContain('no apunta nada');
});
