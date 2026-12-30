/** Lee un tipo como `pair<variant<bool, optional<bool>>, Palo>`. Los `std::` sobran, y se pueden poner. */
import { cifrasDe, ENORMES, logaritmo, SUELTOS } from './tipos.ts';
import type { Tipo } from './tipos.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';

class NoSeEntiende extends Error {}

const CONOCIDOS = [...Object.keys(SUELTOS), ...Object.keys(ENORMES)];

function partir(texto: string): readonly string[] {
  const limpio = texto.replaceAll('std::', '');
  const raro = /[^\w\s<>(),]/u.exec(limpio);
  if (raro !== null) throw new NoSeEntiende(`No sé leer ${citarCodigo(raro[0])}.`);
  return limpio.match(/\w+|[<>(),]/gu) ?? [];
}

class Lector {
  private readonly simbolos: readonly string[];
  private en = 0;

  constructor(simbolos: readonly string[]) {
    this.simbolos = simbolos;
  }

  mirar(): string | undefined {
    return this.simbolos[this.en];
  }

  private si(simbolo: string): boolean {
    if (this.mirar() !== simbolo) return false;
    this.en += 1;
    return true;
  }

  private pedir(simbolo: string): void {
    if (!this.si(simbolo)) throw new NoSeEntiende(`Falta \`${simbolo}\`.`);
  }

  tipo(): Tipo {
    const nombre = this.mirar();
    if (nombre === undefined || !/^\w/u.test(nombre)) throw new NoSeEntiende('Falta un tipo.');
    this.en += 1;
    switch (nombre) {
      case 'optional': {
        const [de, ...sobran] = this.lista();
        if (de === undefined || sobran.length > 0) throw new NoSeEntiende('`optional` lleva un solo tipo.');
        return { clase: 'opcional', de };
      }
      case 'pair':
      case 'tuple': {
        const partes = this.lista();
        if (nombre === 'pair' && partes.length !== 2) throw new NoSeEntiende('`pair` lleva dos tipos.');
        return { clase: 'producto', nombre, partes };
      }
      case 'variant':
        return { clase: 'suma', partes: this.lista() };
      case 'function': {
        this.pedir('<');
        const a = this.tipo();
        this.pedir('(');
        const de = this.tipo();
        this.pedir(')');
        this.pedir('>');
        return { clase: 'funcion', de, a };
      }
      default:
        if (CONOCIDOS.includes(nombre)) return { clase: 'suelto', nombre };
        throw new NoSeEntiende(`No sé cuántos valores tiene \`${nombre}\`.`);
    }
  }

  private lista(): readonly Tipo[] {
    this.pedir('<');
    const tipos = [this.tipo()];
    while (this.si(',')) tipos.push(this.tipo());
    this.pedir('>');
    return tipos;
  }
}

/** Las cifras que caben en un renglón de un teléfono. */
const CIFRAS = 30;
/** Con más entradas no se puede decir qué da la función con cada una. El medio es por el redondeo. */
const ENTRADAS = Math.log10(64.5);

function demasiadas(tipo: Tipo): boolean {
  switch (tipo.clase) {
    case 'suelto':
      return false;
    case 'producto':
    case 'suma':
      return tipo.partes.some(demasiadas);
    case 'opcional':
      return demasiadas(tipo.de);
    case 'funcion':
      return demasiadas(tipo.de) || demasiadas(tipo.a) || logaritmo(tipo.de) > ENTRADAS;
  }
}

function leerEntero(texto: string): Tipo {
  const simbolos = partir(texto);
  if (simbolos.length === 0) throw new NoSeEntiende('Escribe un tipo, como `optional<bool>`.');
  const lector = new Lector(simbolos);
  const tipo = lector.tipo();
  const sobra = lector.mirar();
  if (sobra !== undefined) throw new NoSeEntiende(`Sobra \`${sobra}\`.`);
  if (demasiadas(tipo)) throw new NoSeEntiende('Esa función tiene demasiadas entradas para contarlas aquí.');
  if (cifrasDe(tipo) > CIFRAS) {
    throw new NoSeEntiende(
      'Tiene tantos valores que el número no cabe aquí. Prueba con un tipo más pequeño.',
    );
  }
  return tipo;
}

export function leer(texto: string): { readonly tipo: Tipo } | { readonly error: string } {
  try {
    return { tipo: leerEntero(texto) };
  } catch (error) {
    if (error instanceof NoSeEntiende) return { error: error.message };
    throw error;
  }
}
