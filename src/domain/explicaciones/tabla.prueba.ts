import { describe, expect, it } from 'vitest';
import { claveDeCelda, comoSeLee, defectosDeTabla, nombreDePapel, papelesDe } from './tabla.ts';
import type { CeldaExplicada, Explicacion, FilaExplicada, TablaExplicada, TablaImpresa } from './tabla.ts';

const explicacion = (con: string): Explicacion => ({
  causa: 'Porque sí.',
  cuando: 'Siempre.',
  casos: [{ cuando: 'Siempre', pasa: 'Lo mismo.', visto: null }],
  relaciones: [{ con, explicacion: 'Van juntas.' }],
  citas: [],
});
const celda = (columna: string, con: string): CeldaExplicada => ({ columna, ...explicacion(con) });
const fila = (
  id: string,
  rotulo: string,
  con: string,
  celdas: readonly CeldaExplicada[] = [{ columna: 'Cuándo', causa: 'Porque toca.' }],
): FilaExplicada => ({ id, rotulo, ...explicacion(con), celdas });

const impresa: TablaImpresa = {
  cabeceras: ['Lenguaje', 'Cuándo'],
  rotulos: ['C, con free', 'Java'],
};
const buena: TablaExplicada = {
  id: 'tab-quien-decide',
  filas: [fila('c', 'C, con `free`', 'java', [celda('Cuándo', 'java')]), fila('java', 'Java', 'c/Cuándo')],
};

const defectos = (...filas: TablaExplicada['filas']): readonly string[] =>
  defectosDeTabla({ ...buena, filas }, impresa);

describe('comoSeLee', () => {
  it('quita las marcas y junta los espacios', () => {
    expect(comoSeLee(' Abrir  `/etc/shadow` con *cuidado* ')).toBe('Abrir /etc/shadow con cuidado');
  });

  it('de un enlace deja su rótulo', () => {
    expect(comoSeLee('La [[tlb|TLB]] llena')).toBe('La TLB llena');
    expect(comoSeLee('La [[tlb]]')).toBe('La');
  });
});

describe('papelesDe', () => {
  it('da cada fila y después sus celdas, con la clave que usan las relaciones', () => {
    expect(papelesDe(buena).map(({ clave }) => clave)).toEqual(['c', 'c/Cuándo', 'java', 'java/Cuándo']);
    expect(papelesDe(buena).map(({ celda: suya }) => suya?.columna ?? null)).toEqual([
      ...[null, 'Cuándo'],
      ...[null, 'Cuándo'],
    ]);
  });

  it('la clave de una celda lleva su cabecera sin marcas', () => {
    expect(claveDeCelda(fila('c', 'C', 'java'), celda('Con `free`', 'java'))).toBe('c/Con free');
  });
});

describe('nombreDePapel', () => {
  const sola = fila('c', '**C**, con `free`', 'java');
  it('es lo impreso, sin la negrita, y con la columna si es de una celda', () => {
    expect(nombreDePapel({ clave: 'c', fila: sola, celda: null })).toBe('C, con `free`');
    expect(nombreDePapel({ clave: 'c/Cuándo', fila: sola, celda: celda('Cuándo', 'java') })).toBe(
      'C, con `free`: Cuándo',
    );
  });

  it('o el nombre que se le haya puesto', () => {
    expect(nombreDePapel({ clave: 'c', fila: { ...sola, nombre: 'El lenguaje C' }, celda: null })).toBe(
      'El lenguaje C',
    );
  });
});

describe('defectosDeTabla', () => {
  it('nada que decir si casa con lo impreso', () => {
    expect(defectosDeTabla(buena, impresa)).toEqual([]);
  });

  it('una fila impresa sin explicar, y otra explicada que ya no está', () => {
    expect(defectos(fila('c', 'C, con `free`', 'rust'), fila('rust', 'Rust', 'c'))).toEqual([
      'la fila «Java» está impresa y no se explica',
      'se explica la fila «Rust», que no está impresa',
    ]);
  });

  it('una columna que no está impresa, o la primera, que ya es la fila', () => {
    expect(
      defectos(
        fila('c', 'C, con `free`', 'java', [
          celda('Cuándo', 'java'),
          celda('Dónde', 'java'),
          celda('Lenguaje', 'java'),
        ]),
        fila('java', 'Java', 'c'),
      ),
    ).toEqual([
      'la fila «C, con free» explica la columna «Dónde», que no está impresa',
      'la fila «C, con free» explica la columna «Lenguaje», que no está impresa',
    ]);
  });

  it('una celda impresa que nadie explica', () => {
    expect(defectos(fila('c', 'C, con `free`', 'java', []), fila('java', 'Java', 'c'))).toEqual([
      'la fila «C, con free» no explica la columna «Cuándo»',
    ]);
  });

  it('una fila sin ningún caso o que no se relaciona con nada, contando sus celdas', () => {
    const pelada = { id: 'java', rotulo: 'Java', causa: 'Porque sí.' };
    const casos = explicacion('c').casos;
    const conFila = (java: FilaExplicada): readonly string[] =>
      defectos(fila('c', 'C, con `free`', 'java'), java);
    expect(conFila({ ...pelada, celdas: [{ columna: 'Cuándo', causa: 'Ya.' }] })).toEqual([
      '«java» no cuenta ningún caso',
      '«java» no se relaciona con nada',
    ]);
    expect(conFila({ ...pelada, celdas: [celda('Cuándo', 'c')] })).toEqual([]);
    expect(
      conFila({
        ...pelada,
        ...(casos === undefined ? {} : { casos }),
        celdas: [{ columna: 'Cuándo', causa: 'Ya.' }],
      }),
    ).toEqual(['«java» no se relaciona con nada']);
  });

  it('una relación con algo que no se explica o consigo misma', () => {
    expect(defectos(fila('c', 'C, con `free`', 'java/Dónde'), fila('java', 'Java', 'java'))).toEqual([
      '«c» se relaciona con «java/Dónde», que no se explica',
      '«java» se relaciona consigo misma',
    ]);
  });

  it('mira también las relaciones de las celdas', () => {
    expect(
      defectos(fila('c', 'C, con `free`', 'java', [celda('Cuándo', 'nada')]), fila('java', 'Java', 'c')),
    ).toEqual(['«c/Cuándo» se relaciona con «nada», que no se explica']);
  });

  it('dos filas con el mismo nombre se dicen una vez', () => {
    expect(
      defectos(
        fila('c', 'C, con `free`', 'java'),
        fila('c', 'C, con `free`', 'java'),
        fila('c', 'Java', 'java'),
      ),
    ).toEqual([
      '«c» está explicada dos veces',
      '«c/Cuándo» está explicada dos veces',
      ...Array.from({ length: 3 }, () => '«c» se relaciona con «java», que no se explica'),
    ]);
  });
});
