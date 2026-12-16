import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { VERSIONES_P, type IdVersionP } from '#dominio/particulas/modelo.ts';
import { canal } from '#ui/armazon/canal.ts';
import {
  avanzarSesion,
  buscarParticulaMasCercana,
  crearSesionCaja,
  inspeccionarParticula,
  muestrasParaSvg,
  type SesionCaja,
} from './estado-caja.ts';

export type FocoDeCaja = 'nada' | 'rejilla' | 'vecinas' | 'simd' | 'bytes';
export type EscalaDeCaja = 'compacta' | 'normal' | 'amplia';

export interface PropsCajaDeParticulas {
  /** Versión inicial del hilo «P» (P0 a P10). */
  readonly version?: IdVersionP;
  /** Número inicial de partículas (de 1 a 10.000). */
  readonly cuantas?: number;
  /** Semilla de `mulberry32`. */
  readonly semilla?: number;
  /** Qué capa se enciende al abrir la caja. */
  readonly senalar?: FocoDeCaja;
  /** Tamaño visual en la página. */
  readonly escala?: EscalaDeCaja;
  /** Identificador de partícula seleccionada al empezar. */
  readonly seleccionada?: number | null;
  /** Título visible y etiqueta accesible de la figura. */
  readonly titulo?: string;
}

const CANTIDADES: readonly number[] = [1, 16, 64, 256, 1024, 10000];

const elegirVersion = (valor: string): IdVersionP => VERSIONES_P.find((v) => v.id === valor)?.id ?? 'P1';

const elegirCantidad = (valor: string): number => {
  const numero = Number.parseInt(valor, 10);
  return CANTIDADES.includes(numero) ? numero : 16;
};

interface PaletaLienzo {
  readonly papel: string;
  readonly tinta: string;
  readonly tintaSecundaria: string;
  readonly linea: string;
  readonly acento: string;
  readonly acentoSuave: string;
  readonly sobreAcento: string;
}

function leerPaleta(elemento: HTMLElement): PaletaLienzo {
  const estilo = getComputedStyle(elemento);
  const leer = (nombre: string, respaldo: string): string => {
    const valor = estilo.getPropertyValue(nombre).trim();
    return valor.length > 0 ? valor : respaldo;
  };
  return {
    papel: leer('--papel', '#f8f7f3'),
    tinta: leer('--tinta', '#222430'),
    tintaSecundaria: leer('--tinta-secundaria', '#555866'),
    linea: leer('--linea', '#d6d4cd'),
    acento: leer('--acento', '#2c6280'),
    acentoSuave: leer('--acento-suave', '#dce8ef'),
    sobreAcento: leer('--sobre-acento', '#fbfaf7'),
  };
}

