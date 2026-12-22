/**
 * `<Bytes>` en marcha. Lo trae `cliente/bytes.ts` cuando alguien se acerca a la tira.
 * Señalar un bit, un término o un byte ilumina todo lo que sale de los mismos bits. Con
 * `editable`, los bits se cambian pulsándolos o arrastrando por encima, y el valor, escribiéndolo.
 *
 * El HTML lo dibujan las mismas funciones que al construir. Las casillas no se vuelven a escribir: cambian sus
 * atributos, y el movimiento lo pone la hoja de estilos, que lo puede interrumpir en cualquier momento.
 */
import { esTexto, esTipoDeBytes, TIPOS_DE_BYTES } from '#dominio/explicaciones/bytes/formatos.ts';
import type { TipoDeBytes } from '#dominio/explicaciones/bytes/formatos.ts';
import {
  alLado,
  explicarBit,
  leerPatron,
  mitadDe,
  mitadDeAbajo,
  patronDe,
  nombreDeBit,
} from '#dominio/explicaciones/bytes/valores.ts';
import type { Lectura, Patron } from '#dominio/explicaciones/bytes/valores.ts';
import {
  bitDe,
  campoDe,
  conExponentes,
  cuenta,
  direccion,
  hexadecimalDe,
  lenguetas,
  pie,
  tira,
  titulo,
  valorEditable,
  valorGrande,
  valorVisible,
  vecinos,
  nota,
} from './dibujo.ts';
import type { Estado } from './dibujo.ts';

/** Milisegundos entre que el lápiz pasa por una casilla y por la siguiente cuando cambian muchas a la vez. */
const OLA = 12;

const entero = (texto: string | undefined) =>
  BigInt(`0x${texto === undefined || texto === '' ? '0' : texto}`);

function estadoDe(figura: HTMLElement): Estado | null {
  const { tipo = '', orden, bits, anchura: medida, escrito = null, editable } = figura.dataset;
  const anchura = Number(medida);
  if (!esTipoDeBytes(tipo) || !(anchura > 0)) return null;
  return {
    tipo,
    patron: { bits: entero(bits), anchura },
    orden: orden === 'big' ? 'big' : 'little',
    escrito,
    editable: editable !== undefined,
    doblada: false,
  };
}

/** El tipo que, doblado, se queda en este. */
const dobleDe = (tipo: TipoDeBytes): TipoDeBytes | null =>
  TIPOS_DE_BYTES.filter(esTipoDeBytes).find((otro) => mitadDe(otro) === tipo) ?? null;

