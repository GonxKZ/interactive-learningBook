/**
 * Lo que lleva escrito la pieza de la que se habla se lee, en cada paso de cada recorrido y a cada ancho, y nada de ello
 * queda fuera del marco. Se cuenta con la cámara de la página: no hace falta un navegador.
 */
import { expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import type { Tamano } from '#dominio/libro/estampas.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import {
  altoDeLetra,
  daLaCara,
  esquinasDelLetrero,
  LEGIBLE,
  letrerosDe,
  letrerosDePieza,
} from '#dominio/libro/legible.ts';
import type { Letrero } from '#dominio/libro/legible.ts';
import { esquinasDe, miradaDe } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { aSuTamano, vistaDe } from '#dominio/libro/recorrido.ts';
import type { Guion } from '#dominio/libro/recorrido.ts';
import { losQueSeBorran } from '#dominio/libro/seguir.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Pose, Solido } from '#dominio/montaje/montaje.ts';
import { ANCHOS } from './anchos.ts';

const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', {
  eager: true,
  import: 'default',
});
/** Las que llevan su guion escrito a mano ponen sus cámaras, y tienen que cumplir lo mismo. */
const guiones = import.meta.glob<Guion>('/contenido/laminas/*/guion.ts', { eager: true, import: 'guion' });

/**
 * Las que no pueden cumplirlo solo con el encuadre: la letra más pequeña no llega aunque lo que lleva escrito la pieza
 * ocupe todo el marco. Hay que agrandarla en su montaje. Cuando una cumple, se quita de aquí; mientras tanto, que cumpla
 * no es un fallo, porque el dibujo se arregla en otra rama.
 */
const PENDIENTES: Readonly<Record<string, readonly string[]>> = {
  'lam-anatomia-de-una-instruccion': ['320 cuanto-mide 2'],
  'lam-banderas-y-saltos': [
    '320 con-signo 1',
    '320 con-signo 3',
    '320 desborde 1',
    '320 sin-banderas 1',
    '320 sin-signo 1',
    '390 con-signo 3',
  ],
  'lam-isa-frente-a-microarquitectura': ['320 dos-ritmos 1', '320 dos-ritmos 2'],
  'lam-pila-en-una-llamada': ['320 desbordar 3'],
  'lam-suma-de-kahan': ['320 sin-libreta 4', '320 una-vuelta 4'],
  'lam-tres-puertas-al-nucleo': ['320 un-fallo-con-arreglo 6'],
  'lam-un-redondeo-o-dos': [
    ...['2', '3', '4', '7'].flatMap((paso) => [`320 con-y-sin-fma ${paso}`, `390 con-y-sin-fma ${paso}`]),
    ...['1', '2', '4'].flatMap((paso) => [
      `320 un-numero-menos-el-mismo ${paso}`,
      `390 un-numero-menos-el-mismo ${paso}`,
    ]),
    '768 con-y-sin-fma 2',
    '768 con-y-sin-fma 3',
    '768 un-numero-menos-el-mismo 1',
    '768 un-numero-menos-el-mismo 2',
  ],
  // Los ocho chips se levantan a la vez, y de cerca no se vería. Lo que llevan escrito está en su ficha.
  'lam-organizacion-de-la-dram': ['1366 el hilo 5', '320 el hilo 5', '390 el hilo 5', '768 el hilo 5'],
};

/** Las que tienen un letrero que se borra y no hay cámara que lo salve. */
const SE_VAN: Readonly<Record<string, readonly string[]>> = {
  'lam-carrera-con-un-manejador': ['768 en-medio 6: manejador SysTick_Handler 0'],
  'lam-modos-del-procesador-y-puertas-de-entrada': ['1366 preparar 5: fmask IF 0'],
};

interface Corta {
  readonly donde: string;
  readonly texto: string;
  readonly mide: number;
}

/** Lo que hay delante en un paso: sus piezas, desde dónde se miran y de cuál se habla. */
interface EnPantalla {
  readonly caso: string;
  readonly numero: number;
  readonly nivel: number;
  /** La lámina entera, tal como está en el papel: de ella se lee lo que quepa. */
  readonly entera?: boolean;
  /** Pieza a pieza, cada una se mira apartada de las demás. */
  readonly separadas?: boolean;
  readonly pieza: string;
  readonly solidos: readonly Solido[];
  readonly pose: Pose;
}

type EnCadaPaso = (tamano: Tamano, alto: number) => readonly EnPantalla[];

/** Las que solo tienen montaje llevan las cámaras del plano. */
function conPlano(lamina: Lamina, modulo: Exportado): EnCadaPaso {
  const dibujo = leerMontaje(modulo, lamina.recorridos);
  if (dibujo === null) return () => [];
  const { casos, paradas: hilo } = planoDe(lamina, dibujo);
  return (tamano, alto) =>
    Object.entries({ 'el hilo': hilo, ...casos }).flatMap(([caso, paradas]) =>
      aSuTamano(paradas, tamano, alto / PAPELES[tamano].alto).flatMap(({ pieza, nivel, pose }, i) => {
        const separadas = caso === 'el hilo';
        const { solidos = [] } = niveles(separadas ? dibujo.enReposo : dibujo.enElPaso(caso, i))[nivel] ?? {};
        return pose === undefined
          ? []
          : [{ caso, numero: i + 1, nivel, pieza, solidos, pose, separadas, entera: separadas && i === 0 }];
      }),
    );
}