function pintarLienzo(
  lienzo: HTMLCanvasElement,
  sesion: SesionCaja,
  paleta: PaletaLienzo,
  mostrarRejilla: boolean,
  mostrarVecinas: boolean,
  seleccionada: number | null,
): void {
  const rect = lienzo.getBoundingClientRect();
  const anchoCss = Math.max(200, Math.round(rect.width));
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const pixeles = Math.round(anchoCss * dpr);
  if (lienzo.width !== pixeles || lienzo.height !== pixeles) {
    lienzo.width = pixeles;
    lienzo.height = pixeles;
  }
  const ctx = lienzo.getContext('2d');
  if (ctx === null) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = paleta.papel;
  ctx.fillRect(0, 0, anchoCss, anchoCss);

  const margen = 14;
  const interior = anchoCss - margen * 2;
  const escala = interior / sesion.lado;
  const aPxX = (x: number): number => margen + x * escala;
  const aPxY = (y: number): number => anchoCss - margen - y * escala;

  const infoSel = seleccionada === null ? null : inspeccionarParticula(sesion, seleccionada);

  // 1. Rejilla uniforme (si se pide y caben las líneas con claridad).
  if (mostrarRejilla && sesion.celdasPorLado <= 64) {
    ctx.strokeStyle = paleta.linea;
    ctx.lineWidth = 1;
    for (let k = 1; k < sesion.celdasPorLado; k += 1) {
      const gx = aPxX(k);
      const gy = aPxY(k);
      ctx.beginPath();
      ctx.moveTo(gx, margen);
      ctx.lineTo(gx, anchoCss - margen);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(margen, gy);
      ctx.lineTo(anchoCss - margen, gy);
      ctx.stroke();
    }
  }

  // 2. Celda seleccionada y bloque de 3x3 vecinas con trazo discontinuo y trama.
  if (infoSel !== null && (mostrarVecinas || mostrarRejilla)) {
    const limiteCelda = (c: number): [number, number] => [
      c,
      c === sesion.celdasPorLado - 1 ? sesion.lado : c + 1,
    ];
    if (mostrarVecinas) {
      ctx.save();
      ctx.strokeStyle = paleta.acento;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      for (let dy = -1; dy <= 1; dy += 1) {
        const cy = infoSel.cy + dy;
        if (cy < 0 || cy >= sesion.celdasPorLado) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const cx = infoSel.cx + dx;
          if (cx < 0 || cx >= sesion.celdasPorLado) continue;
          const [x0, x1] = limiteCelda(cx);
          const [y0, y1] = limiteCelda(cy);
          const rx = aPxX(x0);
          const ry = aPxY(y1);
          const rw = (x1 - x0) * escala;
          const rh = (y1 - y0) * escala;
          if (dx === 0 && dy === 0) {
            ctx.fillStyle = paleta.acentoSuave;
            ctx.fillRect(rx, ry, rw, rh);
          }
          ctx.strokeRect(rx, ry, rw, rh);
        }
      }
      ctx.restore();

      // Círculo de radio de corte r_c = 1 alrededor de la partícula elegida.
      ctx.save();
      ctx.strokeStyle = paleta.acento;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.arc(aPxX(infoSel.valorX), aPxY(infoSel.valorY), escala, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Borde de la caja [0, L] x [0, L].
  ctx.strokeStyle = paleta.tintaSecundaria;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(margen, margen, interior, interior);

  // 3. Partículas: punto fino con 10.000, círculo con vector de velocidad con pocas.
  const radio =
    sesion.cuantas === 1
      ? 10
      : sesion.cuantas <= 32
        ? 6
        : sesion.cuantas <= 256
          ? 3.2
          : sesion.cuantas <= 1024
            ? 2
            : 1.1;

  ctx.fillStyle = paleta.tinta;
  if (sesion.detallada !== null) {
    for (const p of sesion.detallada.particulas) {
      if (p.id === seleccionada) continue;
      const px = aPxX(p.x);
      const py = aPxY(p.y);
      ctx.beginPath();
      ctx.arc(px, py, radio, 0, Math.PI * 2);
      ctx.fill();
      if (sesion.cuantas <= 16) {
        ctx.fillStyle = paleta.tintaSecundaria;
        ctx.font = '11px monospace';
        const aLaIzquierda = px > anchoCss - margen - 24;
        ctx.textAlign = aLaIzquierda ? 'right' : 'left';
        ctx.fillText(String(p.id), aLaIzquierda ? px - radio - 3 : px + radio + 3, py + 4);
        ctx.textAlign = 'left';
        ctx.fillStyle = paleta.tinta;
      }
    }
  } else if (sesion.planos !== null) {
    const p = sesion.planos;
    const tam = Math.max(1.4, radio * 1.4);
    for (let i = 0; i < sesion.cuantas; i += 1) {
      const px = aPxX(p.x.getFloat32(i * 4, true));
      const py = aPxY(p.y.getFloat32(i * 4, true));
      ctx.fillRect(px - tam / 2, py - tam / 2, tam, tam);
    }
  }

  // 4. Partícula seleccionada: aro doble y flecha de velocidad.
  if (infoSel !== null) {
    const sx = aPxX(infoSel.valorX);
    const sy = aPxY(infoSel.valorY);
    const rSel = Math.max(radio + 2, 5.5);

    // Vector de velocidad (visible con pocas partículas o cuando va deprisa).
    const vxPx = infoSel.valorVx * Math.min(28, escala * 0.45);
    const vyPx = -infoSel.valorVy * Math.min(28, escala * 0.45);
    if (Math.hypot(vxPx, vyPx) > 2) {
      ctx.strokeStyle = paleta.acento;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + vxPx, sy + vyPx);
      ctx.stroke();
    }

    ctx.fillStyle = paleta.acento;
    ctx.beginPath();
    ctx.arc(sx, sy, rSel, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = paleta.sobreAcento;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, rSel - 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

const suscribirVacio = (): (() => void) => () => undefined;

const suscribirMovimientoReducido = (alCambiar: () => void): (() => void) => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }
  const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
  consulta.addEventListener('change', alCambiar);
  return () => consulta.removeEventListener('change', alCambiar);
};

const leerMovimientoReducido = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Caja interactiva de la simulación «P»: permite pausar, avanzar paso a paso, cambiar de versión
 * (P0–P10) y de escala (de 1 a 10.000 partículas) y seguir cualquier partícula hasta su celda, sus
 * carriles AVX-512 y sus 32 bits IEEE 754.
 */
export function CajaDeParticulas({
  version = 'P1',
  cuantas = 32,
  semilla = 2026,
  senalar = 'rejilla',
  escala = 'normal',
  seleccionada: seleccionadaInicial = 0,
  titulo = 'Caja de partículas «P»',
}: PropsCajaDeParticulas) {
  const idBase = useId();
  const [sesion, setSesion] = useState<SesionCaja>(() => crearSesionCaja(cuantas, semilla, version));
  const [enMarcha, setEnMarcha] = useState(false);
  const hidratada = useSyncExternalStore(
    suscribirVacio,
    () => true,
    () => false,
  );
  const movimientoReducido = useSyncExternalStore(
    suscribirMovimientoReducido,
    leerMovimientoReducido,
    () => false,
  );
  const reproduciendo = enMarcha && !movimientoReducido;
  const [seleccionada, setSeleccionada] = useState<number | null>(() =>
    seleccionadaInicial !== null && seleccionadaInicial >= 0 && seleccionadaInicial < cuantas
      ? seleccionadaInicial
      : 0,
  );
  const [mostrarRejilla, setMostrarRejilla] = useState(
    senalar === 'rejilla' || senalar === 'vecinas' || senalar === 'simd',
  );
  const [mostrarVecinas, setMostrarVecinas] = useState(senalar === 'vecinas' || senalar === 'simd');
  const [mostrarSimd, setMostrarSimd] = useState(senalar === 'simd');
  const [mostrarBytes, setMostrarBytes] = useState(true);

  const lienzoRef = useRef<HTMLCanvasElement | null>(null);
  const raizRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!reproduciendo) return;
    let marco = 0;
    const latir = () => {
      setSesion((previa) => avanzarSesion(previa));
      marco = window.requestAnimationFrame(latir);
    };
    marco = window.requestAnimationFrame(latir);
    return () => window.cancelAnimationFrame(marco);
  }, [reproduciendo]);

  useEffect(() => {
    const lienzo = lienzoRef.current;
    const raiz = raizRef.current;
    if (lienzo === null || raiz === null) return;
    const dibujar = () => {
      pintarLienzo(lienzo, sesion, leerPaleta(raiz), mostrarRejilla, mostrarVecinas, seleccionada);
    };
    dibujar();

    const observadorTamano = typeof ResizeObserver === 'function' ? new ResizeObserver(dibujar) : null;
    observadorTamano?.observe(lienzo);

    const observadorTema = typeof MutationObserver === 'function' ? new MutationObserver(dibujar) : null;
    observadorTema?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-tema'],
    });

    return () => {
      observadorTamano?.disconnect();
      observadorTema?.disconnect();
    };
  }, [sesion, mostrarRejilla, mostrarVecinas, seleccionada]);

  const infoVersion = useMemo(
    () => VERSIONES_P.find((v) => v.id === sesion.version) ?? VERSIONES_P[1],
    [sesion.version],
  );
  const inspeccion = useMemo(
    () => (seleccionada === null ? null : inspeccionarParticula(sesion, seleccionada)),
    [sesion, seleccionada],
  );
  const puntosSvg = useMemo(() => muestrasParaSvg(sesion, 200), [sesion]);

  const reiniciarCon = (nuevaCantidad: number, nuevaVersion: IdVersionP) => {
    setEnMarcha(false);
    setSesion(crearSesionCaja(nuevaCantidad, semilla, nuevaVersion));
    setSeleccionada((actual) => (actual !== null && actual < nuevaCantidad ? actual : 0));
  };

  const cambiarVersion = (nuevaVersion: IdVersionP) => {
    setSesion((previa) => ({ ...previa, version: nuevaVersion }));
  };

  const moverSeleccion = (delta: number) => {
    setSeleccionada((actual) => {
      const base = actual ?? 0;
      return (base + delta + sesion.cuantas) % sesion.cuantas;
    });
  };

  const alPulsarLienzo = (evento: React.MouseEvent<HTMLCanvasElement>) => {
    const lienzo = lienzoRef.current;
    if (lienzo === null) return;
    const rect = lienzo.getBoundingClientRect();
    const margen = 14;
    const interior = Math.max(1, rect.width - margen * 2);
    const x = ((evento.clientX - rect.left - margen) / interior) * sesion.lado;
    const y = ((rect.height - margen - (evento.clientY - rect.top)) / interior) * sesion.lado;
    const radioBusqueda = Math.max(0.25, sesion.lado * 0.08);
    const elegida = buscarParticulaMasCercana(sesion, x, y, radioBusqueda);
    if (elegida !== null) {
      setSeleccionada(elegida);
      canal.enviar({ tipo: 'senalar', elemento: null });
    }
  };

  const alPulsarTecla = (evento: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      moverSeleccion(1);
    } else if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      moverSeleccion(-1);
    } else if (evento.key === ' ') {
      evento.preventDefault();
      if (!movimientoReducido) setEnMarcha((v) => !v);
    } else if (evento.key === 'Enter' || evento.key === '.') {
      evento.preventDefault();
      setEnMarcha(false);
      setSesion((previa) => avanzarSesion(previa));
    }
  };

  const primerBloqueSimd = inspeccion?.bloquesSimd[0] ?? null;

  return (
    <section
      ref={raizRef}
      className="caja-particulas"
      data-escala={escala}
      data-pieza="caja"
      data-hidratada={hidratada ? 'si' : 'no'}
      aria-labelledby={`${idBase}-titulo`}
    >
      <header className="caja-particulas__cabecera">
        <h3 id={`${idBase}-titulo`} className="caja-particulas__titulo">
          {titulo}
        </h3>
        <p className="caja-particulas__resumen">
          <span>Paso {sesion.paso}</span>
          <span>
            {sesion.cuantas.toLocaleString('es-ES')} {sesion.cuantas === 1 ? 'partícula' : 'partículas'}
          </span>
          <span>L = {sesion.lado.toFixed(2)}</span>
          <span>
            Rejilla {sesion.celdasPorLado}×{sesion.celdasPorLado}
          </span>
        </p>
      </header>

      <div className="caja-particulas__huella" aria-live="polite">
        <span>SHA-256 canónico ({sesion.version}):</span>
        <code className="caja-particulas__huella-codigo">{sesion.huella}</code>
      </div>

      <div className="caja-particulas__controles" role="toolbar" aria-label="Controles de la simulación">
        <div className="caja-particulas__grupo">
          <button
            type="button"
            className="caja-particulas__boton"
            aria-pressed={reproduciendo}
            disabled={movimientoReducido}
            onClick={() => setEnMarcha((v) => !v)}
          >
            {reproduciendo ? 'Pausar' : 'Reproducir'}
          </button>
          <button
            type="button"
            className="caja-particulas__boton"
            onClick={() => {
              setEnMarcha(false);
              setSesion((previa) => avanzarSesion(previa));
            }}
          >
            Un paso
          </button>
          <button
            type="button"
            className="caja-particulas__boton"
            onClick={() => reiniciarCon(sesion.cuantas, sesion.version)}
          >
            Reiniciar
          </button>
        </div>

        <label className="caja-particulas__campo" htmlFor={`${idBase}-version`}>
          <span>Versión</span>
          <select
            id={`${idBase}-version`}
            className="caja-particulas__selector"
            value={sesion.version}
            onChange={(e) => cambiarVersion(elegirVersion(e.currentTarget.value))}
          >
            {VERSIONES_P.map((v) => (
              <option key={v.id} value={v.id}>
                {v.id} · {v.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="caja-particulas__campo" htmlFor={`${idBase}-cuantas`}>
          <span>Partículas</span>
          <select
            id={`${idBase}-cuantas`}
            className="caja-particulas__selector"
            value={String(sesion.cuantas)}
            onChange={(e) => reiniciarCon(elegirCantidad(e.currentTarget.value), sesion.version)}
          >
            {CANTIDADES.map((n) => (
              <option key={n} value={String(n)}>
                {n.toLocaleString('es-ES')}
              </option>
            ))}
          </select>
        </label>

        <div className="caja-particulas__grupo">
          <button
            type="button"
            className="caja-particulas__boton"
            aria-pressed={mostrarRejilla}
            onClick={() => setMostrarRejilla((v) => !v)}
          >
            Rejilla
          </button>
          <button
            type="button"
            className="caja-particulas__boton"
            aria-pressed={mostrarVecinas}
            onClick={() => setMostrarVecinas((v) => !v)}
          >
            Vecinas 3×3
          </button>
          <button
            type="button"
            className="caja-particulas__boton"
            aria-pressed={mostrarSimd}
            onClick={() => setMostrarSimd((v) => !v)}
          >
            Carriles SIMD
          </button>
          <button
            type="button"
            className="caja-particulas__boton"
            aria-pressed={mostrarBytes}
            onClick={() => setMostrarBytes((v) => !v)}
          >
            Bytes IEEE 754
          </button>
        </div>
      </div>

      {infoVersion !== undefined && (
        <p className="caja-particulas__nota-version">
          <strong>{infoVersion.id}:</strong> {infoVersion.queCambia}.
        </p>
      )}

      {movimientoReducido && (
        <p className="caja-particulas__aviso-movimiento">
          Movimiento reducido activo: la reproducción continua está detenida; avanza paso a paso con el botón
          «Un paso».
        </p>
      )}

      <div className="caja-particulas__cuerpo">
        <div className="caja-particulas__escena">
          <div className="caja-particulas__marco">
            <canvas
              ref={lienzoRef}
              className="caja-particulas__lienzo"
              tabIndex={0}
              role="application"
              aria-label={`Lienzo interactivo con ${sesion.cuantas} partículas en el paso ${sesion.paso}. Pulsa una partícula o usa las flechas izquierda y derecha para seguir otra; Enter avanza un paso.`}
              onClick={alPulsarLienzo}
              onKeyDown={alPulsarTecla}
            />
            <svg
              className="caja-particulas__svg-estatico"
              viewBox="0 0 300 300"
              role="img"
              aria-label={`Fotograma de ${sesion.cuantas} partículas en el paso ${sesion.paso}`}
            >
              <rect
                x="14"
                y="14"
                width="272"
                height="272"
                fill="var(--papel)"
                stroke="var(--linea-firme)"
                strokeWidth="1.5"
              />
              {mostrarRejilla &&
                sesion.celdasPorLado <= 32 &&
                Array.from({ length: sesion.celdasPorLado - 1 }, (_, k) => {
                  const pos = 14 + ((k + 1) / sesion.lado) * 272;
                  const posY = 286 - ((k + 1) / sesion.lado) * 272;
                  return (
                    <g key={k} stroke="var(--linea)" strokeWidth="0.75">
                      <line x1={pos} y1="14" x2={pos} y2="286" />
                      <line x1="14" y1={posY} x2="286" y2={posY} />
                    </g>
                  );
                })}
              {puntosSvg.map((p) => {
                const cx = 14 + (p.x / sesion.lado) * 272;
                const cy = 286 - (p.y / sesion.lado) * 272;
                const elegida = p.id === seleccionada;
                return (
                  <circle
                    key={p.id}
                    cx={cx}
                    cy={cy}
                    r={elegida ? 5.5 : sesion.cuantas === 1 ? 8 : 2.6}
                    fill={elegida ? 'var(--acento)' : 'var(--tinta)'}
                  />
                );
              })}
            </svg>
          </div>
          <p className="caja-particulas__ayuda-teclado">
            Pulsa una partícula o usa ← / → con el foco en la caja; Enter avanza un paso.
          </p>
        </div>

        {inspeccion !== null && (mostrarBytes || mostrarSimd) && (
          <aside className="caja-particulas__panel" aria-label="Inspección de la partícula seleccionada">
            <div className="caja-particulas__panel-cabecera">
              <h4 className="caja-particulas__subtitulo">
                Partícula {inspeccion.id} · celda ({inspeccion.cx}, {inspeccion.cy})
              </h4>
              <div className="caja-particulas__grupo">
                <button
                  type="button"
                  className="caja-particulas__boton"
                  aria-label="Partícula anterior"
                  onClick={() => moverSeleccion(-1)}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  className="caja-particulas__boton"
                  aria-label="Partícula siguiente"
                  onClick={() => moverSeleccion(1)}
                >
                  Siguiente
                </button>
              </div>
            </div>

            {mostrarBytes && (
              <>
                <ul className="caja-particulas__bytes">
                  {[
                    { nombre: 'x', valor: inspeccion.valorX, bits: inspeccion.x },
                    { nombre: 'y', valor: inspeccion.valorY, bits: inspeccion.y },
                    { nombre: 'vx', valor: inspeccion.valorVx, bits: inspeccion.vx },
                    { nombre: 'vy', valor: inspeccion.valorVy, bits: inspeccion.vy },
                  ].map(({ nombre, valor, bits }) => (
                    <li key={nombre} className="caja-particulas__campo-byte">
                      <span className="caja-particulas__campo-nombre">{nombre} (float · 4 B)</span>
                      <span className="caja-particulas__campo-valor">
                        {valor.toFixed(6)} · 0x{bits.hex}
                      </span>
                      <span className="caja-particulas__campo-desglose">
                        s={bits.signo} exp={bits.exponente} mant=0x
                        {bits.mantisa.toString(16).padStart(6, '0')}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="caja-particulas__linea-canonica">
                  <span>Fila {inspeccion.id} del volcado canónico:</span>
                  <code className="caja-particulas__huella-codigo">{inspeccion.lineaCanonica}</code>
                </div>
              </>
            )}

            {mostrarSimd && (
              <div className="caja-particulas__carriles">
                <h4 className="caja-particulas__subtitulo">Bloque AVX-512 de su celda (16 carriles)</h4>
                {primerBloqueSimd === null ? (
                  <p className="caja-particulas__nota-version">
                    {sesion.cuantas > 512
                      ? 'Con más de 512 partículas se omite el detalle de carriles para mantener fluido el paso.'
                      : 'Avanza al menos un paso para ordenar las partículas por celda y ver los 16 carriles.'}
                  </p>
                ) : (
                  <>
                    <p className="caja-particulas__nota-version">
                      {primerBloqueSimd.carrilesValidos} de 16 carriles activos; los carriles rayados quedan
                      apagados por la máscara de cola.
                    </p>
                    <ol className="caja-particulas__tira-simd">
                      {primerBloqueSimd.idsCarril.map((idCarril, indice) => {
                        const estado =
                          idCarril === null ? 'cola' : idCarril === inspeccion.id ? 'elegido' : 'activo';
                        return (
                          <li
                            key={indice}
                            className="caja-particulas__carril"
                            data-estado={estado}
                            title={
                              idCarril === null
                                ? `Carril ${indice}: apagado (cola)`
                                : `Carril ${indice}: partícula ${idCarril}`
                            }
                          >
                            {idCarril === null ? '·' : `#${idCarril}`}
                          </li>
                        );
                      })}
                    </ol>
                  </>
                )}
              </div>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
