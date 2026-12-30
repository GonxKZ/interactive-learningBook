// De la representación intermedia de L a x86-64: baldosas y barrido lineal.
import { readFileSync } from 'node:fs';
import { barrido, intervalosDe } from './barrido.ts';
import { esVariable, leer, type Instruccion } from './ir.ts';
import { lineasDe } from './vivos.ts';

/** Los seis primeros están en el orden en que llegan los argumentos. */
const REGISTROS = ['rdi', 'rsi', 'rdx', 'rcx', 'r8', 'r9', 'r10', 'r11'];

const [archivo = '', cuantos = '8'] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));

const leidos = funcion.bloques.flatMap(({ instrucciones }) =>
  instrucciones.flatMap(({ operandos }) => operandos),
);

// region: anida
/** Si solo el salto lee la comparación de justo encima, se la lleva. */
function anida(instrucciones: Instruccion[]): Instruccion[] {
  const compara = instrucciones.at(-2);
  const salto = instrucciones.at(-1);
  if (salto?.operacion !== 'si' || compara?.operacion !== 'menor_e')
    return instrucciones;
  if (compara.destino !== salto.operandos[0]) return instrucciones;
  const veces = leidos.filter((leido) => leido === compara.destino);
  if (veces.length > 1) return instrucciones;
  const junta = {
    destino: null,
    operacion: 'si_menor',
    operandos: compara.operandos,
    sigue: salto.sigue,
  };
  return [...instrucciones.slice(0, -2), junta];
}
// endregion

const bloques = funcion.bloques.map(({ nombre, instrucciones }) => ({
  nombre,
  instrucciones: anida(instrucciones),
}));
const conJuntas = { ...funcion, bloques };
const sitios = barrido(intervalosDe(conJuntas, true), Number(cuantos));

/** Dónde está un operando: un número, un registro o la pila. */
const enLaPila: string[] = [];
function sitio(operando: string): string {
  if (!esVariable(operando)) return `$${operando}`;
  const suyo = sitios.get(operando) ?? 0;
  if (suyo !== 'pila') return `%${REGISTROS[suyo]}`;
  if (!enLaPila.includes(operando)) enLaPila.push(operando);
  return `${-8 * (enLaPila.indexOf(operando) + 1)}(%rsp)`;
}

const lineas: string[] = [];
const pon = (linea: string): void => {
  lineas.push(`\t${linea}`);
};
/** De memoria a memoria no hay `movq`: se pasa por `%rax`. */
function mueve(de: string, a: string): void {
  if (de === a) return;
  if (!de.endsWith(')') || !a.endsWith(')'))
    return pon(`movq ${de}, ${a}`);
  pon(`movq ${de}, %rax`);
  pon(`movq %rax, ${a}`);
}

// region: cuenta
/** `d = a + b` en dos pasos, porque `addq` escribe encima de `d`. */
function cuenta(hace: string, a: string, b: string, d: string): void {
  // Da igual el orden, salvo al restar. Así `d` es el primero si puede.
  if (d === b && hace !== 'subq') [a, b] = [b, a];
  // Por `%rax` si `d` está en la pila o si es lo que hay que restar.
  const directo = d.startsWith('%') && (d !== b || a === b);
  const donde = directo ? d : '%rax';
  mueve(a, donde);
  pon(`${hace} ${b}, ${donde}`);
  pon('jo .Lno_cabe');
  mueve(donde, d);
}
// endregion

const CUENTAS: Record<string, string> = {
  suma_e: 'addq',
  resta_e: 'subq',
  mul_e: 'imulq',
};

function traduce(i: Instruccion, debajo: string): void {
  const [a = '', b = ''] = i.operandos.map(sitio);
  const d = i.destino === null ? '' : sitio(i.destino);
  const [cierto = '', falso = ''] = i.sigue.map((s) => `.L${s}`);
  const hace = CUENTAS[i.operacion];
  if (hace !== undefined) return cuenta(hace, a, b, d);
  if (i.operacion === 'copia') return mueve(a, d);
  if (i.operacion === 'gasta') {
    pon('cmpq $0, l_presupuesto(%rip)');
    pon('je .Lagotado');
    return pon('subq $1, l_presupuesto(%rip)');
  }
  if (i.operacion === 'si_menor') {
    const donde = a.startsWith('%') ? a : '%rax';
    mueve(a, donde);
    pon(`cmpq ${b}, ${donde}`);
    if (cierto === debajo) return pon(`jge ${falso}`);
    pon(`jl ${cierto}`);
    if (falso !== debajo) pon(`jmp ${falso}`);
    return;
  }
  if (i.operacion === 'salta') {
    if (cierto !== debajo) pon(`jmp ${cierto}`);
    return;
  }
  if (i.operacion !== 'devuelve')
    throw new Error(`no sé traducir ${i.operacion}`);
  mueve(a, '%rax');
  pon('ret');
}

// Un parámetro que nadie va a leer no se copia: pisaría el de otro.
const alEntrar = lineasDe(conJuntas)[0]?.antes ?? new Set();
for (const [lugar, parametro] of funcion.parametros.entries())
  if (alEntrar.has(parametro))
    mueve(`%${REGISTROS[lugar]}`, sitio(parametro));
for (const [lugar, { nombre, instrucciones }] of bloques.entries()) {
  if (lugar > 0) lineas.push(`.L${nombre}:`);
  const debajo = `.L${bloques[lugar + 1]?.nombre ?? ''}`;
  for (const i of instrucciones) traduce(i, debajo);
}
const FALLOS = [
  ['.Lno_cabe', 'l_no_cabe'],
  ['.Lagotado', 'l_agotado'],
] as const;
for (const [etiqueta, funcionDeC] of FALLOS)
  if (lineas.some((linea) => linea.endsWith(etiqueta)))
    lineas.push(
      `${etiqueta}:`,
      '\tsubq $8, %rsp',
      `\tcall ${funcionDeC}`,
    );

console.log(`\t.globl ${funcion.nombre}\n${funcion.nombre}:`);
console.log(lineas.join('\n'));
