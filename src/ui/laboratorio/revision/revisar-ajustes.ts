/** Lo que se comprueba de los ajustes de una vista: que salgan, que se lean como se ponen y que nada falle. */
import type { Ajuste, Dibujo } from '../vista.ts';
import type { Anotar } from './defectos.ts';

/** Las escenas que enseñan los ajustes, revisando que existan y que cada ajuste tenga su nombre. */
export function escenasConAjustes<Configuracion, Estado, Accion, Suceso>(
  { ajustes = [], ajustables = ['libre'] }: Dibujo<Configuracion, Estado, Accion, Suceso>,
  escenas: readonly string[],
  anotar: Anotar,
): readonly string[] {
  if (ajustes.length === 0) return [];
  const conocidas = ajustables.filter((escena) => escenas.includes(escena));
  if (conocidas.length === 0) {
    anotar(
      'ajustes',
      'ajustables',
      `Los ajustes no salen nunca: la mesa no tiene ninguna escena que se llame «${ajustables.join('» o «')}»`,
    );
  } else {
    for (const escena of ajustables) {
      if (!escenas.includes(escena)) {
        anotar('ajustes', 'ajustables', `La mesa no tiene ninguna escena que se llame «${escena}»`);
      }
    }
  }
  const nombres = ajustes.map(({ id }) => id);
  for (const [lugar, id] of nombres.entries()) {
    if (nombres.indexOf(id) !== lugar) {
      anotar('ajustes', `ajuste «${id}»`, 'Hay dos ajustes que se llaman igual');
    }
  }
  return conocidas;
}

/** Cuántos valores se prueban de un ajuste numérico. */
const VALORES = 33;

export interface ValorProbado<Configuracion> {
  readonly valor: string;
  readonly configuracion: Configuracion;
}

/**
 * Si un ajuste es de otra clase de escena: en esta no se ofrece, y ponga lo que ponga no cambia nada. El que no se ofrece
 * todavía, pero sí cambia algo, puede aparecer al tocar otro, y se prueba.
 */
export function esDeOtraEscena<Configuracion>(
  ajuste: Ajuste<Configuracion>,
  configuracion: Configuracion,
): boolean {
  if (ajuste.disponible?.(configuracion) !== false) return false;
  const probados = probarAjuste(ajuste, configuracion, () => undefined);
  return probados.every(({ configuracion: nueva }) => nueva === configuracion);
}

/** Pone los valores que admite un ajuste, o unos cuantos si es un número y admite muchos, y mira que se lean igual. */
export function probarAjuste<Configuracion>(
  ajuste: Ajuste<Configuracion>,
  configuracion: Configuracion,
  falla: (mensaje: string) => void,
): readonly ValorProbado<Configuracion>[] {
  const probar = <Valor extends string | number | boolean>(
    valores: readonly Valor[],
    leer: (de: Configuracion) => Valor,
    poner: (en: Configuracion, valor: Valor) => Configuracion,
  ): readonly ValorProbado<Configuracion>[] =>
    valores.map((valor) => {
      const nueva = poner(configuracion, valor);
      const leido = leer(nueva);
      if (leido !== valor) falla(`Al poner ${String(valor)}, se lee ${String(leido)}`);
      return { valor: String(valor), configuracion: nueva };
    });
  switch (ajuste.clase) {
    case 'activar':
      return probar([false, true], ajuste.leer, ajuste.poner);
    case 'elegir': {
      const valores = ajuste.opciones.map(({ valor }) => valor);
      const actual = ajuste.leer(configuracion);
      if (!valores.includes(actual)) falla(`De partida vale «${actual}», que no es ninguna de sus opciones`);
      if (new Set(valores).size < valores.length) falla('Dos de sus opciones tienen el mismo valor');
      return probar(valores, ajuste.leer, ajuste.poner);
    }
    case 'numero': {
      const { minimo, maximo, salto = 1 } = ajuste;
      const actual = ajuste.leer(configuracion);
      if (!(actual >= minimo && actual <= maximo)) {
        falla(`De partida vale ${actual}, fuera de lo que deja elegir (de ${minimo} a ${maximo})`);
      }
      const saltos = Math.floor((maximo - minimo) / salto);
      // Todos si son pocos; si no, repartidos de punta a punta.
      const probados = Math.min(saltos, VALORES - 1);
      const valores = Array.from(
        { length: probados + 1 },
        (_, cual) => minimo + Math.round((cual * saltos) / Math.max(1, probados)) * salto,
      );
      return probar(valores, ajuste.leer, ajuste.poner);
    }
    case 'texto': {
      const texto = ajuste.leer(configuracion);
      const vuelta = ajuste.poner(configuracion, texto);
      if (typeof vuelta === 'object' && vuelta !== null && 'error' in vuelta) {
        falla('No admite el texto que él mismo enseña');
      }
      // Lo que el lector tiene a medio escribir se contesta con una frase, no con una excepción.
      for (const aMedias of ['', '¿', texto.slice(0, Math.ceil(texto.length / 2))]) {
        ajuste.poner(configuracion, aMedias);
      }
      return [];
    }
  }
}
