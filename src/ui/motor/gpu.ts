/** Lo que se le pide a WebGL2 una y otra vez: programas, texturas y los lienzos intermedios. */

export interface Programa {
  readonly programa: WebGLProgram;
  readonly u: (nombre: string) => WebGLUniformLocation | null;
  /** Pone un entero, si no lo tenía ya. El programa ha de estar en uso. */
  readonly entero: (nombre: string, valor: number) => void;
  /** Si ya está compilado. Preguntarlo no hace esperar a nadie; usarlo antes de tiempo para la página. */
  readonly listo: () => boolean;
}

const COMPLETION_STATUS_KHR = 0x91b1;

export type Gl = WebGL2RenderingContext;

/**
 * Si no hay tarjeta gráfica y lo pinta todo el procesador. Chrome tiene una opción para no dar el contexto en ese caso,
 * pero no siempre la cumple, así que se mira cómo se llama quien pinta.
 */
export function pintaElProcesador(gl: Gl): boolean {
  const ficha = gl.getExtension('WEBGL_debug_renderer_info');
  const quien: unknown = gl.getParameter(ficha === null ? gl.RENDERER : ficha.UNMASKED_RENDERER_WEBGL);
  return /swiftshader|llvmpipe|softpipe|software|basic render/iu.test(String(quien));
}

export function crearPrograma(
  gl: Gl,
  vertices: string,
  fragmentos: string,
  ...opciones: readonly string[]
): Programa {
  const cabecera = `#version 300 es\n${opciones.map((opcion) => `#define ${opcion}`).join('\n')}`;
  const compilar = (tipo: number, fuente: string): WebGLShader => {
    const sombreador = gl.createShader(tipo);
    if (sombreador === null) throw new Error('Se ha perdido la tarjeta gráfica');
    gl.shaderSource(sombreador, fuente.replace('#version 300 es', cabecera));
    gl.compileShader(sombreador);
    return sombreador;
  };
  const enParalelo = gl.getExtension('KHR_parallel_shader_compile') !== null;
  const programa = gl.createProgram();
  const partes = [compilar(gl.VERTEX_SHADER, vertices), compilar(gl.FRAGMENT_SHADER, fragmentos)];
  for (const parte of partes) gl.attachShader(programa, parte);
  gl.linkProgram(programa);
  const sitios = new Map<string, WebGLUniformLocation | null>();
  const enteros = new Map<string, number>();
  let comprobado = false;
  const u = (nombre: string): WebGLUniformLocation | null => {
    // Preguntar por el enlace obliga a esperar a que acabe de compilar: se deja para el primer uso.
    if (!comprobado) {
      comprobado = true;
      if (gl.getProgramParameter(programa, gl.LINK_STATUS) !== true && !gl.isContextLost())
        throw new Error(
          [gl.getProgramInfoLog(programa), ...partes.map((p) => gl.getShaderInfoLog(p))].join('\n'),
        );
    }
    const conocido = sitios.get(nombre);
    if (conocido !== undefined) return conocido;
    const sitio = gl.getUniformLocation(programa, nombre);
    sitios.set(nombre, sitio);
    return sitio;
  };
  return {
    programa,
    u,
    entero: (nombre, valor) => {
      if (enteros.get(nombre) === valor) return;
      enteros.set(nombre, valor);
      gl.uniform1i(u(nombre), valor);
    },
    listo: () => !enParalelo || gl.getProgramParameter(programa, COMPLETION_STATUS_KHR) !== false,
  };
}

export function crearTextura(gl: Gl, filtro: number = gl.NEAREST): WebGLTexture {
  const textura = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, textura);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return textura;
}

export interface Mapa {
  readonly fbo: WebGLFramebuffer;
  readonly textura: WebGLTexture;
}

export function crearMapaDeSombra(gl: Gl, lado: number): Mapa {
  const textura = crearTextura(gl, gl.LINEAR);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, lado, lado);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, textura, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  return { fbo, textura };
}

/** Unos pocos píxeles en los que se pinta quién es cada cosa en lugar de su color. */
export function crearHuella(gl: Gl, lado: number): WebGLFramebuffer {
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  for (const [formato, sitio] of [
    [gl.RGBA32UI, gl.COLOR_ATTACHMENT0],
    [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
  ] as const) {
    const capa = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, capa);
    gl.renderbufferStorage(gl.RENDERBUFFER, formato, lado, lado);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, sitio, gl.RENDERBUFFER, capa);
  }
  return fbo;
}

export interface Lienzos {
  readonly ancho: number;
  readonly alto: number;
  /** Cuatro muestras por píxel: los bordes salen lisos. */
  readonly nitido: WebGLFramebuffer;
  readonly resuelto: WebGLFramebuffer;
  readonly color: WebGLTexture;
  readonly marca: WebGLTexture;
  readonly fondo: WebGLTexture;
  readonly rincones: WebGLFramebuffer;
  readonly ao: WebGLTexture;
  /** La sombra sobre la página, y el paso intermedio para ablandarla. */
  readonly tapas: readonly [Mapa, Mapa];
  readonly acumulado: WebGLFramebuffer;
  readonly suma: WebGLTexture;
  readonly soltar: () => void;
}

export function crearLienzos(gl: Gl, ancho: number, alto: number): Lienzos {
  const soltar: (() => void)[] = [];
  const marco = (): WebGLFramebuffer => {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    soltar.push(() => gl.deleteFramebuffer(fbo));
    return fbo;
  };
  const imagen = (
    sitio: number,
    formato: number,
    w: number,
    h: number,
    filtro: number = gl.NEAREST,
  ): WebGLTexture => {
    const textura = crearTextura(gl, filtro);
    gl.texStorage2D(gl.TEXTURE_2D, 1, formato, w, h);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, sitio, gl.TEXTURE_2D, textura, 0);
    soltar.push(() => gl.deleteTexture(textura));
    return textura;
  };
  const nitido = marco();
  for (const [formato, sitio] of [
    [gl.RGBA8, gl.COLOR_ATTACHMENT0],
    [gl.RGBA8, gl.COLOR_ATTACHMENT1],
    [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
  ] as const) {
    const capa = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, capa);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, formato, ancho, alto);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, sitio, gl.RENDERBUFFER, capa);
    soltar.push(() => gl.deleteRenderbuffer(capa));
  }
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  const resuelto = marco();
  const color = imagen(gl.COLOR_ATTACHMENT0, gl.RGBA8, ancho, alto);
  const marca = imagen(gl.COLOR_ATTACHMENT1, gl.RGBA8, ancho, alto);
  const fondo = imagen(gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24, ancho, alto);
  const rincones = marco();
  const ao = imagen(gl.COLOR_ATTACHMENT0, gl.R8, Math.max(1, ancho >> 1), Math.max(1, alto >> 1), gl.LINEAR);
  const tapa = (): Mapa => {
    const fbo = marco();
    return {
      fbo,
      textura: imagen(gl.COLOR_ATTACHMENT0, gl.R8, Math.ceil(ancho / 3), Math.ceil(alto / 3), gl.LINEAR),
    };
  };
  const tapas = [tapa(), tapa()] as const;
  const acumulado = marco();
  const suma = imagen(gl.COLOR_ATTACHMENT0, gl.RGBA16F, ancho, alto);
  return {
    ancho,
    alto,
    nitido,
    resuelto,
    color,
    marca,
    fondo,
    rincones,
    ao,
    tapas,
    acumulado,
    suma,
    soltar: () => soltar.forEach((hacer) => hacer()),
  };
}
