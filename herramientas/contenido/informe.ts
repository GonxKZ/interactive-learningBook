/** Cómo se cuenta en la terminal lo que ha encontrado la revisión del contenido. */
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Hallazgo, Revision, SinEscribir } from '#infra/contenido/revision.ts';

export interface Peticion {
  /** Los capítulos elegidos; `null` si se comprueba el libro entero. */
  readonly elegidos: ReadonlySet<string> | null;
  /** Para publicar no puede faltar nada: lo que está por hacer y lo que está sin escribir son errores. */
  readonly publicar: boolean;
}

export interface Informe {
  readonly texto: string;
  /** Cuántas cosas hay que corregir. Con una basta para que la orden falle. */
  readonly errores: number;
}

const cuantos = (numero: number, uno: string, varios: string): string =>
  `${numero} ${numero === 1 ? uno : varios}`;

const sitio = ({ archivo, linea }: Pick<Hallazgo, 'archivo' | 'linea'>): string =>
  linea === null ? archivo : `${archivo}:${linea}`;

const detallar = (hallazgo: Hallazgo): string =>
  `${sitio(hallazgo)}\n  ${hallazgo.que}\n  → ${hallazgo.arreglo}`;

const sinTexto = ({ capitulo, volumen, archivo, linea }: SinEscribir): Hallazgo => ({
  clase: 'error',
  capitulo,
  archivo,
  linea,
  que: `«${capitulo}» no tiene texto`,
  arreglo: `Escríbelo en contenido/v${volumen}/${capitulo}.mdx`,
  falta: null,
});

/** Cómo se llama lo que se espera de otros. Lo demás no puede estar a la espera. */
const NOMBRES: Partial<Readonly<Record<ClaseDeElemento, string>>> = {
  termino: 'término',
  seccion: 'apartado',
  lamina: 'lámina',
  rayosx: 'rayos X',
  medicion: 'medición',
};

const nombrar = (elemento: Elemento): string => {
  const clase = claseDe(elemento);
  return `${NOMBRES[clase] ?? clase} ${elemento.slice(clase.length + 1)}`;
};

/** Lo que falta agrupado por quién lo hará, porque de cada cosa basta con el nombre. */
function agruparEsperas(hallazgos: readonly Hallazgo[]): readonly string[] {
  const grupos = new Map<string, Set<string>>();
  for (const { arreglo, falta } of hallazgos) {
    if (falta === null) continue;
    grupos.set(arreglo, (grupos.get(arreglo) ?? new Set()).add(nombrar(falta)));
  }
  return [...grupos].map(([quien, cosas]) => `  ${[...cosas].join(', ')} · ${quien}`);
}

export function informar({ hallazgos, sinEscribir }: Revision, { elegidos, publicar }: Peticion): Informe {
  const interesa = (capitulo: string | null): boolean =>
    elegidos === null || (capitulo !== null && elegidos.has(capitulo));
  const vistos = hallazgos.filter(({ capitulo }) => interesa(capitulo));
  const porEscribir = sinEscribir.filter(({ capitulo }) => interesa(capitulo));
  const deClase = (clase: Hallazgo['clase']): readonly Hallazgo[] =>
    vistos.filter((hallazgo) => hallazgo.clase === clase);

  const errores = publicar
    ? [...vistos.filter(({ clase }) => clase !== 'repasar'), ...porEscribir.map(sinTexto)]
    : deClase('error');
  const porHacer = publicar ? [] : deClase('por-hacer');
  const enEspera = publicar ? [] : deClase('en-espera');
  const consejos = deClase('repasar');

  const partes: string[] = errores.map(detallar);
  // En el libro entero serían cientos de líneas que nadie leería: basta con la cuenta.
  if (elegidos !== null && porHacer.length > 0) {
    partes.push(
      [
        'Por hacer en este capítulo. No impide entregar el texto:',
        ...porHacer.map((uno) => `  ${sitio(uno)}  ${uno.que}. ${uno.arreglo}`),
      ].join('\n'),
    );
  }
  if (elegidos !== null && consejos.length > 0) {
    partes.push(
      [
        'Para que lo mires tú. No impide entregar:',
        ...consejos.map((uno) => `  ${sitio(uno)}  ${uno.que}  ${uno.arreglo}`),
        '  Si ahí no es el término, dilo en el capítulo: {/* sin enlazar: esas palabras */}',
      ].join('\n'),
    );
  }
  if (elegidos !== null && enEspera.length > 0) {
    partes.push(['Lo harán otros. No tienes que tocar nada:', ...agruparEsperas(enEspera)].join('\n'));
  }
  if (elegidos !== null && !publicar && porEscribir.length > 0) {
    partes.push(
      [
        'Sin escribir todavía:',
        ...porEscribir.map(({ capitulo, volumen }) => `  contenido/v${volumen}/${capitulo}.mdx`),
      ].join('\n'),
    );
  }

  const resumen = [
    ...(errores.length > 0
      ? [`✗ ${cuantos(errores.length, 'hilo suelto', 'hilos sueltos')}`]
      : ['✓ Ningún hilo suelto']),
    ...(porHacer.length > 0 ? [`${porHacer.length} por hacer`] : []),
    ...(consejos.length > 0 ? [`${consejos.length} para mirar`] : []),
    ...(enEspera.length > 0 ? [`${enEspera.length} a la espera de otros`] : []),
    ...(elegidos === null && !publicar && porEscribir.length > 0
      ? [cuantos(porEscribir.length, 'capítulo sin escribir', 'capítulos sin escribir')]
      : []),
  ].join(' · ');
  const deFuera = hallazgos.filter(({ clase, capitulo }) => clase === 'error' && !interesa(capitulo)).length;
  partes.push(
    deFuera === 0
      ? resumen
      : `${resumen}\n  Fuera de lo que has pedido hay ${cuantos(deFuera, 'hilo suelto', 'hilos sueltos')} más. Sin filtro se ven todos.`,
  );
  return { texto: partes.join('\n\n'), errores: errores.length };
}
