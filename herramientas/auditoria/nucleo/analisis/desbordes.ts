/**
 * La página que se desplaza de lado y los paneles que no caben en la ventana.
 *
 * El desplazamiento horizontal se avisa una vez, con los elementos que lo provocan: el medidor señala
 * los que sobresalen de la ventana sin que su padre lo haga, que son los que hay que arreglar.
 */
import { interseccion, sobresale } from '../caja.ts';
import type { Caja } from '../caja.ts';
import type { Defecto } from '../defectos.ts';
import { cifra } from '../formato.ts';
import type { Instantanea } from '../instantanea.ts';
import { implicado, lados, nombre } from './comun.ts';

/** `scrollWidth` es un entero y el ancho de la ventana también: medio píxel ya es un desplazamiento. */
const TOLERANCIA_PAGINA = 0.5;
const TOLERANCIA_PANEL = 1;
const CULPABLES_NOMBRADOS = 5;

/**
 * Si la página no se desplaza de lado pero algo sobresale, es que la raíz recorta lo que sobra
 * (`overflow-x: hidden` en `body`, el arreglo habitual que esconde el problema): eso queda cortado.
 * Aquí se avisa de lo que pinta algo propio; una caja que solo lleva texto puede sobresalir sin que se
 * note, y si su texto se corta lo avisa `recortes`, que mide las letras.
 */
function cortadosPorLaVentana(instantanea: Instantanea): readonly Defecto[] {
  return instantanea.desbordan.flatMap(({ elemento, izquierda, derecha, pinta }) => {
    const exceso = lados({ izquierda, derecha, arriba: 0, abajo: 0 }, TOLERANCIA_PAGINA);
    return exceso === null || !pinta
      ? []
      : [
          {
            clase: 'fuera-de-ventana',
            mensaje: `${nombre(instantanea, elemento)} queda cortado por el borde de la ventana: ${exceso}`,
            implicados: [implicado(instantanea, elemento)],
          },
        ];
  });
}

function desplazamientoLateral(instantanea: Instantanea): readonly Defecto[] {
  const { ventana, documento } = instantanea;
  if (documento.ancho - ventana.ancho <= TOLERANCIA_PAGINA) return cortadosPorLaVentana(instantanea);
  const culpables = [...instantanea.desbordan].sort(
    (a, b) => Math.max(b.izquierda, b.derecha) - Math.max(a.izquierda, a.derecha),
  );
  const nombrados = culpables.slice(0, CULPABLES_NOMBRADOS);
  const describir = ({ elemento, izquierda, derecha }: (typeof culpables)[number]): string =>
    `${nombre(instantanea, elemento)}: ${lados({ izquierda, derecha, arriba: 0, abajo: 0 }, 0) ?? ''}`;
  const resto = culpables.length - nombrados.length;
  const quien =
    nombrados.length === 0
      ? ''
      : ` ${nombrados.length === 1 ? 'Sobresale' : 'Sobresalen'} ${nombrados.map(describir).join('; ')}${resto > 0 ? ` y ${resto} más` : ''}`;
  return [
    {
      clase: 'desborde',
      mensaje: `La página mide ${cifra(documento.ancho)} px de ancho en una ventana de ${cifra(ventana.ancho)} px.${quien}`,
      implicados: nombrados.map(({ elemento }) => implicado(instantanea, elemento)),
    },
  ];
}

/**
 * Fichas, diálogos y barras. Lo que va con la ventana tiene que caber en ella: lo que no cabe no se ve
 * nunca. Una ficha de la capa superior que va con el documento puede quedar más abajo, pero no fuera
 * del documento, porque la capa superior no lo agranda y ahí ya no se puede llegar. Lo pegajoso va con la
 * ventana mientras está pegado, y antes y después, con el texto.
 */
function panelesFuera(instantanea: Instantanea): readonly Defecto[] {
  const { ventana, documento, desplazamiento } = instantanea;
  const pegados = instantanea.fijos.filter(
    ({ desde, hasta }) => desplazamiento.y >= desde && (hasta === null || desplazamiento.y <= hasta),
  );
  const paneles = new Map<number, boolean>([
    ...pegados.map(({ elemento }): [number, boolean] => [elemento, true]),
    ...instantanea.capaSuperior.map(({ elemento, fijo }): [number, boolean] => [elemento, fijo]),
  ]);
  return [...paneles].flatMap(([elemento, conLaVentana]) => {
    const caja = instantanea.elementos[elemento]?.caja;
    if (caja === undefined) return [];
    const [zona, donde]: [Caja, string] = conLaVentana
      ? [{ x: desplazamiento.x, y: desplazamiento.y, ancho: ventana.ancho, alto: ventana.alto }, 'la ventana']
      : [
          {
            x: 0,
            y: 0,
            ancho: Math.max(ventana.ancho, documento.ancho),
            alto: Math.max(ventana.alto, documento.alto),
          },
          'el documento',
        ];
    if (interseccion(caja, zona) === null) return [];
    const exceso = lados(sobresale(caja, zona), TOLERANCIA_PANEL);
    if (exceso === null) return [];
    return [
      {
        clase: 'fuera-de-ventana',
        mensaje: `${nombre(instantanea, elemento)} se sale ${donde === 'la ventana' ? 'de la ventana' : 'del documento'}: ${exceso}`,
        implicados: [implicado(instantanea, elemento)],
      },
    ];
  });
}

export function desbordes(instantanea: Instantanea): readonly Defecto[] {
  return [...desplazamientoLateral(instantanea), ...panelesFuera(instantanea)];
}
