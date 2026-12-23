/**
 * Con qué tinta va cada texto impreso. La tarjeta mira la cara entera, elige una y se acuerda de la última: así un texto
 * no sale mitad negro y mitad blanco, ni cambia de tinta en cada imagen cuando la claridad anda cerca del límite.
 */
import { crearTextura } from './gpu.ts';
import type { Gl, Mapa } from './gpu.ts';
import { LADO_DE_LAS_TINTAS as LADO } from './sombreadores.ts';

/** Unidad de textura en la que se leen. */
export const SITIO_DE_LAS_TINTAS = 10;

export class Tintas {
  private readonly gl: Gl;
  /** Un punto por texto. No se puede leer de donde se está escribiendo, así que hay dos: la última elección y la de ahora. */
  private readonly ultimas: Mapa;
  private readonly nuevas: Mapa;

  constructor(gl: Gl) {
    this.gl = gl;
    this.ultimas = crearPuntos(gl);
    this.nuevas = crearPuntos(gl);
  }

  get textura(): WebGLTexture {
    return this.ultimas.textura;
  }

  /** `dibujar` pone un punto por cada texto que se ve. Los demás se quedan con la tinta que tenían. */
  elegir(dibujar: () => void): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.nuevas.fbo);
    gl.viewport(0, 0, LADO, LADO);
    dibujar();
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.ultimas.fbo);
    gl.blitFramebuffer(0, 0, LADO, LADO, 0, 0, LADO, LADO, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }

  olvidar(): void {
    const { gl } = this;
    for (const { fbo } of [this.ultimas, this.nuevas]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    }
  }
}

function crearPuntos(gl: Gl): Mapa {
  const textura = crearTextura(gl);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, LADO, LADO);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0);
  return { fbo, textura };
}
