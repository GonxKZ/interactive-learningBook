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
 * ocupe todo el marco. Hay que tocar su montaje. Cuando una cumple, se quita de aquí.
 */
const PENDIENTES: Readonly<Record<string, readonly string[]>> = {
  'lam-array-y-puntero-al-primero': [
    '320 del-array-a-la-funcion 1',
    '390 del-array-a-la-funcion 1',
    '768 del-array-a-la-funcion 1',
  ],
  'lam-bufer-de-almacenamiento': ['320 con-barrera 3'],
  'lam-cache-asociativa-por-conjuntos': [
    '320 un-fallo 6',
    '320 un-fallo 7',
    '390 un-fallo 6',
    '390 un-fallo 7',
    '768 un-fallo 7',
  ],
  'lam-cadena-de-cinco-etapas': [
    '320 carga-y-uso 7',
    '320 el-resultado-de-la-anterior 2',
    '320 el-resultado-de-la-anterior 7',
    '320 sin-riesgos 4',
    '390 carga-y-uso 7',
    '390 el-resultado-de-la-anterior 7',
    '768 carga-y-uso 7',
    '768 el-resultado-de-la-anterior 7',
  ],
  'lam-cambio-de-tarea-cortex-m': ['320 tercer-tic 6'],
  'lam-cpu-minima': ['320 hasta-las-puertas 4', '320 un-load 2', '390 hasta-las-puertas 4', '390 un-load 2'],
  'lam-direccion-y-procedencia': ['320 desmontar 1'],
  'lam-memoria-como-cache-de-paginas': [
    '320 falta-un-marco 3',
    '320 no-queda-nada 1',
    '390 falta-un-marco 3',
    '390 no-queda-nada 1',
    '768 falta-un-marco 3',
    '768 no-queda-nada 1',
  ],
  // Los ocho chips se levantan a la vez, y de cerca no se vería. Lo que llevan escrito está en su ficha.
  'lam-organizacion-de-la-dram': ['1366 el hilo 5', '320 el hilo 5', '390 el hilo 5', '768 el hilo 5'],
  'lam-rueda-del-complemento-a-dos': [
    '320 quince-mas-uno 3',
    '320 quince-mas-uno 5',
    '320 restar-es-avanzar 3',
    '320 restar-es-avanzar 6',
    '320 siete-mas-uno 3',
    '320 siete-mas-uno 4',
  ],
  'lam-slab-con-colores': [
    '1366 dos-primeros-objetos 2',
    '320 dos-primeros-objetos 2',
    '390 dos-primeros-objetos 2',
    '768 dos-primeros-objetos 2',
  ],
  'lam-tabla-de-renombrado': ['320 poner-a-cero 2'],
  'lam-tres-modelos-de-coste': ['320 a-saltos 1', '320 un-numero 1', '320 uno-detras-de-otro 1'],
  'lam-vida-de-un-bloque': ['320 una-vida-entera 8'],
};

/** Las que tienen un letrero que se borra y no hay cámara que lo salve. */
const SE_VAN: Readonly<Record<string, readonly string[]>> = {
  'lam-cache-asociativa-por-conjuntos': ['768 un-fallo 7: decodificador 6 bits 0'],
  'lam-slab-con-colores': ['1366 dos-primeros-objetos 2: indice 24 0'],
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
  readonly pieza: string;
  readonly solidos: readonly Solido[];
  readonly pose: Pose;
}

type EnCadaPaso = (tamano: Tamano, alto: number) => readonly EnPantalla[];

/** Las que solo tienen montaje llevan las cámaras del plano. */
function conPlano(lamina: Lamina, modulo: Exportado): EnCadaPaso {
  const dibujo = leerMontaje(modulo, lamina.recorridos);
  if (dibujo === null) return () => [];
  const { casos } = planoDe(lamina, dibujo);
  return (tamano, alto) =>
    Object.entries(casos).flatMap(([caso, paradas]) =>
      aSuTamano(paradas, tamano, alto / PAPELES[tamano].alto).flatMap(({ pieza, nivel, pose }, i) => {
        const { solidos = [] } = niveles(dibujo.enElPaso(caso, i))[nivel] ?? {};
        return pose === undefined ? [] : [{ caso, numero: i + 1, nivel, pieza, solidos, pose }];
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
    enCadaPaso(tamano, alto).flatMap(({ caso, numero, entera = false, pieza, solidos, pose }) => {
      const hijas = deDentro(pieza);
      const esquinas = esquinasDe(solidos, 0);
      const propias = esquinas.filter(({ solido }) => solido.pieza === pieza);
      const suyas =
        propias.length > 0
          ? propias
          : esquinas.filter(({ solido }) => solido.pieza !== undefined && hijas.includes(solido.pieza));
      const puntos = suyas.flatMap((una) => una.puntos);
      if (puntos.length === 0 || entera) return [];
      const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(pose), ancho, alto));
      const dentro = (uno: Letrero): boolean =>
        esquinasDelLetrero(uno)
          .map(mirada.proyector)
          .every(({ x, y }) => x > -1 && y > -1 && x < ancho + 1 && y < alto + 1);
      return letrerosDePieza(letrerosDe(solidos), { pieza, puntos, deDentro: hijas })
        .filter((uno) => daLaCara(uno, mirada))
        .map((uno) => ({
          donde: `${ventana} ${caso} ${String(numero)}`,
          texto: uno.texto,
          mide: dentro(uno) ? altoDeLetra(uno, mirada) : 0,
        }))
        .filter(({ mide }) => mide < LEGIBLE);
    }),
  );
}

/** Los que se leían en un paso y se borran en el siguiente, con su pieza a la vista y sin alejarse de ella. */
const losQueSeVan = (enCadaPaso: EnCadaPaso): readonly string[] =>
  Object.entries(ANCHOS).flatMap(([ventana, { tamano, ancho, alto }]) => {
    const pasos = enCadaPaso(tamano, alto);
    return pasos.flatMap((ahora, i) => {
      const antes = pasos[i - 1];
      if (antes?.caso !== ahora.caso || antes.nivel !== ahora.nivel) return [];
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
    const pasos = [...new Set(cortas.map(({ donde }) => donde))].sort();
    const detalle = cortas.map(({ donde, texto, mide }) => `${donde}: «${texto}», ${mide.toFixed(1)} px`);
    expect(pasos, detalle.join('\n')).toEqual([...(PENDIENTES[id] ?? [])].sort());
  },
);

test.each(montadas)(
  'en $id, lo que se está leyendo no se borra al pasar de paso',
  { timeout: 60_000 },
  ({ id, enCadaPaso }) => {
    expect(losQueSeVan(enCadaPaso)).toEqual(SE_VAN[id] ?? []);
  },
);
