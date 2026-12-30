/** Las ejecuciones que enseñan los capítulos, enteras y en todas las páginas en las que se imprimen. */
import { globSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { abrirEvidencia } from '#infra/evidencia/evidencia.ts';
import { Historia, seCuentanJuntas } from './cambios.ts';
import { esPuntero, estaVacio } from './memoria.ts';
import { mesasDe } from './mesas.ts';
import { valorVisible } from './pintar.ts';
import { prepararEjecucion } from './preparar.ts';

const evidencia = abrirEvidencia();
const DE_OTROS_LENGUAJES = ['_modelos/nombres-en-python', '_modelos/referencias-en-java'];
const grabadas = globSync('ejemplos/**/ejecucion.json')
  .map((ruta) => ruta.replaceAll('\\', '/').slice('ejemplos/'.length, -'/ejecucion.json'.length))
  // Los modelos son para escribir ejemplos nuevos: ningún capítulo los enseña. Estos dos son los únicos en Python y Java.
  .filter((id) => !id.startsWith('_') || DE_OTROS_LENGUAJES.includes(id))
  .toSorted();
/** Dos renglones de código, que la tira cede cuando la página es baja, en cuartos de rem. */
const CEDE_LA_TIRA = 12;

async function abrir(id: string) {
  const ejecucion = await prepararEjecucion(evidencia, { id });
  const historia = new Historia(ejecucion.instantes, ejecucion.fuentes);
  return { ...ejecucion, historia };
}

describe.each(grabadas)('%s', { timeout: 60_000 }, (id) => {
  it('cabe en cada página, y ninguna hoja se sale de su mesa en ningún paso', async () => {
    const { historia, instantes, letrasDeFrase } = await abrir(id);
    for (const { cabe, tope, disposicion } of mesasDe(historia, letrasDeFrase)) {
      const cede = cabe.some((cual) => cual.endsWith('-alta')) ? 0 : CEDE_LA_TIRA;
      expect(disposicion.alto, cabe.join(' ')).toBeLessThanOrEqual(tope + cede);
      for (const paso of instantes.keys()) {
        for (const { id: hoja, caja } of disposicion.escena(paso).hojas.values()) {
          const donde = `${hoja} en el paso ${paso} de ${cabe.join(' ')}`;
          expect(caja.y, donde).toBeGreaterThanOrEqual(0);
          expect(caja.y + caja.alto, donde).toBeLessThanOrEqual(disposicion.alto + 0.01);
        }
      }
    }
  });

  it('ningún puntero se queda sin decir nada: ni en blanco ni sin su hilo', async () => {
    const { historia, instantes, letrasDeFrase } = await abrir(id);
    for (const { cabe, disposicion } of mesasDe(historia, letrasDeFrase)) {
      for (const paso of instantes.keys()) {
        const { hojas, hilos } = disposicion.escena(paso);
        for (const impreso of [...hojas.values()].flatMap((hoja) => hoja.impresos)) {
          if (impreso.clase !== 'casilla' || impreso.byte > 0 || !esPuntero(impreso.dato)) continue;
          const dice = valorVisible(impreso.dato) !== '' || hilos.has(impreso.dato.id);
          expect(dice, `${impreso.dato.id} en el paso ${paso} de ${cabe.join(' ')}`).toBe(true);
        }
      }
    }
  });

  it('lo que cuenta la frase se ve: ninguna hoja se cierra ni se dobla por lo que se acaba de escribir', async () => {
    const { historia, instantes, letrasDeFrase } = await abrir(id);
    for (const { cabe, disposicion } of mesasDe(historia, letrasDeFrase)) {
      for (const paso of [...instantes.keys()].slice(1)) {
        const { hojas } = disposicion.escena(paso);
        const { fichas } = historia.memoria(paso);
        const { escrituras } = historia.cambios(paso - 1);
        const juntas = seCuentanJuntas(escrituras);
        for (const { id: escrito } of escrituras) {
          const ficha = fichas.get(escrito);
          const hoja = hojas.get(ficha?.contenedor.id ?? '');
          // De un objeto que nace vacío no hay nada que imprimir.
          if (ficha !== undefined && estaVacio(ficha.dato)) continue;
          // De un compuesto que se escribe entero se ven sus partes, o las primeras si es muy largo.
          const sonDe = (cual: string) =>
            hoja?.impresos.filter(
              (impreso) => impreso.clase === 'casilla' && impreso.dato.id.startsWith(cual),
            );
          const donde = `${escrito} tras el paso ${paso} en ${cabe.join(' ')}, ${hoja?.detalle ?? ''}`;
          if (juntas && sonDe(escrito)?.length === 0) {
            // «Cambian de una vez 8 casillas de `v`»: se ve `v`, y cuántas de las suyas no caben.
            expect(sonDe(ficha?.padre?.id ?? escrito)?.length, donde).toBeGreaterThan(0);
            expect(
              hoja?.impresos.some(
                (impreso) => impreso.clase === 'resto' && escrito.startsWith(impreso.de.id),
              ),
              donde,
            ).toBe(true);
            continue;
          }
          expect(sonDe(escrito)?.length ?? 1, donde).toBeGreaterThan(0);
        }
      }
    }
  });

  it('ningún hilo tacha el nombre del puntero, ni se queda en el borde sin llegar a su casilla', async () => {
    const { historia, instantes, letrasDeFrase } = await abrir(id);
    for (const { cabe, disposicion } of mesasDe(historia, letrasDeFrase)) {
      for (const paso of instantes.keys()) {
        const { hojas, hilos } = disposicion.escena(paso);
        for (const hilo of hilos.values()) {
          const donde = `${hilo.id} en el paso ${paso}, ${cabe.join(' ')}`;
          // En una fila apretada el nombre va a la izquierda del valor.
          const apretada = hojas.get(hilo.deHoja)?.detalle === 'apretada' && hilo.arranque > 0;
          expect(apretada && hilo.sale === 'izquierda', donde).toBe(false);
          expect(hilo.riel, donde).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  // Dónde empieza una función solo se sabe leer en C.
  it.skipIf(DE_OTROS_LENGUAJES.includes(id))(
    'el listado empieza en la cabecera de una función, y no a mitad del cuerpo',
    async () => {
      const { instantes, listados } = await abrir(id);
      const funciones = new Set(
        instantes.flatMap(({ hilos }) =>
          hilos.flatMap(({ pila }) =>
            pila.map(({ funcion }) => funcion.replace(/\(.*$/u, '').split('::').at(-1)),
          ),
        ),
      );
      for (const { archivo, lineas } of listados) {
        const cabecera = lineas
          .slice(0, 3)
          .map(({ trozos }) => trozos.map(({ texto }) => texto).join(''))
          .join(' ');
        const nombres = cabecera.match(/operator[^\p{L}\d\s(]+|[\p{L}_][\p{L}\d_]*(?=\s*\()/gu) ?? [];
        expect(
          nombres.some((nombre) => funciones.has(nombre)),
          `${archivo}: ${cabecera}`,
        ).toBe(true);
      }
    },
  );
});

it('escribir en un bloque que ya está libre no es no hacer nada', async () => {
  const { pasos } = await abrir('pedir-y-devolver-memoria/elegida');
  expect(pasos.find(({ linea }) => linea === 26)?.frase).toBe(
    'Escribe `50` en el bloque 1, que ya está libre. Ninguna variable cambia.',
  );
});

it('lo que se imprime sin acabar el renglón queda esperando', async () => {
  const { pasos } = await abrir('bytes-y-texto/codificar');
  expect(
    pasos.some(({ frase }) => frase.endsWith('queda preparado: se verá con el próximo salto de línea.')),
  ).toBe(true);
});
