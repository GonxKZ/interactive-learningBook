/**
 * Jerga y anglicismos. Los tecnicismos del libro no son jerga: los presenta la ontología, y lo que ella
 * nombra no se señala nunca. Tampoco el término inglés que se menciona en cursiva, que es como el libro
 * presenta el nombre original de algo.
 */
import { citar, coincidencias, reglaDeFrases } from './buscar.ts';
import { expresion, formas } from './expresiones.ts';
import type { Marca, Regla } from './regla.ts';

export const bajoElCapo: Regla = reglaDeFrases(
  {
    id: 'bajo-el-capo',
    gravedad: 'error',
    familia: 'jerga',
    detecta:
      'Metáforas de motor y de vísceras para decir «dentro»: «bajo el capó», «en las tripas», «Por debajo,».',
    porQue:
      'Prometen enseñar el mecanismo y no dicen dónde está. Además, todos los textos automáticos sobre informática las usan.',
    arreglo:
      'Di el sitio: «en el núcleo», «en la memoria del proceso», «en el ensamblador que genera el compilador».',
  },
  {
    enCualquierSitio: ['bajo el (capó|capot)', '(?:(?:en|de|por|a|entre) )?(?:las|sus) tripas'],
    alEmpezar: ['por debajo(?=,)'],
    mensaje: (cita) => `«${cita}» no dice dónde: nombra el sitio.`,
  },
);

interface Anglicismo {
  readonly patron: string;
  readonly alternativa: string;
}

/** Un verbo con sus formas y los pronombres que se le pegan detrás: «testearla». */
const verbo = (...infinitivos: readonly string[]): string =>
  infinitivos.map((infinitivo) => `${formas(infinitivo)}(?:l[aoe]s?|se|me|te|nos)?`).join('|');

const ANGLICISMOS: readonly Anglicismo[] = [
  { patron: 'performance', alternativa: '«rendimiento»' },
  { patron: 'overhead', alternativa: '«sobrecoste» o «coste añadido»' },
  { patron: 'trade-?offs?', alternativa: '«compromiso» o «precio»' },
  { patron: 'bottlenecks?', alternativa: '«cuello de botella»' },
  { patron: 'out of the box', alternativa: '«de serie»' },
  { patron: 'end-to-end', alternativa: '«de extremo a extremo»' },
  { patron: 'best practices', alternativa: '«buenas prácticas»' },
  { patron: 'pain points?', alternativa: '«problema»' },
  { patron: 'workarounds?', alternativa: '«apaño» o «rodeo»' },
  { patron: 'features?', alternativa: '«función» o «característica»' },
  { patron: 'approach', alternativa: '«enfoque»' },
  { patron: 'insights?', alternativa: '«idea» o «hallazgo»' },
  { patron: 'feedback', alternativa: '«respuesta» o «comentarios»' },
  { patron: 'random', alternativa: '«aleatorio»' },
  { patron: 'performantes?', alternativa: '«eficiente» o «rápido»' },
  {
    patron: `${verbo('deployar', 'deployear')}|deploy(?:ment)?s?`,
    alternativa: '«desplegar» o «despliegue»',
  },
  { patron: verbo('setear'), alternativa: '«asignar» o «poner»' },
  { patron: verbo('resetear'), alternativa: '«reiniciar»' },
  { patron: verbo('linkear'), alternativa: '«enlazar»' },
  { patron: verbo('testear'), alternativa: '«probar»' },
  { patron: verbo('debuggear', 'debugear'), alternativa: '«depurar»' },
  { patron: verbo('hardcodear'), alternativa: '«escribir fijo en el código»' },
  { patron: verbo('customizar'), alternativa: '«personalizar»' },
  { patron: verbo('mergear'), alternativa: '«fusionar»' },
  { patron: verbo('parsear'), alternativa: '«analizar»' },
  { patron: verbo('loguear'), alternativa: '«registrar»' },
  { patron: verbo('printear'), alternativa: '«imprimir»' },
  { patron: verbo('checkear'), alternativa: '«comprobar»' },
  { patron: verbo('crashear'), alternativa: '«fallar» o «romperse»' },
  { patron: verbo('updatear', 'upgradear'), alternativa: '«actualizar»' },
  { patron: verbo('performar'), alternativa: '«rendir» o «funcionar»' },
];

const CUALQUIER_ANGLICISMO = expresion(ANGLICISMOS.map(({ patron }) => patron));
const EXACTOS = ANGLICISMOS.map(({ patron, alternativa }) => ({
  exacto: new RegExp(`^(?:${patron})$`, 'iu'),
  alternativa,
}));

export const anglicismo: Regla = {
  id: 'anglicismo',
  gravedad: 'aviso',
  familia: 'jerga',
  detecta:
    'Palabras inglesas, o calcos del inglés, que tienen una palabra corriente en español: «overhead», «setear», «performance». Con mayúscula en medio de una frase son un nombre propio y no cuentan.',
  porQue: 'Son jerga de oficina: quien no la comparte tropieza, y quien la comparte no gana nada con ella.',
  arreglo:
    'Usa la palabra española que propone el aviso. Si el término inglés es lo que se está presentando, escríbelo en cursiva, y si es un tecnicismo del libro, ya estará en la ontología y no saldrá el aviso.',
  buscar: (bloques, contexto) =>
    bloques.flatMap((bloque) =>
      coincidencias(CUALQUIER_ANGLICISMO, bloque.voz).flatMap((tramo): Marca[] => {
        const palabra = bloque.voz.slice(tramo.inicio, tramo.fin).replace(/\s+/gu, ' ');
        const empiezaFrase = bloque.frases.some(({ inicio }) => inicio === tramo.inicio);
        if (/^\p{Lu}/u.test(palabra) && !empiezaFrase) return [];
        const enCursiva = bloque.cursivas.some(({ inicio, fin }) => inicio < tramo.fin && tramo.inicio < fin);
        if (enCursiva || contexto.terminos.has(palabra.toLowerCase())) return [];
        const alternativa = EXACTOS.filter(({ exacto }) => exacto.test(palabra))
          .map((entrada) => entrada.alternativa)
          .join(' o ');
        return [
          {
            bloque,
            ...tramo,
            mensaje: `«${citar(bloque, tramo)}» es un anglicismo: en español, ${alternativa}.`,
          },
        ];
      }),
    ),
};

export const JERGA: readonly Regla[] = [bajoElCapo, anglicismo];
