/** Pinta la caja y su memoria en un lienzo, a dos tintas. Aquí están los grosores y las tramas, y nada más. */
import type { Contagio } from '#dominio/particulas/contagio.ts';
import { leerParticula, sitioDe } from '#dominio/particulas/bufer.ts';
import {
  BYTES_POR_LINEA,
  bytesDeLaMemoria,
  seLee,
  trozosDe,
  type Campo,
  type Disposicion,
} from '#dominio/particulas/memoria.ts';
import { tramoDelHilo, VERSIONES } from '#dominio/particulas/versiones.ts';
import {
  aPantalla,
  bytesEnPantalla,
  celdaEnPantalla,
  fronteraEntreHilos,
  hiloHasta,
  juntarSeguidos,
  lineaEnPantalla,
  RAYADO,
  radioDelPunto,
  tramaPara,
  type PlanoDeLaCaja,
  type PlanoDeLaMemoria,
  type Punto,
  type Rectangulo,
} from './geometria.ts';
import { contornoDe, grabar, type Raya } from './grabado.ts';
import type { Seguida, Sesion } from './sesion.ts';
import type { Tinta } from './tinta.ts';

/** Las hojas transparentes que se pueden poner encima de la caja. */
export interface Capas {
  /** A quién mira la partícula que se sigue, y quién la empuja. */
  readonly vecinas: boolean;
  /** La línea que une las partículas en el orden en que están en la memoria. */
  readonly orden: boolean;
}

export interface Cuadro {
  readonly sesion: Sesion;
  readonly seguida: Seguida | null;
  readonly contagio: Contagio | null;
  /** La que se está señalando en el texto, si hay alguna. */
  readonly senalada: number | null;
  readonly capas: Capas;
  readonly caja: PlanoDeLaCaja;
  /** `null` si el capítulo ha pedido la caja sola. */
  readonly memoria: { readonly plano: PlanoDeLaMemoria; readonly alLado: boolean } | null;
  readonly tinta: Tinta;
}

/** Un empuje de este tamaño se dibuja con una flecha tan larga como el radio de una partícula. */
const EMPUJE_DE_REFERENCIA = 18;

export class Lienzo {
  readonly #ctx: CanvasRenderingContext2D;
  /** El dibujo de la memoria no cambia de un paso a otro: se guarda con la clave de lo que lo decide. */
  #fondo: { readonly clave: string; readonly dibujo: OffscreenCanvas } | null = null;
  #densidad = 1;

  constructor(ctx: CanvasRenderingContext2D) {
    this.#ctx = ctx;
  }

  ajustar(ancho: number, alto: number, densidad: number): void {
    this.#densidad = densidad;
    this.#ctx.canvas.width = Math.round(ancho * densidad);
    this.#ctx.canvas.height = Math.round(alto * densidad);
    this.olvidar();
  }

  /** Tira lo guardado. Hace falta al cambiar de tamaño o de tema. */
  olvidar(): void {
    this.#fondo = null;
  }

