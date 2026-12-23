import { describe, expect, it } from 'vitest';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from '../../contenido/laminas/lam-viaje-de-un-fallo-de-pagina/lamina.ts';
import {
  REPOSO,
  estadoDelPaso,
  montaje,
  poseEstrecha,
} from '../../contenido/laminas/lam-viaje-de-un-fallo-de-pagina/montaje.ts';
import type { Estado, Recorrido } from '../../contenido/laminas/lam-viaje-de-un-fallo-de-pagina/montaje.ts';

const RECORRIDOS: readonly Recorrido[] = [
  'primera-escritura',
  'despues-de-fork',
  'desde-el-disco',
  'nadie-responde',
];
const pasosDe = (recorrido: Recorrido) => lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
const PASOS = RECORRIDOS.flatMap((recorrido) =>
  pasosDe(recorrido).map((_, paso): Estado => ({ recorrido, paso })),
);
const solido = (estado: Estado, buscado: string) => montaje(estado).solidos.find(({ id }) => id === buscado);
const escrito = (estado: Estado, campo: string) =>
  solido(estado, `campo-${campo}`)?.impresos?.map(({ texto }) => texto) ?? [];
/** El primer paso de un recorrido que habla de una pieza. */
const cuando = (recorrido: Recorrido, pieza: string): number =>
  pasosDe(recorrido).findIndex((paso) => paso.pieza === pieza);

/** Las esquinas de una caja, contando sus copias, o los dos cabos de un hilo. */
function esquinas(cuerpo: Solido): readonly V3[] {
  const [x, y, z] = cuerpo.en;
  if (cuerpo.forma === 'hilo') return [cuerpo.en, cuerpo.hasta];
  if (cuerpo.forma !== 'caja') return [cuerpo.en];
  const [ancho, alto, fondo] = cuerpo.mide;
  const [columnas, , filas] = cuerpo.copias?.cuantas ?? [1, 1, 1];
  const [alLado, , detras] = cuerpo.copias?.paso ?? [0, 0, 0];
  const lados = [x - ancho / 2, x + ancho / 2 + (columnas - 1) * alLado];
  const cantos = [z - fondo / 2, z + fondo / 2 + (filas - 1) * detras];
  return lados.flatMap((a) => [y, y + alto].flatMap((b) => cantos.map((c): V3 => [a, b, c])));
}
/** Los sólidos que se salen del marco con esta pose. */
function sinSitio(pose: Pose, marco: { ancho: number; alto: number }, solidos: readonly Solido[]) {
  const camara = camaraDe(pose, marco);
  return solidos
    .filter((cuerpo) =>
      esquinas(cuerpo).some((esquina) => {
        const { x, y } = proyectar(camara, esquina);
        return x < 0 || x > 1 || y < 0 || y > 1;
      }),
    )
    .map(({ id }) => id);
}

describe('la lámina del viaje de un fallo', () => {
  it('no tiene defectos de anatomía', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
    expect(defectosDeLaminas([lamina])).toEqual([]);
  });

  it('tiene los mismos recorridos que el montaje', () => {
    expect(lamina.recorridos.map(({ id }) => id)).toEqual(RECORRIDOS);
  });
});

