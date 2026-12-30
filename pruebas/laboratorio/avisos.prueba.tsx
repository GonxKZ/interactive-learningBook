/**
 * Cuando lo escrito en un simulador no vale, debajo del campo se dice por qué, y ese aviso suele citarlo. Aquí se escribe
 * mal a propósito en todos los que dejan escribir, y se deja a medias lo que estaba bien. El aviso tiene que poder pintarse,
 * sin marcas nuestras a la vista y con lo citado tal como se escribió. Se cita con `citarCodigo` o, entre comillas, con
 * `literal`.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import { Aviso } from '#ui/laboratorio/Ajustes.tsx';
import { registro } from '#ui/laboratorio/registro.ts';
import { cargarVista } from '#ui/laboratorio/vistas.ts';
import { sePrueba } from './afectadas.ts';

const PLAZO = 120_000;

const simuladores: readonly IdMotor[] = [
  ...[...registro.laboratorios.values()].flatMap(({ mesas }) => [...mesas.keys()]),
  ...registro.instrumentos.keys(),
];

/** Lo que casi ningún simulador entiende: sin marcas, con una que se queda abierta y con una entera. */
const MAL_ESCRITO = [')', '`', '*', '[', '\\', '`zq`', '*zq*', '[[zq]]', 'zq\\zq'];

interface Intento {
  readonly escrito: string;
  /** Lo que se ha metido en el texto que había, con la palabra a la que va pegado. */
  readonly metido: string;
}

/**
 * Cada cosa mal escrita, ella sola, al final de lo que había y en el sitio de una palabra, o pegada a ella. Y lo que había,
 * cortado antes y después de esas palabras, que es como está mientras se escribe.
 */
function intentos(texto: string): readonly Intento[] {
  const palabras = [...texto.matchAll(/[\p{L}\p{N}_]+/gu)];
  const donde = palabras.filter((_, i) => i < 3 || i >= palabras.length - 3);
  const malos = MAL_ESCRITO.flatMap((malo) => [
    { escrito: malo, metido: malo },
    { escrito: `${texto}${malo}`, metido: malo },
    ...donde.flatMap(({ 0: palabra, index }) =>
      [malo, `${palabra}${malo}`].map((metido) => ({
        escrito: `${texto.slice(0, index)}${metido}${texto.slice(index + palabra.length)}`,
        metido,
      })),
    ),
  ]);
  const aMedias = donde.flatMap(({ 0: palabra, index }) =>
    [index, index + palabra.length].map((hasta) => ({ escrito: texto.slice(0, hasta), metido: '' })),
  );
  return [...malos, ...aMedias];
}

/** Lo que se lee en la página fuera de los trozos de código y de las comillas, que es donde va lo ajeno. */
const loNuestro = (pintado: string): string =>
  pintado
    .replaceAll(/<code>.*?<\/code>/gsu, '')
    .replaceAll(/<[^>]+>/gu, '')
    .replaceAll(/«.*?»/gsu, '');

/**
 * Si el aviso lleva dentro lo metido, sin tocar. Un `zq` entre acentos también puede ser el nombre bien citado de quien ya
 * había quitado los que se escribieron, y ese solo cuenta detrás de unas comillas.
 */
const loLleva = (aviso: string, metido: string): boolean =>
  metido.includes('zq') && aviso.includes(metido === '`zq`' ? `«${metido}` : metido);

function defectosDe(aviso: string, metido: string): readonly string[] {
  const { fragmentos, errores } = analizarMarcado(aviso);
  if (errores.length > 0) return errores;
  const alAzar = /[`*[\\]/u.test(loNuestro(renderToStaticMarkup(<Aviso id="aviso" texto={aviso} />)));
  const seLee = fragmentos.some(({ texto }) => texto?.includes(metido) ?? false);
  return [
    ...(alAzar ? ['deja una marca a la vista'] : []),
    ...(aviso.includes('«»') ? ['cita algo que no está'] : []),
    ...(loLleva(aviso, metido) && !seLee ? ['no se lee como se escribió'] : []),
  ];
}

describe('los avisos de lo que está mal escrito', () => {
  it.for(simuladores)('los de %s se pintan y citan bien', { timeout: PLAZO }, async (id, { skip }) => {
    if (!sePrueba(id)) return skip('No puede notar lo que se muta');
    const vista = await cargarVista(id);
    const avisos = vista?.usar((mesa, { ajustes = [], ajustables = ['libre'] }) => {
      const escena = mesa.escenarios.find((una) => ajustables.includes(una.id));
      if (escena === undefined) return [];
      return ajustes.flatMap((ajuste) => {
        if (ajuste.clase !== 'texto') return [];
        return intentos(ajuste.leer(escena.configuracion)).flatMap(({ escrito, metido }) => {
          const nueva: unknown = ajuste.poner(escena.configuracion, escrito);
          return typeof nueva === 'object' && nueva !== null && 'error' in nueva
            ? [{ ajuste: ajuste.id, escrito, metido, aviso: String(nueva.error) }]
            : [];
        });
      });
    });
    if (avisos === undefined) return skip('Todavía no tiene dibujo');
    if (avisos.length === 0) return skip('No deja escribir, o se queda con cualquier cosa');
    const defectos = avisos.flatMap(({ ajuste, escrito, metido, aviso }) =>
      defectosDe(aviso, metido).map((defecto) => `${ajuste}, con «${escrito}»: «${aviso}» ${defecto}`),
    );
    expect(defectos).toEqual([]);
  });
});
