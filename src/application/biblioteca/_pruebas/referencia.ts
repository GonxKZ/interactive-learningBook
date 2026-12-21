/**
 * El explorador escrito de la manera más simple posible: obra por obra, sin bits ni nada preparado.
 * Es lento, pero se ve a simple vista que hace lo que dice. Las propiedades comparan el de verdad con él.
 */
import type { CatalogoCompacto } from '../catalogo.ts';
import { alternar, condicionesActivas, FACETAS, normalizar, porFaceta } from '../filtro.ts';
import type { Condicion, Faceta, Filtro, Universo } from '../filtro.ts';
import { coincide, palabrasDe, textoDeBusqueda } from '../texto.ts';

const colacion = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

export function universoDe(catalogo: CatalogoCompacto): Universo {
  return {
    opciones: porFaceta((faceta) => catalogo.opciones[faceta].map(({ clave }) => clave)),
    anios: catalogo.anios,
  };
}

export function explorarIngenuo(catalogo: CatalogoCompacto, filtroCualquiera: Filtro) {
  const universo = universoDe(catalogo);
  const filtro = normalizar(filtroCualquiera, universo);
  const { obras } = catalogo;
  const posiciones = obras.ids.map((_, posicion) => posicion);
  const anioDe = (p: number) => obras.aniosOriginales[p] ?? 0;
  const tituloDe = (p: number) => obras.titulos[p] ?? '';
  const miembros = (faceta: Faceta, clave: string) =>
    catalogo.miembros[faceta][universo.opciones[faceta].indexOf(clave)] ?? [];

  const cumple = (p: number, f: Filtro): boolean => {
    const texto = textoDeBusqueda([
      tituloDe(p),
      ...(obras.autores[p] ?? []),
      String(anioDe(p)),
      String(obras.anios[p]),
    ]);
    if (!coincide(palabrasDe(f.texto), texto)) return false;
    if (f.anios !== null && (anioDe(p) < f.anios.desde || anioDe(p) > f.anios.hasta)) return false;
    return FACETAS.every(
      (faceta) =>
        f.selecciones[faceta].length === 0 ||
        f.selecciones[faceta].some((clave) => miembros(faceta, clave).includes(p)),
    );
  };
  const cuantas = (f: Filtro) => posiciones.filter((p) => cumple(p, f)).length;
  const quedan = posiciones.filter((p) => cumple(p, filtro));

  const porTitulo = (a: number, b: number) => colacion.compare(tituloDe(a), tituloDe(b));
  const ordenadas = (): readonly number[] => {
    switch (filtro.orden) {
      case 'anio':
        return [...quedan].sort((a, b) => anioDe(a) - anioDe(b) || porTitulo(a, b) || a - b);
      case 'anio-desc':
        return [...quedan].sort((a, b) => anioDe(b) - anioDe(a) || porTitulo(a, b) || a - b);
      case 'titulo':
        return [...quedan].sort((a, b) => porTitulo(a, b) || anioDe(a) - anioDe(b) || a - b);
      case 'lectura':
        return filtro.selecciones.ruta.length === 0
          ? quedan
          : [...new Set(filtro.selecciones.ruta.flatMap((clave) => miembros('ruta', clave)))].filter((p) =>
              quedan.includes(p),
            );
    }
  };

  const sinCondicion = (condicion: Condicion): Filtro => {
    switch (condicion.tipo) {
      case 'texto':
        return { ...filtro, texto: '' };
      case 'anios':
        return { ...filtro, anios: null };
      case 'faceta':
        return { ...filtro, selecciones: { ...filtro.selecciones, [condicion.faceta]: [] } };
    }
  };

  const porAnio = Array.from(
    { length: catalogo.anios.hasta - catalogo.anios.desde + 1 },
    (_, k) =>
      posiciones.filter(
        (p) => anioDe(p) === catalogo.anios.desde + k && cumple(p, { ...filtro, anios: null }),
      ).length,
  );

  return {
    obras: ordenadas(),
    recuentos: porFaceta((faceta) =>
      universo.opciones[faceta].map((clave) => ({
        con: cuantas({ ...filtro, selecciones: { ...filtro.selecciones, [faceta]: [clave] } }),
        quedarian: cuantas(alternar(filtro, faceta, clave, universo)),
        elegida: filtro.selecciones[faceta].includes(clave),
      })),
    ),
    porAnio,
    sinCadaCondicion: condicionesActivas(filtro).map((condicion) => ({
      condicion,
      quedarian: cuantas(sinCondicion(condicion)),
    })),
  };
}
