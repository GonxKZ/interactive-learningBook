/** Programas pequeños al azar con la clase `T` y las funciones de la mesa, para contrastarlos con los compiladores. */
import type { Ejecucion } from '#dominio/laboratorios/lab05/comun/programa.ts';
import { Dados } from './dados.ts';

interface Nombre {
  readonly nombre: string;
  readonly tipo: 'T' | 'const T' | 'T&' | 'const T&' | 'T&&' | 'int' | 'bool';
}

const AUTOS = ['auto', 'const auto', 'auto&', 'const auto&', 'auto&&', 'decltype(auto)'] as const;

/** Un programa de unas pocas líneas. Casi todo compila; lo que no, falla por una ligadura o por un `const`. */
export function escribirPrograma(semilla: number): string {
  const dados = new Dados(semilla);
  const nombres: Nombre[] = [];
  const deT = () => nombres.filter(({ tipo }) => tipo.includes('T'));
  const deInt = () => nombres.filter(({ tipo }) => tipo === 'int');

  const entero = (hondo: number): string => {
    const formas = [
      () => String(dados.entero(1, 9)),
      () => (deInt().length > 0 ? dados.uno(deInt()).nombre : '6'),
      () => (deT().length > 0 ? `${dados.uno(deT()).nombre}.n` : '7'),
      ...(hondo > 0
        ? [
            () => `mirar(${objeto(hondo - 1)})`,
            () => `gastar(${objeto(hondo - 1)})`,
            () => `guardar(${objeto(hondo - 1)})`,
            () => `${postfijo(objeto(hondo - 1))}.n`,
            () => `${dados.entero(1, 9)} + ${entero(hondo - 1)}`,
          ]
        : []),
    ];
    return dados.uno(formas)();
  };
  /** Un nombre o una llamada pueden llevar un punto detrás; lo demás, entre paréntesis. */
  const postfijo = (texto: string): string =>
    /^[\w:<&>]+(?:\([^()]*\))?$/u.test(texto) ? texto : `(${texto})`;
  const objeto = (hondo: number): string => {
    const nombre = (): string => (deT().length > 0 ? dados.uno(deT()).nombre : 'crear()');
    const formas = [
      nombre,
      nombre,
      () => dados.uno(['crear()', 'nueva()', 'conMove()']),
      ...(hondo > 0
        ? [
            () => `vuelta(${objeto(hondo - 1)})`,
            () => `laMisma(${objeto(hondo - 1)})`,
            () => `laMisma(${entero(hondo - 1)})`,
            () => `static_cast<${dados.uno(['T&&', 'const T&'])}>(${entero(hondo - 1)})`,
            () => `(const T&)${postfijo(entero(hondo - 1))}`,
            () => `T(${entero(hondo - 1)})`,
            () => `T(${objeto(hondo - 1)})`,
            () => `std::move(${objeto(hondo - 1)})`,
            () => `std::move(${nombre()})`,
            () => `static_cast<${dados.uno(['T&&', 'const T&', 'T'])}>(${objeto(hondo - 1)})`,
            () => `(${dados.uno(['true', 'false'])} ? ${objeto(hondo - 1)} : ${objeto(hondo - 1)})`,
            () => `(${objeto(hondo - 1)}, ${objeto(hondo - 1)})`,
            () => `(${nombre()} = ${objeto(hondo - 1)})`,
          ]
        : []),
    ];
    return dados.uno(formas)();
  };

  const lineas: string[] = [];
  const cuantas = dados.entero(1, 4);
  for (let numero = 0; numero < cuantas; numero += 1) {
    const nombre = 'abcdefgh'[nombres.length] ?? 'z';
    if (dados.sale(75)) {
      const tipo = dados.uno([
        'T',
        'T',
        'T',
        'const T',
        'T&',
        'const T&',
        'const T&',
        'T&&',
        'T&&',
        'int',
      ] as const);
      const deInt = tipo === 'int' || dados.sale(6);
      const valor = deInt ? entero(2) : objeto(2);
      const llaves = dados.sale(12);
      const conIgual = dados.sale(80) || (!llaves && (valor.startsWith('T(') || valor.includes(',')));
      const escrito = llaves ? `{${valor}}` : conIgual ? valor : `(${valor})`;
      // Con llaves, `auto` se lee de otra manera ([dcl.type.auto.deduct] ¶4).
      const auto = !llaves && dados.sale(20) ? dados.uno(AUTOS) : null;
      lineas.push(`${auto ?? tipo} ${nombre}${conIgual ? ' = ' : ''}${escrito};`);
      nombres.push({ nombre, tipo: auto === null ? tipo : deInt ? 'int' : 'T' });
    } else {
      lineas.push(
        `${dados.sale(75) ? objeto(2) : `${nombres.length > 0 ? 'mirar' : 'guardar'}(${objeto(2)})`};`,
      );
    }
  }
  return lineas.join('\n');
}

/** Lo que cuenta la mesa, con las palabras del testigo. Los `int` no llevan testigo. */
export function relato({ sucesos, numeros }: Ejecucion): readonly string[] {
  const numeroDe = new Map<number, number>();
  const suyo = (objeto: number | null): string => String(numeroDe.get(objeto ?? 0));
  const lineas: string[] = [];
  let ultima = false;
  for (const suceso of sucesos) {
    if (suceso.clase === 'muere' && suceso.porque === 'bloque' && !ultima) {
      ultima = true;
      for (const [nombre, valor] of numeros) if (valor !== null) lineas.push(`${nombre} vale ${valor}`);
    }
    if (suceso.clase === 'nace' && suceso.objeto.tipo === 'T') {
      numeroDe.set(suceso.objeto.numero, numeroDe.size + 1);
      const numero = suyo(suceso.objeto.numero);
      if (suceso.como === 'valor') lineas.push(`nace ${numero} con ${suceso.valor}`);
      else lineas.push(`${suceso.como === 'copia' ? 'copia' : 'mueve'} ${numero} de ${suyo(suceso.desde)}`);
    } else if (suceso.clase === 'asigna' && suceso.desde !== null) {
      const como = suceso.como === 'copia' ? 'copia' : 'mueve';
      lineas.push(`asigna ${como} ${suyo(suceso.objeto)} de ${suyo(suceso.desde)}`);
    } else if (suceso.clase === 'muere' && numeroDe.has(suceso.objeto))
      lineas.push(`muere ${suyo(suceso.objeto)}`);
  }
  if (!ultima)
    for (const [nombre, valor] of numeros) if (valor !== null) lineas.push(`${nombre} vale ${valor}`);
  return lineas;
}