  pintar(cuadro: Cuadro): void {
    const ctx = this.#ctx;
    ctx.setTransform(this.#densidad, 0, 0, this.#densidad, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    this.#pintarCaja(cuadro);
    if (cuadro.memoria !== null) this.#pintarMemoria(cuadro, cuadro.memoria.plano, cuadro.memoria.alLado);
  }

  // — Trazos ———————————————————————————————————————————————————————————————————————————————

  #rellenar(rectangulos: readonly Rectangulo[], color: string, opacidad = 1): void {
    const ctx = this.#ctx;
    ctx.globalAlpha = opacidad;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const { x, y, ancho, alto } of rectangulos) ctx.rect(x, y, ancho, alto);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  #trazar(puntos: readonly Punto[], color: string, grosor: number, opacidad = 1): void {
    const ctx = this.#ctx;
    ctx.globalAlpha = opacidad;
    ctx.strokeStyle = color;
    ctx.lineWidth = grosor;
    ctx.beginPath();
    for (const [k, [x, y]] of puntos.entries()) {
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  #anillo([x, y]: Punto, radio: number, color: string, grosor: number, trazos: number[] = []): void {
    const ctx = this.#ctx;
    ctx.setLineDash(trazos);
    ctx.strokeStyle = color;
    ctx.lineWidth = grosor;
    ctx.beginPath();
    ctx.arc(x, y, radio, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // — La caja ————————————————————————————————————————————————————————————————————————————————

  #pintarCaja(cuadro: Cuadro): void {
    const ctx = this.#ctx;
    const { caja, tinta, seguida, sesion, capas, contagio } = cuadro;
    const { x, y, ancho, alto } = caja.marco;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, ancho, alto);
    ctx.clip();
    ctx.fillStyle = tinta.papel;
    ctx.fillRect(x, y, ancho, alto);
    if (seguida !== null && capas.vecinas) this.#pintarCeldas(cuadro, seguida);
    if (sesion.conRejilla) this.#pintarRejilla(cuadro);
    const trama = tramaPara(caja.escala);
    if (trama !== null) {
      const { rayas, marcadas } = grabar(caja, sesion.bufer, contagio?.distinta ?? null, trama);
      this.#pintarRayas(rayas, tinta.tinta);
      this.#pintarRayas(marcadas, tinta.acento);
    }
    this.#pintarFranjas(cuadro);
    if (seguida !== null && capas.vecinas) this.#pintarAlcance(cuadro, seguida);
    ctx.restore();
    ctx.strokeStyle = tinta.tinta;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, ancho, alto);
    if (capas.orden) this.#pintarOrden(cuadro);
    this.#pintarPuntos(cuadro);
    this.#pintarEstela(cuadro);
    if (seguida !== null) this.#pintarSeguida(cuadro, seguida);
    this.#pintarSenalada(cuadro);
  }

  /**
   * Cada raya es un trazado aparte. Con todas juntas, Chrome suaviza el borde con solo cuatro grises por píxel,
   * y donde la raya engorda despacio se ven escalones.
   */
  #pintarRayas(rayas: readonly Raya[], color: string): void {
    const ctx = this.#ctx;
    ctx.fillStyle = color;
    for (const raya of rayas) {
      ctx.beginPath();
      for (const [x, y] of contornoDe(raya)) ctx.lineTo(x, y);
      ctx.fill();
    }
  }

  #pintarCeldas({ caja, sesion, tinta }: Cuadro, { vecindario }: Seguida): void {
    const { celdasPorLado } = sesion.bufer;
    this.#rellenar(
      vecindario.celdas.map((celda) => celdaEnPantalla(caja, celda, celdasPorLado)),
      tinta.acentoSuave,
    );
  }

  #pintarRejilla({ caja, sesion, tinta }: Cuadro): void {
    // Con las celdas muy pequeñas, las rayas taparían lo que hay dentro.
    const opacidad = Math.min(0.8, (caja.escala - 12) / 50);
    if (opacidad <= 0) return;
    for (let n = 1; n < sesion.bufer.celdasPorLado; n += 1) {
      this.#trazar([aPantalla(caja, n, 0), aPantalla(caja, n, caja.lado)], tinta.linea, 0.75, opacidad);
      this.#trazar([aPantalla(caja, 0, n), aPantalla(caja, caja.lado, n)], tinta.linea, 0.75, opacidad);
    }
  }

  #pintarPuntos({ caja, sesion, contagio, tinta }: Cuadro): void {
    const ctx = this.#ctx;
    const { bufer } = sesion;
    const radio = radioDelPunto(caja.escala);
    const discos = (color: string, r: number, cual: (i: number) => boolean): void => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < bufer.cuantas; i += 1) {
        if (!cual(i)) continue;
        const p = leerParticula(bufer, i);
        const [x, y] = aPantalla(caja, p.x, p.y);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 2 * Math.PI);
      }
      ctx.fill();
    };
    // Un cerco de papel la separa de las rayas.
    if (radio > 1.5) discos(tinta.papel, radio + 1.5, () => true);
    discos(tinta.tinta, radio, (i) => contagio?.distinta[i] !== 1);
    discos(tinta.acento, radio, (i) => contagio?.distinta[i] === 1);
  }

  #pintarOrden({ caja, sesion, tinta }: Cuadro): void {
    const { bufer } = sesion;
    const puntos = Array.from({ length: bufer.cuantas }, (_, i) => {
      const p = leerParticula(bufer, i);
      return aPantalla(caja, p.x, p.y);
    });
    this.#ctx.lineJoin = 'round';
    const grosor = Math.min(1.75, Math.max(0.5, caja.escala / 24));
    this.#trazar(puntos, tinta.papel, grosor + 2.5);
    this.#trazar(puntos, tinta.tinta, grosor);
  }

  #pintarFranjas({ caja, sesion, tinta }: Cuadro): void {
    const { hilos } = VERSIONES[sesion.version];
    const { celdasPorLado } = sesion.bufer;
    for (let h = 1; h < hilos; h += 1) {
      const [primera] = tramoDelHilo(celdasPorLado ** 2, h, hilos);
      const frontera = fronteraEntreHilos(caja, primera, celdasPorLado);
      this.#trazar(frontera, tinta.papel, 9);
      this.#trazar(frontera, tinta.tinta, 2);
    }
  }

  #pintarEstela({ caja, sesion, tinta }: Cuadro): void {
    const ctx = this.#ctx;
    const { estela } = sesion;
    const radio = Math.max(1, radioDelPunto(caja.escala) * 0.5);
    ctx.fillStyle = tinta.acento;
    for (const [k, [x, y]] of estela.entries()) {
      const [px, py] = aPantalla(caja, x, y);
      ctx.globalAlpha = 0.8 * ((k + 1) / estela.length) ** 1.5;
      ctx.beginPath();
      ctx.arc(px, py, radio, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** Hasta dónde llega el empuje de una partícula. */
  #pintarAlcance({ caja, tinta }: Cuadro, { particula }: Seguida): void {
    if (caja.escala < 10) return;
    const aqui = aPantalla(caja, particula.x, particula.y);
    this.#anillo(aqui, caja.escala, tinta.papel, 3.5);
    this.#anillo(aqui, caja.escala, tinta.acento, 1.25, [5, 4]);
  }

  #pintarSeguida(cuadro: Cuadro, { particula, vecindario }: Seguida): void {
    const ctx = this.#ctx;
    const { caja, sesion, tinta, capas } = cuadro;
    const aqui = aPantalla(caja, particula.x, particula.y);
    const radio = radioDeLaSeguida(caja.escala);

    if (sesion.sinTocar !== null) {
      // Dónde estaría si nadie la hubiera tocado.
      const otra = leerParticula(sesion.sinTocar, sitioDe(sesion.sinTocar, particula.id));
      const alli = aPantalla(caja, otra.x, otra.y);
      ctx.setLineDash([3, 3]);
      this.#trazar([aqui, alli], tinta.tinta, 1.25);
      ctx.setLineDash([]);
      this.#anillo(alli, radio, tinta.papel, 4);
      this.#anillo(alli, radio, tinta.tinta, 1.5);
    }

    if (capas.vecinas && caja.escala >= 10) {
      for (const vecina of vecindario.vecinas) {
        if (vecina.empuje === null) continue;
        const alli = aPantalla(caja, vecina.x, vecina.y);
        this.#trazar([aqui, alli], tinta.papel, 4);
        this.#trazar([aqui, alli], tinta.acento, 1.5);
      }
      this.#flecha(caja, aqui, vecindario.total, tinta);
    }

    ctx.fillStyle = tinta.papel;
    ctx.beginPath();
    ctx.arc(...aqui, radio + 2, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = tinta.acento;
    ctx.beginPath();
    ctx.arc(...aqui, radio, 0, 2 * Math.PI);
    ctx.fill();
  }

  #pintarSenalada({ caja, sesion, senalada, tinta }: Cuadro): void {
    if (senalada === null) return;
    const p = leerParticula(sesion.bufer, sitioDe(sesion.bufer, senalada));
    const aqui = aPantalla(caja, p.x, p.y);
    this.#anillo(aqui, radioDeLaSeguida(caja.escala) + 4, tinta.papel, 5);
    this.#anillo(aqui, radioDeLaSeguida(caja.escala) + 4, tinta.acento, 2);
  }

  #flecha(
    { marco, escala }: PlanoDeLaCaja,
    [x, y]: Punto,
    { fx, fy }: { readonly fx: number; readonly fy: number },
    tinta: Tinta,
  ): void {
    const largo = (escala / 2 / EMPUJE_DE_REFERENCIA) * Math.hypot(fx, fy);
    if (largo < 8) return;
    const ctx = this.#ctx;
    const punta = Math.min(12, 5 + largo / 8);
    ctx.save();
    // Fuera de la caja hay texto. Una flecha que apunta a la pared se queda en la pared.
    ctx.beginPath();
    ctx.rect(marco.x, marco.y, marco.ancho, marco.alto);
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(-fy, fx));
    ctx.beginPath();
    ctx.rect(0, -1.5, largo - punta, 3);
    ctx.moveTo(largo, 0);
    ctx.lineTo(largo - punta, punta * 0.45);
    ctx.lineTo(largo - punta, -punta * 0.45);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tinta.papel;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = tinta.tinta;
    ctx.fill();
    ctx.restore();
  }

  // — La memoria —————————————————————————————————————————————————————————————————————————————

  #pintarMemoria(cuadro: Cuadro, plano: PlanoDeLaMemoria, alLado: boolean): void {
    const ctx = this.#ctx;
    const { sesion, seguida, senalada, tinta, capas, caja } = cuadro;
    const { disposicion } = VERSIONES[sesion.version];
    const { cuantas } = sesion;
    const { marco } = plano;
    const clave = `${disposicion} ${cuantas}`;
    if (this.#fondo?.clave !== clave) {
      this.#fondo = { clave, dibujo: this.#dibujarFondo(plano, disposicion, cuantas, tinta) };
    }
    const { dibujo } = this.#fondo;
    ctx.drawImage(dibujo, marco.x, marco.y, dibujo.width / this.#densidad, dibujo.height / this.#densidad);

    const huecosDe = (sitio: number, id: number, vale: (campo: Campo) => boolean): readonly Rectangulo[] =>
      juntarSeguidos(
        trozosDe(disposicion, cuantas, sitio, id)
          .filter(({ campo }) => vale(campo))
          .flatMap(({ direccion, bytes }) => bytesEnPantalla(plano, direccion, bytes)),
      );
    if (senalada !== null) {
      for (const { x, y, ancho, alto } of huecosDe(
        sitioDe(sesion.bufer, senalada),
        senalada,
        (campo) => campo !== 'dibujo',
      )) {
        ctx.strokeStyle = tinta.acento;
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, ancho + 2, alto + 2);
      }
    }
    if (seguida === null) return;

    if (capas.vecinas) {
      const lineas = seguida.lectura.lineas.map((linea) => lineaEnPantalla(plano, linea));
      this.#rellenar(lineas, tinta.acento, 0.22);
      const leidos = seguida.vecindario.vecinas.flatMap(({ sitio, id }) => huecosDe(sitio, id, seLee));
      this.#rellenar(leidos, tinta.acento);
    }

    const suyos = huecosDe(seguida.sitio, seguida.particula.id, (campo) => campo !== 'dibujo');
    const aqui = aPantalla(caja, seguida.particula.x, seguida.particula.y);
    this.#rellenar(suyos, tinta.acento);
    for (const destino of suyos) {
      // Con la memoria debajo, el hilo cruzaría por encima del texto que hay entre las dos.
      if (alLado) {
        const [salida, a, b, llegada] = hiloHasta(aqui, destino);
        ctx.beginPath();
        ctx.moveTo(...salida);
        ctx.bezierCurveTo(...a, ...b, ...llegada);
        ctx.strokeStyle = tinta.papel;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = tinta.acento;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.strokeStyle = tinta.tinta;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(destino.x - 1.5, destino.y - 1.5, destino.ancho + 3, destino.alto + 3);
    }
  }

  #dibujarFondo(
    plano: PlanoDeLaMemoria,
    disposicion: Disposicion,
    cuantas: number,
    tinta: Tinta,
  ): OffscreenCanvas {
    const { marco } = plano;
    const fondo = new OffscreenCanvas(
      Math.max(1, Math.ceil(marco.ancho * this.#densidad)),
      Math.max(1, Math.ceil(marco.alto * this.#densidad)),
    );
    const ctx = fondo.getContext('2d');
    if (ctx === null) return fondo;
    ctx.scale(this.#densidad, this.#densidad);
    ctx.translate(-marco.x, -marco.y);

    // El papel es pautado, con un renglón por línea de caché. Lo que sobra en esta versión se queda en blanco.
    ctx.fillStyle = tinta.linea;
    ctx.globalAlpha = 0.4;
    for (let linea = 0; linea < plano.columnas * plano.lineasPorColumna; linea += 1) {
      const { x, y, ancho, alto } = lineaEnPantalla(plano, linea);
      ctx.fillRect(x, y + alto - 0.5, ancho, 0.5);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = tinta.hundido;
    const lineas = bytesDeLaMemoria(disposicion, cuantas) / BYTES_POR_LINEA;
    for (let linea = 0; linea < lineas; linea += 1) {
      const { x, y, ancho, alto } = lineaEnPantalla(plano, linea);
      ctx.fillRect(x, y, ancho, alto);
    }

    ctx.strokeStyle = tinta.tinta;
    ctx.lineWidth = plano.altoDeLinea;
    // Con cuatro bytes en menos de cinco píxeles, un rayado sería ruido: se pinta su tono medio.
    const menudo = (4 * plano.anchoDeLinea) / BYTES_POR_LINEA < 5;
    for (let i = 0; i < cuantas; i += 1) {
      for (const { campo, direccion, bytes } of trozosDe(disposicion, cuantas, i, i)) {
        const [raya, hueco] = RAYADO[campo];
        ctx.globalAlpha = menudo ? raya / (raya + hueco) : 1;
        ctx.setLineDash(menudo || hueco === 0 ? [] : [raya, hueco]);
        for (const { x, y, ancho, alto } of bytesEnPantalla(plano, direccion, bytes)) {
          ctx.beginPath();
          ctx.moveTo(x, y + alto / 2);
          ctx.lineTo(x + ancho - (menudo ? 0 : 1), y + alto / 2);
          ctx.stroke();
        }
      }
    }
    return fondo;
  }
}

const radioDeLaSeguida = (escala: number): number => Math.max(4.5, radioDelPunto(escala) * 1.4);
