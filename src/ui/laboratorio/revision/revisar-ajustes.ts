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

export interface ValorProbado<Configuracion> {
  readonly valor: string;
  readonly configuracion: Configuracion;
}

/** Pone los valores que admite un ajuste, o los de los extremos si es un número, y mira que se lean igual. */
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
      const valores = [0, Math.floor(saltos / 2), saltos].map((cuantos) => minimo + cuantos * salto);
      return probar([...new Set(valores)], ajuste.leer, ajuste.poner);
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
