/**
 * Jerarquías genéricas al azar, con semilla. No se cuida que estén bien escritas: `javac` rechaza las que
 * no lo están, y el contraste solo mira las que compila.
 */
import { clase, INT, variable, VOID } from '#dominio/laboratorios/lab06/comun/genericos-java.ts';
import type {
  ClaseGenerica,
  MetodoGenerico,
  TipoGenerico,
  Variable,
} from '#dominio/laboratorios/lab06/comun/genericos-java.ts';
import { azar } from '../../llamar-sin-saber-a-quien/casos.ts';

export const SEMILLA = 1998;
export const PROGRAMAS = 3_000;

const numero = azar(SEMILLA);
const elegir = <Uno>(unos: readonly [Uno, ...Uno[]]): Uno => unos[numero(unos.length)] ?? unos[0];
const quizas = (deCada: number): boolean => numero(deCada) === 0;

const COTAS = [null, null, clase('Comparable', variable('T')), clase('Integer'), clase('String')] as const;

/** Un argumento que, casi siempre, respeta la cota. */
function argumentoPara({ cota }: Variable, mias: readonly Variable[]): TipoGenerico {
  const [mia] = mias;
  if (mia !== undefined && quizas(2)) return variable(mia.nombre);
  if (cota !== null && 'clase' in cota && cota.clase !== 'Comparable') return clase(cota.clase);
  return elegir([clase('String'), clase('Integer')]);
}

const usar = ({ nombre, variables }: ClaseGenerica, mias: readonly Variable[]): TipoGenerico =>
  clase(nombre, ...variables.map((una) => argumentoPara(una, mias)));

function metodosAlAzar(mias: readonly Variable[], esInterfaz: boolean): readonly MetodoGenerico[] {
  const [mia] = mias;
  const tipo = (): TipoGenerico =>
    mia !== undefined && !quizas(3)
      ? variable(mia.nombre)
      : elegir([clase('String'), clase('Integer'), clase('Object')]);
  const posibles: readonly MetodoGenerico[] = [
    { nombre: 'poner', parametros: [tipo()], devuelve: VOID, abstracto: false },
    { nombre: 'dame', parametros: [], devuelve: tipo(), abstracto: false },
    { nombre: 'comparar', parametros: [tipo(), tipo()], devuelve: INT, abstracto: false },
  ];
  return posibles
    .filter(() => !quizas(2))
    .map((metodo) => ({ ...metodo, abstracto: esInterfaz || quizas(4) }));
}

function programaAlAzar(): readonly ClaseGenerica[] {
  const clases: ClaseGenerica[] = [];
  const cuantas = 2 + numero(4);
  for (let cual = 0; cual < cuantas; cual += 1) {
    const esInterfaz = quizas(3);
    const variables = quizas(2) ? [{ nombre: 'T', cota: elegir(COTAS) }] : [];
    const [padre, ...otros] = clases.filter((una) => !una.esInterfaz && !quizas(3)).toReversed();
    clases.push({
      nombre: `C${cual}`,
      esInterfaz,
      variables,
      padre:
        esInterfaz || padre === undefined ? null : usar(quizas(3) ? (otros[0] ?? padre) : padre, variables),
      interfaces: clases.filter((una) => una.esInterfaz && quizas(2)).map((una) => usar(una, variables)),
      metodos: metodosAlAzar(variables, esInterfaz),
    });
  }
  return clases;
}

export const CASOS: readonly (readonly ClaseGenerica[])[] = Array.from({ length: PROGRAMAS }, programaAlAzar);