function conSuGuion(guion: Guion): EnCadaPaso {
  const [, ...deDentro] = niveles(guion.montajeEn(0)).map(({ pose }) => pose);
  return (tamano, alto) =>
    Object.entries({ 'el hilo': guion, ...guion.casos }).flatMap(([caso, trazado]) => {
      const paradas = aSuTamano(trazado.paradas, tamano, alto / PAPELES[tamano].alto);
      return paradas.flatMap(({ pieza, nivel }, i) => {
        const pose = vistaDe(i, paradas, [guion.reposo[tamano], ...deDentro]).poses[nivel];
        const { solidos = [] } = niveles(trazado.montajeEn(i))[nivel] ?? {};
        if (pose === undefined) return [];
        // Lo primero que se cuenta es la lámina entera, y desde ahí se miran también las piezas que la ocupan toda.
        const entera = trazado.paradas[i]?.pose === guion.paradas[0]?.pose;
        return [{ caso, numero: i + 1, nivel, entera, pieza, solidos, pose }];
      });
    });
}

function lasQueNoSeLeen({ piezas }: Lamina, enCadaPaso: EnCadaPaso): readonly Corta[] {
  const deDentro = (id: string): readonly string[] =>
    piezas.filter(({ padre }) => padre === id).flatMap((una) => [una.id, ...deDentro(una.id)]);
  return Object.entries(ANCHOS).flatMap(([ventana, { tamano, ancho, alto }]) =>
    enCadaPaso(tamano, alto).flatMap(({ caso, numero, entera = false, separadas = false, ...una }) => {
      const { pieza, solidos, pose } = una;
      const hijas = deDentro(pieza);
      const esquinas = esquinasDe(solidos, separadas ? 1 : 0);
      const propias = esquinas.filter(({ solido }) => solido.pieza === pieza);
      const suyas =
        propias.length > 0
          ? propias
          : esquinas.filter(({ solido }) => solido.pieza !== undefined && hijas.includes(solido.pieza));
      if (suyas.length === 0 || entera) return [];
      const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(pose), ancho, alto));
      const dentro = (uno: Letrero): boolean =>
        esquinasDelLetrero(uno)
          .map(mirada.proyector)
          .every(({ x, y }) => x > -1 && y > -1 && x < ancho + 1 && y < alto + 1);
      const cortas = (letreros: readonly Letrero[]): readonly Corta[] =>
        letreros
          .filter((uno) => daLaCara(uno, mirada))
          .map((uno) => ({
            donde: `${ventana} ${caso} ${String(numero)}`,
            texto: uno.texto,
            mide: dentro(uno) ? altoDeLetra(uno, mirada) : 0,
          }))
          .filter(({ mide }) => mide < LEGIBLE);
      const como = separadas ? 'separadas' : 'juntas';
      const puntos = suyas.flatMap((suya) => suya.puntos);
      // Lo que está dentro de otra pieza tiene, en el hilo, su propio paso: se lee al llegar a él.
      const deEllas = separadas ? [] : hijas;
      const todas = cortas(letrerosDePieza(letrerosDe(solidos, como), { pieza, puntos, deDentro: deEllas }));
      // De varias iguales, en el hilo basta con que se lea una.
      const iguales = propias
        .map(({ solido }) => letrerosDe([solido], como))
        .filter((letreros) => letreros.some((uno) => daLaCara(uno, mirada)));
      const seLeeUna =
        separadas && iguales.length > 1 && iguales.some((letreros) => cortas(letreros).length === 0);
      return seLeeUna ? [] : todas;
    }),
  );
}

/** Los que se leían en un paso y se borran en el siguiente, con su pieza a la vista y sin alejarse de ella. */
const losQueSeVan = (enCadaPaso: EnCadaPaso): readonly string[] =>
  Object.entries(ANCHOS).flatMap(([ventana, { tamano, ancho, alto }]) => {
    const pasos = enCadaPaso(tamano, alto);
    return pasos.flatMap((ahora, i) => {
      const antes = pasos[i - 1];
      // De una pieza a la siguiente se cambia de asunto. Dentro de un caso, no.
      if (antes?.caso !== ahora.caso || antes.nivel !== ahora.nivel || ahora.separadas === true) return [];
      const [deAntes, deAhora] = [antes, ahora].map(({ solidos, pose }) => ({
        letreros: letrerosDe(solidos),
        pose,
      }));
      if (deAntes === undefined || deAhora === undefined) return [];
      return losQueSeBorran(deAntes, deAhora, { ancho, alto }).map(
        (cual) => `${ventana} ${ahora.caso} ${String(ahora.numero)}: ${cual}`,
      );
    });
  });

const montadas = Object.entries(montajes).flatMap(([ruta, modulo]) => {
  const lamina = laminas[ruta.replace('montaje.ts', 'lamina.ts')];
  const guion = guiones[ruta.replace('montaje.ts', 'guion.ts')];
  if (lamina === undefined) return [];
  return [
    { id: lamina.id, lamina, enCadaPaso: guion === undefined ? conPlano(lamina, modulo) : conSuGuion(guion) },
  ];
});

test.each(montadas)(
  '$id se lee en cada paso, a cualquier ancho',
  { timeout: 60_000 },
  ({ id, lamina, enCadaPaso }) => {
    const cortas = lasQueNoSeLeen(lamina, enCadaPaso);
    const apuntadas = PENDIENTES[id] ?? [];
    const sinApuntar = cortas.filter(({ donde }) => !apuntadas.includes(donde));
    const detalle = sinApuntar.map(({ donde, texto, mide }) => `${donde}: «${texto}», ${mide.toFixed(1)} px`);
    expect(detalle).toEqual([]);
  },
);

test.each(montadas)(
  'en $id, lo que se está leyendo no se borra al pasar de paso',
  { timeout: 60_000 },
  ({ id, enCadaPaso }) => {
    expect(losQueSeVan(enCadaPaso)).toEqual(SE_VAN[id] ?? []);
  },
);
