/**
 * Un reconocedor de Earley: dice si unas fichas siguen una gramática cualquiera, sin saber nada de cómo la
 * lee el analizador de L. Es lento y no da mensajes, pero no comparte una línea con lo que comprueba.
 */
import type { Ficha } from '../fichas.ts';
import type { Ebnf, Gramatica, Terminal } from '../gramatica.ts';

type SimboloPlano = { readonly terminal: Terminal } | { readonly regla: string };
type Producciones = ReadonlyMap<string, readonly (readonly SimboloPlano[])[]>;

/** Pasa de EBNF a reglas sin `[ ]`, `{ }` ni `|` por dentro, inventando los nombres que hagan falta. */
function aplanar(gramatica: Gramatica): Producciones {
  const producciones = new Map<string, (readonly SimboloPlano[])[]>();
  let inventadas = 0;
  const nueva = (): string => {
    inventadas += 1;
    return `#${inventadas}`;
  };
  const simbolos = (ebnf: Ebnf): readonly SimboloPlano[] => {
    if (ebnf.tipo === 'ficha') return [{ terminal: ebnf.clase }];
    if (ebnf.tipo === 'regla') return [{ regla: ebnf.nombre }];
    if (ebnf.tipo === 'secuencia') return ebnf.partes.flatMap(simbolos);
    const nombre = nueva();
    if (ebnf.tipo === 'alternativa') producciones.set(nombre, ebnf.opciones.map(simbolos));
    else if (ebnf.tipo === 'opcional') producciones.set(nombre, [[], simbolos(ebnf.dentro)]);
    else producciones.set(nombre, [[], [...simbolos(ebnf.dentro), { regla: nombre }]]);
    return [{ regla: nombre }];
  };
  for (const [nombre, cuerpo] of gramatica) {
    producciones.set(
      nombre,
      cuerpo.tipo === 'alternativa' ? cuerpo.opciones.map(simbolos) : [simbolos(cuerpo)],
    );
  }
  return producciones;
}

interface Estado {
  readonly regla: string;
  readonly opcion: number;
  readonly punto: number;
  readonly origen: number;
}

const vale = ({ clase, lexema }: Ficha, terminal: Terminal): boolean =>
  clase === terminal || (clase === 'nombre' && lexema === terminal);

export function crearReconocedor(gramatica: Gramatica): (regla: string, fichas: readonly Ficha[]) => boolean {
  const producciones = aplanar(gramatica);
  const anulables = new Set<string>();
  for (let antes = -1; antes < anulables.size;) {
    antes = anulables.size;
    for (const [nombre, opciones] of producciones) {
      const seAnula = opciones.some((opcion) => opcion.every((s) => 'regla' in s && anulables.has(s.regla)));
      if (seAnula) anulables.add(nombre);
    }
  }

  return (inicial, fichas) => {
    const leidas = fichas.filter(({ clase }) => clase !== 'fin');
    const columnas = Array.from({ length: leidas.length + 1 }, () => new Map<string, Estado>());
    const poner = (columna: number, estado: Estado): void => {
      const { regla, opcion, punto, origen } = estado;
      const clave = `${regla}/${opcion}/${punto}/${origen}`;
      const donde = columnas[columna];
      if (donde !== undefined && !donde.has(clave)) donde.set(clave, estado);
    };
    const abrir = (columna: number, regla: string): void => {
      const cuantas = producciones.get(regla)?.length ?? 0;
      for (let opcion = 0; opcion < cuantas; opcion += 1)
        poner(columna, { regla, opcion, punto: 0, origen: columna });
    };
    const loQueSigue = ({ regla, opcion, punto }: Estado): SimboloPlano | undefined =>
      producciones.get(regla)?.[opcion]?.[punto];

    abrir(0, inicial);
    for (const [lugar, columna] of columnas.entries()) {
      // Un `Map` se puede recorrer mientras crece: los estados nuevos también se visitan.
      for (const estado of columna.values()) {
        const sigue = loQueSigue(estado);
        const avanzado = { ...estado, punto: estado.punto + 1 };
        if (sigue === undefined) {
          for (const anterior of columnas[estado.origen]?.values() ?? []) {
            const esperaba = loQueSigue(anterior);
            if (esperaba !== undefined && 'regla' in esperaba && esperaba.regla === estado.regla) {
              poner(lugar, { ...anterior, punto: anterior.punto + 1 });
            }
          }
        } else if ('regla' in sigue) {
          abrir(lugar, sigue.regla);
          if (anulables.has(sigue.regla)) poner(lugar, avanzado);
        } else {
          const ficha = leidas[lugar];
          if (ficha !== undefined && vale(ficha, sigue.terminal)) poner(lugar + 1, avanzado);
        }
      }
    }
    const ultima = columnas.at(-1);
    return Array.from(ultima?.values() ?? []).some(
      (estado) => estado.regla === inicial && estado.origen === 0 && loQueSigue(estado) === undefined,
    );
  };
}
