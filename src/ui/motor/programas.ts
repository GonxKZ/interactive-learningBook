/** Todos los programas del motor. Se mandan compilar a la vez, y nadie espera a uno hasta que lo usa. */
import { crearPrograma } from './gpu.ts';
import type { Gl, Programa } from './gpu.ts';
import * as sombreadores from './sombreadores.ts';

export function crearProgramas(gl: Gl): Readonly<Record<string, Programa>> {
  const { VERTICES, SOLIDO, SOMBRA, IDENTIDAD, SILUETA, PANTALLA } = sombreadores;
  // Los que llevan `CORTE` calculan la sección píxel a píxel: solo se usan con lo que el corte parte.
  return {
    solido: crearPrograma(gl, VERTICES, SOLIDO),
    solidoCorte: crearPrograma(gl, VERTICES, SOLIDO, 'CORTE'),
    sombra: crearPrograma(gl, VERTICES, SOMBRA),
    sombraCorte: crearPrograma(gl, VERTICES, SOMBRA, 'CORTE'),
    identidad: crearPrograma(gl, VERTICES, IDENTIDAD),
    identidadCorte: crearPrograma(gl, VERTICES, IDENTIDAD, 'CORTE'),
    papel: crearPrograma(gl, VERTICES, SILUETA, 'PAPEL'),
    papelCorte: crearPrograma(gl, VERTICES, SILUETA, 'PAPEL', 'CORTE'),
    difuminar: crearPrograma(gl, PANTALLA, sombreadores.DIFUMINAR),
    letra: crearPrograma(gl, sombreadores.LETRA_VERTICES, sombreadores.LETRA),
    rincones: crearPrograma(gl, PANTALLA, sombreadores.RINCONES),
    reunir: crearPrograma(gl, PANTALLA, sombreadores.REUNIR),
    revelar: crearPrograma(gl, PANTALLA, sombreadores.REVELAR),
  };
}
