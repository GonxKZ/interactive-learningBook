/**
 * Lo que lleva escrito la pieza de la que se habla se lee, en cada paso de cada recorrido y a cada ancho, y nada de ello
 * queda fuera del marco. Se cuenta con la cámara de la página: no hace falta un navegador.
 */
import { expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { aSuTamano, vistaDe } from '#dominio/libro/recorrido.ts';
import type { Guion } from '#dominio/libro/recorrido.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import { lasQueNoSeLeen, losQueSeVan } from './en-pantalla.ts';
import type { EnCadaPaso } from './en-pantalla.ts';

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
  // Los ocho chips se levantan a la vez, y de cerca no se vería. Lo que llevan escrito está en su ficha.
  'lam-organizacion-de-la-dram': ['1366 el hilo 5', '320 el hilo 5', '390 el hilo 5', '768 el hilo 5'],
};

/** Las que tienen un letrero que se borra y no hay cámara que lo salve. */
const SE_VAN: Readonly<Record<string, readonly string[]>> = {
  'lam-carrera-con-un-manejador': ['768 en-medio 6: manejador SysTick_Handler 0'],
  'lam-modos-del-procesador-y-puertas-de-entrada': ['1366 preparar 5: fmask IF 0'],
};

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

const montadas = Object.entries(montajes).flatMap(([ruta, modulo]) => {
  const lamina = laminas[ruta.replace('montaje.ts', 'lamina.ts')];
  const guion = guiones[ruta.replace('montaje.ts', 'guion.ts')];
  if (lamina === undefined) return [];
  let hecho: EnCadaPaso | null = null;
  // Se calcula al ir a mirarla. Si no, para comprobar una sola lámina habría que preparar las de todo el libro.
  const enCadaPaso: EnCadaPaso = (tamano, alto) => {
    hecho ??= guion === undefined ? conPlano(lamina, modulo) : conSuGuion(guion);
    return hecho(tamano, alto);
  };
  return [{ id: lamina.id, lamina, enCadaPaso }];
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
