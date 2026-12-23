// Programas de L al azar. Siempre salen bien escritos, y están llenos de
// lo que más confunde: números enormes, `nan`, ceros y funciones que
// cambian una variable de fuera.
export type Azar = (cuantos: number) => number;

/** Con la misma semilla, los mismos números. */
export function azarDe(semilla: number): Azar {
  let estado = semilla;
  return (cuantos) => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    return Math.floor((estado / 2 ** 32) * cuantos);
  };
}

export function programaAlAzar(azar: Azar): string {
  const uno = (...cosas: string[]): string =>
    cosas[azar(cosas.length)] ?? '';
  let nombres = 0;

  function ent(hondo: number, vueltas: string[]): string {
    const sueltos = ['0', '1', '7', '-3', '4611686018427387904', 'n'];
    if (hondo === 0) return uno(...sueltos, ...vueltas);
    const a = ent(hondo - 1, vueltas);
    const b = ent(hondo - 1, vueltas);
    const cuenta = `(${a} ${uno('+', '-', '*', '/', '%')} ${b})`;
    return uno(cuenta, cuenta, `suma(${a})`, `ent(${num(hondo - 1)})`);
  }
  function num(hondo: number): string {
    if (hondo === 0) return uno('0.5', '-2.0', '0.0', '1.0e300', 'x');
    const a = num(hondo - 1);
    const b = num(hondo - 1);
    return uno(`(${a} ${uno('+', '-', '*', '/')} ${b})`, `raiz(${a})`);
  }
  function bool(hondo: number, vueltas: string[]): string {
    const signo = uno('<', '<=', '>', '>=', '==', '!=');
    const conEnt = `${ent(1, vueltas)} ${signo} ${ent(1, vueltas)}`;
    const conNum = `${num(1)} ${signo} ${num(1)}`;
    if (hondo === 0) return `(${uno(conEnt, conNum, conNum)})`;
    const a = bool(hondo - 1, vueltas);
    const b = bool(hondo - 1, vueltas);
    return uno(`(${a} y ${b})`, `(${a} o ${b})`, `(no ${a})`);
  }
  function sentencias(hondo: number, vueltas: string[]): string {
    const todas = Array.from({ length: 1 + azar(4) }, () =>
      sentencia(hondo, vueltas),
    );
    return todas.join('\n');
  }
  function sentencia(hondo: number, vueltas: string[]): string {
    const cual = azar(hondo > 0 ? 7 : 4);
    if (cual === 0) return `n = ${ent(2, vueltas)};`;
    if (cual === 1) return `x = ${num(2)};`;
    if (cual === 2) return `escribe(texto(${ent(1, vueltas)}));`;
    if (cual === 3) return `escribe(texto(${bool(1, vueltas)}));`;
    const dentro = sentencias(hondo - 1, vueltas);
    if (cual === 4) return `si ${bool(1, vueltas)} {\n${dentro}\n}`;
    if (cual === 5)
      return `si ${bool(0, vueltas)} {\n${dentro}\n} sino {\nx = 1.5;\n}`;
    const i = `i${(nombres += 1)}`;
    const cuerpo = sentencias(hondo - 1, [...vueltas, i]);
    return `para ${i} en 0..${uno('2', '4', ...vueltas)} {\n${cuerpo}\n}`;
  }

  return conMargen(`fn principal() {
var n = 1;
var x = 0.5;
sea suma = fn(a: Ent) -> Ent { n = n + a; devuelve n; };
${sentencias(azar(4), [])}
escribe(texto(n) ++ " " ++ texto(x));
}`);
}

function conMargen(fuente: string): string {
  let hondo = 0;
  const lineas = fuente.split('\n').map((linea) => {
    if (linea.startsWith('}')) hondo -= 1;
    const puesta = '    '.repeat(hondo) + linea;
    if (linea.endsWith('{')) hondo += 1;
    return puesta;
  });
  return `${lineas.join('\n')}\n`;
}