export function montar(figura: HTMLElement): void {
  const inicial = estadoDe(figura);
  if (inicial === null) return;
  let estado: Estado = inicial;
  let lectura: Lectura = leerPatron(estado.tipo, estado.patron);
  /** El bit cuya explicación se lee debajo de la tira, o `null` si se lee lo que mide y cómo se guarda. */
  let elegido: number | null = null;

  const hueco = (nombre: string) => figura.querySelector<HTMLElement>(`[data-${nombre}]`);
  /** Las casillas que están a la vista: dobladas, las de arriba no cuentan. */
  const botones = () =>
    [...figura.querySelectorAll<HTMLButtonElement>('[data-bit]')].filter(
      (boton) => Number(boton.dataset['bit']) < estado.patron.anchura,
    );
  const casilla = figura.querySelector<HTMLInputElement>('input[data-valor]');

  const activar = () => {
    for (const control of figura.querySelectorAll<HTMLButtonElement | HTMLInputElement>(':disabled'))
      control.disabled = false;
  };

  /** Cambia el HTML de un hueco sin que el foco se pierda si estaba dentro. */
  const escribir = (nombre: string, html: string) => {
    const donde = hueco(nombre);
    if (donde === null) return;
    const foco = document.activeElement;
    const clave =
      foco instanceof HTMLElement && donde.contains(foco)
        ? ['ir', 'leer', 'orden', 'doblar'].find((nombreDe) => foco.dataset[nombreDe] !== undefined)
        : undefined;
    const valor = clave === undefined ? '' : foco instanceof HTMLElement ? foco.dataset[clave] : '';
    donde.innerHTML = html;
    activar();
    if (clave === undefined) return;
    // Lo que se acaba de tocar puede haber cambiado de valor («little-endian» pasa a «big-endian»).
    const mismo = donde.querySelector<HTMLElement>(`[data-${clave}="${valor ?? ''}"]`);
    (mismo ?? donde.querySelector<HTMLElement>(`[data-${clave}]`))?.focus();
  };

  const iluminar = (mascara: bigint) => {
    const toca = (otra: bigint) => (mascara & otra) !== 0n;
    for (const boton of botones())
      boton.toggleAttribute('data-luz', toca(1n << BigInt(Number(boton.dataset['bit']))));
    for (const termino of figura.querySelectorAll<HTMLElement>('[data-mascara]'))
      termino.toggleAttribute('data-luz', toca(entero(termino.dataset['mascara'])));
  };

  const contar = () => {
    const donde = hueco('nota');
    if (donde !== null) donde.innerHTML = conExponentes(nota(estado, lectura));
    const delBit = hueco('del-bit');
    if (delBit !== null)
      delBit.innerHTML =
        elegido === null ? '' : conExponentes(explicarBit(estado.tipo, estado.patron, elegido));
    iluminar(elegido === null ? 0n : 1n << BigInt(elegido));
  };

  const pintarBits = () => {
    let vueltos = 0;
    for (const boton of botones()) {
      const bit = Number(boton.dataset['bit']);
      const valor = String(bitDe(estado.patron, bit));
      const { clase, sobra } = campoDe(lectura, bit);
      boton.style.setProperty(
        '--espera',
        boton.dataset['v'] === valor ? '0ms' : `${(vueltos += 1) * OLA - OLA}ms`,
      );
      boton.dataset['v'] = valor;
      boton.dataset['campo'] = clase;
      boton.toggleAttribute('data-sobra', sobra);
      boton.setAttribute('aria-label', `${nombreDeBit(estado.tipo, estado.patron, bit)}: ${valor}`);
    }
    const cifras = hexadecimalDe(estado.patron);
    for (const byte of figura.querySelectorAll<HTMLElement>('[data-bajo]')) {
      const bajo = Number(byte.dataset['bajo']);
      if (bajo >= estado.patron.anchura) continue;
      const lugar = cifras.length - 2 - bajo / 4;
      byte.querySelectorAll('.by-hex').forEach((hex, uno) => {
        hex.textContent = cifras.charAt(lugar + uno);
      });
      const donde = byte.querySelector('.by-direccion');
      if (donde !== null) donde.textContent = direccion(estado, bajo);
    }
  };

  /** Vuelve a dibujar los bits de un texto y deja que el lápiz pase por los que han cambiado. */
  const repartir = (antes: Patron) => {
    const foco = bitEn(document.activeElement);
    escribir('tira', tira(estado, lectura));
    if (antes.anchura === estado.patron.anchura) {
      for (const boton of botones()) boton.dataset['v'] = String(bitDe(antes, Number(boton.dataset['bit'])));
      // Al medir, el navegador da por buenas las casillas como estaban, y desde ahí las cambia.
      figura.getBoundingClientRect();
    }
    pintarBits();
    if (foco !== null) enfocar(Math.min(foco, estado.patron.anchura - 1));
  };

  const cambiar = (nuevo: Partial<Estado>) => {
    const antes = estado;
    estado = { ...estado, ...nuevo };
    lectura = leerPatron(estado.tipo, estado.patron);
    // En un texto, cambiar un bit puede partir un carácter en dos: los bytes se vuelven a repartir.
    if (esTexto(estado.tipo) && estado.patron !== antes.patron) repartir(antes.patron);
    else pintarBits();
    if (elegido !== null && elegido >= estado.patron.anchura) elegido = null;
    if (estado.patron !== antes.patron || estado.tipo !== antes.tipo) {
      escribir('cuenta', cuenta(estado, lectura));
      escribir('vecinos', vecinos(estado));
      escribir('lenguetas', lenguetas(estado));
    }
    escribir('pie', pie(estado));
    figura.toggleAttribute('data-doblada', estado.doblada);
    figura.setAttribute('aria-label', titulo(estado, lectura));
    contar();
  };

  const avisar = (error: string) => {
    const aviso = hueco('error');
    if (aviso !== null) aviso.textContent = error;
    casilla?.setAttribute('aria-invalid', String(error !== ''));
  };

  /** Cambia los bits o el tipo sin pasar por la casilla, que se pone al día. */
  const ir = (nuevo: Partial<Estado>) => {
    cambiar({ ...nuevo, escrito: null });
    avisar('');
    if (casilla !== null) casilla.value = valorEditable(estado.tipo, lectura);
    else {
      const valor = hueco('valor');
      if (valor !== null) valor.innerHTML = valorGrande(valorVisible(estado.tipo, lectura));
    }
  };

  /** Lo que queda por detrás al doblar la tira, para que vuelva tal como estaba. */
  let detras: { bits: bigint; tipo: TipoDeBytes } | null = null;
  const doblar = () => {
    const { tipo, patron } = estado;
    const mitad = mitadDe(tipo);
    if (mitad === null) return;
    detras = { bits: patron.bits >> BigInt(patron.anchura / 2), tipo };
    for (const casilla of figura.querySelectorAll<HTMLElement>('[data-mitad="arriba"]')) casilla.inert = true;
    ir({ tipo: mitad, patron: mitadDeAbajo(patron), doblada: true });
    enfocable(estado.patron.anchura - 1);
  };
  const desdoblar = () => {
    if (detras === null) return;
    const { bits, anchura } = estado.patron;
    for (const casilla of figura.querySelectorAll<HTMLElement>('[data-mitad="arriba"]'))
      casilla.inert = false;
    ir({
      tipo: dobleDe(estado.tipo) ?? detras.tipo,
      patron: { bits: (detras.bits << BigInt(anchura)) | bits, anchura: 2 * anchura },
      doblada: false,
    });
    detras = null;
    enfocable(estado.patron.anchura - 1);
  };

  const poner = (bit: number, valor: 0 | 1) => {
    const { bits, anchura } = estado.patron;
    if (bitDe(estado.patron, bit) !== valor) ir({ patron: { bits: bits ^ (1n << BigInt(bit)), anchura } });
  };

  const bitEn = (objetivo: EventTarget | null): number | null => {
    const boton = objetivo instanceof Element ? objetivo.closest<HTMLElement>('[data-bit]') : null;
    return boton === null ? null : Number(boton.dataset['bit']);
  };

  // — Señalar ————————————————————————————————————————————————————————————————
  const elegir = (bit: number | null) => {
    if (bit === elegido) return;
    elegido = bit;
    contar();
  };
  /** Dónde se tocó por última vez. Si al tocar se mueven los bytes, lo que quede debajo no se ha señalado. */
  let tocado: { readonly x: number; readonly y: number } | null = null;
  const senalar = (evento: PointerEvent) => {
    if (tocado?.x === evento.clientX && tocado.y === evento.clientY) return;
    tocado = null;
    const objetivo = evento.target instanceof Element ? evento.target : null;
    // Fuera de las casillas se sigue leyendo la última que se tocó, menos encima de las palabras que tapa.
    const enElRenglon = objetivo?.closest('.by-renglon') !== null;
    const bit = bitEn(objetivo) ?? (enElRenglon ? null : bitEn(document.activeElement));
    elegido = bit;
    contar();
    if (bitEn(objetivo) !== null) return;
    const termino = objetivo?.closest<HTMLElement>('[data-mascara]') ?? null;
    const byte = objetivo?.closest<HTMLElement>('[data-bajo]') ?? null;
    if (termino !== null) iluminar(entero(termino.dataset['mascara']));
    else if (byte !== null) iluminar(0xffn << BigInt(Number(byte.dataset['bajo'])));
  };
  figura.addEventListener('pointerover', senalar);
  figura.addEventListener('pointermove', (evento) => {
    if (tocado !== null) senalar(evento);
  });
  figura.addEventListener('pointerleave', () => {
    // También apaga lo que hubiera encendido un término o un byte entero.
    elegido = bitEn(document.activeElement);
    contar();
  });
  figura.addEventListener('focusin', (evento) => elegir(bitEn(evento.target)));
  figura.addEventListener('focusout', (evento) => elegir(bitEn(evento.relatedTarget)));

  // — Cambiar ————————————————————————————————————————————————————————————————
  /** Lo que se va pintando al arrastrar por encima de los bits. */
  let trazo: { desde: number; valor: 0 | 1; movido: boolean } | null = null;
  const tablero = hueco('tira');
  tablero?.addEventListener('pointerdown', (evento) => {
    const bit = bitEn(evento.target);
    if (bit === null || evento.button !== 0 || !estado.editable) return;
    trazo = { desde: bit, valor: bitDe(estado.patron, bit) === 1 ? 0 : 1, movido: false };
  });
  tablero?.addEventListener('pointermove', (evento) => {
    // Si el botón se soltó fuera, aquí se nota al volver.
    if (evento.buttons === 0) trazo = null;
    if (trazo === null) return;
    const bit = bitEn(document.elementFromPoint(evento.clientX, evento.clientY));
    if (bit === null || (bit === trazo.desde && !trazo.movido)) return;
    trazo.movido = true;
    poner(trazo.desde, trazo.valor);
    poner(bit, trazo.valor);
    elegir(bit);
  });

  figura.addEventListener('click', (evento) => {
    const objetivo = evento.target instanceof Element ? evento.target.closest<HTMLElement>('button') : null;
    if (objetivo === null) return;
    const bit = bitEn(objetivo);
    const { orden, leer, doblar: dobla, ir: hacia } = objetivo.dataset;
    if (bit !== null) {
      // Al terminar de arrastrar también llega un `click`. El del teclado no trae ningún arrastre detrás.
      const arrastrado = evento.detail > 0 && trazo?.movido === true;
      tocado = evento.detail > 0 ? { x: evento.clientX, y: evento.clientY } : null;
      if (estado.editable && !arrastrado) poner(bit, bitDe(estado.patron, bit) === 1 ? 0 : 1);
      trazo = null;
      enfocar(bit);
      elegir(bit);
    } else if (orden === 'little' || orden === 'big') cambiar({ orden });
    else if (dobla === 'si') doblar();
    else if (dobla === 'no') desdoblar();
    else if (leer !== undefined && esTipoDeBytes(leer)) ir({ tipo: leer });
    else if (hacia !== undefined) {
      const patron = alLado(estado.tipo, estado.patron, hacia === 'siguiente' ? 1 : -1);
      if (patron !== null) ir({ patron });
    }
  });
  const escribirValor = (escrito: string) => {
    const patron = patronDe(estado.tipo, escrito);
    if ('error' in patron) avisar(patron.error);
    else {
      avisar('');
      cambiar({ patron, escrito });
    }
  };
  casilla?.addEventListener('input', () => escribirValor(casilla.value));

  // — Teclado ————————————————————————————————————————————————————————————————
  /** Los bits son una sola parada del tabulador, y dentro se anda con las flechas. */
  const enfocable = (bit: number): HTMLButtonElement | undefined => {
    let suyo: HTMLButtonElement | undefined;
    for (const boton of botones()) {
      const esEste = Number(boton.dataset['bit']) === bit;
      boton.tabIndex = esEste ? 0 : -1;
      if (esEste) suyo = boton;
    }
    return suyo;
  };
  const enfocar = (bit: number) => enfocable(bit)?.focus();
  /** La casilla que queda justo encima (−1) o debajo (1). En un texto no todas las filas miden lo mismo. */
  const enVertical = (bit: number, sentido: 1 | -1): number => {
    const sitios = botones().map((boton) => ({
      bit: Number(boton.dataset['bit']),
      caja: boton.getBoundingClientRect(),
    }));
    const aqui = sitios.find((uno) => uno.bit === bit)?.caja;
    if (aqui === undefined) return bit;
    const lejos = ({ caja }: (typeof sitios)[number]) => ({
      y: sentido * (caja.top - aqui.top),
      x: Math.abs(caja.left - aqui.left),
    });
    const [cercana] = sitios
      .filter((uno) => lejos(uno).y > 1)
      .sort((uno, otro) => {
        const y = lejos(uno).y - lejos(otro).y;
        return Math.abs(y) > 1 ? y : lejos(uno).x - lejos(otro).x;
      });
    return cercana?.bit ?? bit;
  };
  const DESTINOS: Readonly<Record<string, (bit: number) => number>> = {
    ArrowLeft: (bit) => bit + 1,
    ArrowRight: (bit) => bit - 1,
    ArrowUp: (bit) => enVertical(bit, -1),
    ArrowDown: (bit) => enVertical(bit, 1),
    Home: () => estado.patron.anchura - 1,
    End: () => 0,
  };
  tablero?.addEventListener('keydown', (evento) => {
    const bit = bitEn(evento.target);
    if (bit === null || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const destino = DESTINOS[evento.key]?.(bit);
    if (destino === undefined) return;
    evento.preventDefault();
    if (destino >= 0 && destino < estado.patron.anchura) enfocar(destino);
  });

  activar();
  // Lo que ya estaba en marcha cuando ha llegado este módulo: lo escrito, y el bit que se señala o tiene el foco.
  if (casilla !== null && casilla.value !== casilla.defaultValue) escribirValor(casilla.value);
  elegir(bitEn(figura.querySelector('[data-bit]:hover') ?? document.activeElement));
}
