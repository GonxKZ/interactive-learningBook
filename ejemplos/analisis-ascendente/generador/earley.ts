// node earley.ts gramatica.y 'fichas' …
// El método de Earley, que no necesita tabla y acepta cualquier gramática.
import { Conjuntos } from './conjuntos.ts';
import { leeGramatica, type Regla } from './gramatica.ts';

const [archivo = '', ...frases] = process.argv.slice(2);
const gramatica = leeGramatica(archivo);
const { vacias } = new Conjuntos(gramatica);
const reglasDe = Map.groupBy(gramatica.reglas, (r) => r.de);

// region: earley
/** Una regla a medias, y por qué ficha iba el texto cuando empezó. */
type Elemento = { regla: Regla; punto: number; desde: number };

function reconoce(entrada: string[]) {
  const listas = [...entrada, ''].map(() => new Map<string, Elemento>());
  let miradas = 0;
  const pon = (en: number, regla: Regla, punto: number, desde: number) => {
    miradas += 1;
    const quien = `${regla.numero}.${punto}.${desde}`;
    if (!listas[en]?.has(quien))
      listas[en]?.set(quien, { regla, punto, desde });
  };
  for (const inicio of reglasDe.get("S'") ?? []) pon(0, inicio, 0, 0);
  listas.forEach((lista, aqui) => {
    for (const { regla, punto, desde } of lista.values()) {
      const parte = regla.partes[punto];
      if (parte === undefined) {
        // Regla entera. Avanzan las que la esperaban donde empezó.
        for (const otra of listas[desde]?.values() ?? [])
          if (otra.regla.partes[otra.punto] === regla.de)
            pon(aqui, otra.regla, otra.punto + 1, otra.desde);
      } else if (reglasDe.has(parte)) {
        for (const nueva of reglasDe.get(parte) ?? [])
          pon(aqui, nueva, 0, aqui);
        if (vacias.has(parte)) pon(aqui, regla, punto + 1, desde);
      } else if (parte === entrada[aqui])
        pon(aqui + 1, regla, punto + 1, desde);
    }
  });
  return { vale: listas.at(-1)?.has('0.1.0') ?? false, miradas };
}
// endregion

const ficha = new Set(gramatica.reglas.flatMap((r) => r.partes));
const pon = (f: string) => (ficha.has(`'${f}'`) ? `'${f}'` : f);
for (const frase of frases) {
  // `a*20` son veinte aes
  const fichas = frase.split(' ').flatMap((trozo) => {
    const [que = '', veces = '1'] = trozo.split(/(?<=.)\*(?=\d)/);
    return Array<string>(Number(veces)).fill(pon(que));
  });
  const { vale, miradas } = reconoce(fichas);
  const corta = frase.length > 24 ? `${frase.slice(0, 21)}…` : frase;
  console.log(
    `${corta.padEnd(24)}${String(fichas.length).padStart(4)} fichas  ` +
      `${vale ? 'sí' : 'no'}  ${String(miradas).padStart(8)} apuntes`,
  );
}
