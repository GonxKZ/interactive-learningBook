// Un primer intento, con lo justo para ejecutar `muestra.l`.
import { readFileSync } from 'node:fs';
import type { Expresion, Funcion, Sentencia } from './arbol.ts';
import { leer } from './leer.ts';

type Nativa = (valor: Valor) => void;
type Clausura = { codigo: Funcion; entorno: Entorno };
type Valor = bigint | number | boolean | string | Nativa | Clausura;

// region: entornos
type Entorno = {
  nombres: Map<string, Valor>;
  fuera: Entorno | null;
};

function busca(nombre: string, entorno: Entorno): Valor {
  let aqui: Entorno | null = entorno;
  while (aqui !== null) {
    const valor = aqui.nombres.get(nombre);
    if (valor !== undefined) return valor;
    aqui = aqui.fuera;
  }
  throw new Error(`nadie ha declarado ${nombre}`);
}
// endregion

function evaluar(e: Expresion, entorno: Entorno): Valor {
  if (e.clase === 'literal') return e.valor;
  if (e.clase === 'nombre') return busca(e.nombre, entorno);
  if (e.clase === 'funcion') return { codigo: e, entorno };
  throw new Error(`este intérprete todavía no sabe qué es ${e.clase}`);
}

// region: bloque
function bloque(sentencias: Sentencia[], fuera: Entorno): void {
  const entorno: Entorno = { nombres: new Map(), fuera };
  for (const s of sentencias) {
    if (s.clase === 'declara')
      entorno.nombres.set(s.nombre, evaluar(s.valor, entorno));
    if (s.clase === 'expresion') llamada(s.expresion, entorno);
  }
}
// endregion

function llamada(e: Expresion, entorno: Entorno): void {
  if (e.clase !== 'llamada') return;
  const quien = evaluar(e.funcion, entorno);
  const [uno] = e.argumentos.map((a) => evaluar(a, entorno));
  if (typeof quien === 'function') quien(uno ?? false);
  else if (typeof quien === 'object')
    bloque(quien.codigo.cuerpo, quien.entorno);
}

const fuera: Entorno = { nombres: new Map(), fuera: null };
fuera.nombres.set('escribe', (valor) => console.log(valor));
for (const { nombre, valor } of leer(readFileSync('muestra.l', 'utf8')))
  fuera.nombres.set(nombre, evaluar(valor, fuera));
const principal = busca('principal', fuera);
if (typeof principal === 'object')
  bloque(principal.codigo.cuerpo, principal.entorno);