describe('su montaje', () => {
  it('dibuja todas las piezas de la lámina y ninguna que no exista', () => {
    const dibujadas = new Set(montaje(REPOSO).solidos.map(({ pieza }) => pieza));
    expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('da el estado de cada paso, y no se inventa el de un recorrido que no conoce', () => {
    for (const { recorrido, paso } of PASOS)
      expect(estadoDelPaso(recorrido, paso ?? 0)).toEqual({ recorrido, paso });
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
  });

  it.each(RECORRIDOS)('en «%s» el dibujo cambia de un paso a otro', (recorrido) => {
    const dibujos = pasosDe(recorrido).map((_, paso) =>
      JSON.stringify(montaje(estadoDelPaso(recorrido, paso))),
    );
    expect(new Set(dibujos).size).toBe(dibujos.length);
  });

  it('da a cada sólido un identificador distinto, el mismo en todos los pasos', () => {
    const ids = (estado: Estado) => montaje(estado).solidos.map(({ id }) => id);
    expect(new Set(ids(REPOSO)).size).toBe(ids(REPOSO).length);
    for (const estado of PASOS) expect(ids(estado)).toEqual(ids(REPOSO));
  });

  it('cabe entero en la página, del disco al núcleo del sistema operativo', () => {
    for (const estado of [REPOSO, ...PASOS]) {
      const { pose, solidos } = montaje(estado);
      expect(sinSitio(pose, { ancho: 3, alto: 2 }, solidos)).toEqual([]);
    }
  });

  it.each(PASOS)('en un teléfono se ve entera la pieza del paso $paso de «$recorrido»', (estado) => {
    const pieza = pasosDe(estado.recorrido)[estado.paso ?? 0]?.pieza;
    const suyos = montaje(estado).solidos.filter(
      (cuerpo) => cuerpo.pieza === pieza && cuerpo.forma === 'caja',
    );
    expect(suyos.length).toBeGreaterThan(0);
    expect(sinSitio(poseEstrecha(estado), { ancho: 390, alto: 520 }, suyos)).toEqual([]);
  });

  it('en un teléfono, en reposo se ven el programa y la tabla', () => {
    const suyos = montaje(REPOSO).solidos.filter(({ pieza = '' }) =>
      /^(?:programa|tabla)(?:\/|$)/u.test(pieza),
    );
    expect(sinSitio(poseEstrecha(REPOSO), { ancho: 390, alto: 520 }, suyos)).toEqual([]);
  });

  it('la cuenta del marco compartido baja a uno cuando el hijo se lleva la copia', () => {
    const cuenta = (recorrido: Recorrido, paso: number) =>
      solido({ recorrido, paso }, 'cuenta-de-usos')?.impresos?.map(({ texto }) => texto);
    const apunta = cuando('despues-de-fork', 'tabla/entrada/marco');
    expect(cuenta('despues-de-fork', apunta - 1)).toEqual(['lo usan 2']);
    expect(cuenta('despues-de-fork', apunta)).toEqual(['lo usa 1']);
    expect(cuenta('primera-escritura', 10)).toEqual(['lo usan 2']);
  });

  it('el marco compartido lleva el mismo número que la entrada que lleva a él', () => {
    const numero = solido({ recorrido: 'despues-de-fork', paso: 0 }, 'con-dos-duenos')?.impresos?.[0]?.texto;
    expect(escrito({ recorrido: 'despues-de-fork', paso: 0 }, 'marco')).toEqual([numero]);
  });

  it('en reposo no hay ninguna luz', () => {
    expect(montaje(REPOSO).solidos.filter(({ luz = 0 }) => luz > 0)).toEqual([]);
  });

  it.each(PASOS)('en el paso $paso de «$recorrido» se enciende la pieza de la que se habla', (estado) => {
    const encendidas = montaje(estado).solidos.filter(({ luz }) => luz === 1);
    expect(new Set(encendidas.map(({ pieza }) => pieza))).toEqual(
      new Set([pasosDe(estado.recorrido)[estado.paso ?? 0]?.pieza]),
    );
  });

  it.each(['primera-escritura', 'despues-de-fork', 'desde-el-disco'] as const)(
    'en «%s» el marco sale de la reserva cuando se entrega, y su número se escribe después',
    (recorrido) => {
      const entrega = cuando(recorrido, 'memoria/marco');
      const apunta = cuando(recorrido, 'tabla/entrada/marco');
      const sitio = (paso: number) => solido({ recorrido, paso }, 'el-que-se-entrega')?.en;
      expect(sitio(entrega - 1)).toEqual(sitio(0));
      expect(sitio(entrega)).not.toEqual(sitio(0));
      expect(escrito({ recorrido, paso: apunta - 1 }, 'marco')).not.toEqual(['9']);
      expect(escrito({ recorrido, paso: apunta }, 'marco')).toEqual(['9']);
      expect(escrito({ recorrido, paso: apunta }, 'presente')).toEqual(['1']);
    },
  );

  it('una página sin estrenar está ausente, y una compartida está y no deja escribir', () => {
    const antes = (recorrido: Recorrido, campo: string) => escrito({ recorrido, paso: 0 }, campo);
    expect(antes('primera-escritura', 'presente')).toEqual(['0']);
    expect(antes('primera-escritura', 'marco')).toEqual([]);
    expect(antes('despues-de-fork', 'presente')).toEqual(['1']);
    expect(antes('despues-de-fork', 'permiso')).toEqual(['r-']);
    expect(antes('despues-de-fork', 'marco')).toEqual(['5']);
  });

  it('una página de un archivo que solo se lee llega sin permiso de escribir', () => {
    expect(escrito({ recorrido: 'desde-el-disco', paso: 6 }, 'permiso')).toEqual(['r-']);
    expect(escrito({ recorrido: 'primera-escritura', paso: 10 }, 'permiso')).toEqual(['rw']);
  });

  it('si nadie responde, no se entrega ningún marco', () => {
    const final: Estado = { recorrido: 'nadie-responde', paso: 3 };
    expect(solido(final, 'el-que-se-entrega')?.en).toEqual(
      solido({ recorrido: 'primera-escritura', paso: 0 }, 'el-que-se-entrega')?.en,
    );
    expect(escrito(final, 'presente')).toEqual(['0']);
  });

  it('el procesador no apunta nada hasta que hay fallo, y entonces su código dice cuál es', () => {
    // Bit 0, la página estaba; bit 1, se quería escribir; bit 2, venía del programa.
    const codigo = (recorrido: Recorrido, paso: number | null) =>
      solido({ recorrido, paso }, 'apunte-codigo')?.impresos?.map(({ texto }) => Number(texto)) ?? [];
    expect(RECORRIDOS.map((recorrido) => codigo(recorrido, 0))).toEqual([[], [], [], []]);
    expect(RECORRIDOS.map((recorrido) => codigo(recorrido, null))).toEqual([
      [0b110],
      [0b111],
      [0b100],
      [0b110],
    ]);
  });

  it('solo el recorrido del archivo ejecuta una lectura', () => {
    const texto = (recorrido: Recorrido) =>
      solido({ recorrido, paso: 0 }, 'tira-de-la-instruccion')?.impresos?.map((impreso) => impreso.texto);
    expect(RECORRIDOS.filter((recorrido) => texto(recorrido)?.includes('movb $1, (%rdi)'))).toEqual([
      'primera-escritura',
      'despues-de-fork',
      'nadie-responde',
    ]);
  });

  it('el hueco de la reserva está donde espera el marco', () => {
    const reserva = solido(REPOSO, 'reserva');
    const [columna, , fila] = reserva?.copias?.menos ?? [-1, 0, -1];
    const [ancho, , fondo] = reserva?.copias?.paso ?? [0, 0, 0];
    const [x, y, z] = reserva?.en ?? [0, 0, 0];
    const espera = solido({ recorrido: 'primera-escritura', paso: 0 }, 'el-que-se-entrega')?.en ?? [];
    const hueco = [x + columna * ancho, y, z + fila * fondo];
    expect(espera).toHaveLength(hueco.length);
    for (const [eje, donde] of espera.entries()) expect(donde).toBeCloseTo(hueco[eje] ?? NaN);
  });

  it('se desmonta empezando por el programa y acabando por el disco', () => {
    const { solidos } = montaje(REPOSO);
    const turno = (buscada: string) =>
      Math.min(...solidos.flatMap(({ pieza, turno: suyo = 0 }) => (pieza === buscada ? [suyo] : [])));
    const orden = ['programa', 'procesador', 'nucleo', 'tabla', 'memoria', 'disco'].map(turno);
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
    for (const { turno: suyo = 0 } of solidos) {
      expect(suyo).toBeGreaterThanOrEqual(0);
      expect(suyo).toBeLessThanOrEqual(1);
    }
  });
});
