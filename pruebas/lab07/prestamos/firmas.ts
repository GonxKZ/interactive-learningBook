/**
 * Programas al azar en los que lo difícil es la firma: tiempos de vida escritos, callados, repetidos o sin declarar, y
 * un cuerpo que devuelve, guarda o entrega lo que ha recibido. En los de `generar.ts` casi no salen esos errores.
 */
import { azarDe } from './generar.ts';

export const PRELUDIO_DE_FIRMAS = `struct R<'a> { r: &'a i32 }
fn pide(r: &'static i32) {}
fn guarda<'a>(v: &mut Vec<&'a i32>, r: &'a i32) { v.push(r); }
fn uno<'a, 'b>(a: &'a i32, b: &'b i32) -> &'a i32 { a }
fn lleva<'a>(r: R<'a>) -> &'a i32 { r.r }
`;

const TIPOS = [
  '&i32',
  '&i32',
  "&'a i32",
  "&'a i32",
  "&'b i32",
  "&'static i32",
  'R',
  "R<'a>",
  "&'b R<'a>",
  '&R',
  '&mut Vec<&i32>',
  "&mut Vec<&'a i32>",
  'i32',
];
const RESULTADOS = ['', '&i32', '&i32', "&'a i32", "&'a i32", "&'b i32", "&'static i32", 'R', "R<'a>"];
const ESTRUCTURAS = [
  'struct Q { r: &i32 }',
  "struct Q<'a> { r: &'b i32 }",
  "struct Q<'a, 'b> { r: &'a i32, q: &'b i32 }",
  'struct Q { r: R }',
];

export function firmaAlAzar(semilla: number): string {
  const azar = azarDe(semilla);
  const elegir = (cosas: readonly string[]): string => cosas[Math.floor(azar() * cosas.length)] ?? '';
  const parametros = Array.from({ length: Math.floor(azar() * 4) }, (_, lugar) => ({
    nombre: `p${lugar}`,
    cambia: azar() < 0.3,
    tipo: elegir(TIPOS),
  }));
  const devuelve = elegir(RESULTADOS);
  // Casi siempre se declara lo que se usa.
  const usados = [...parametros.map(({ tipo }) => tipo), devuelve].join(' ');
  const declarados = ["'a", "'b"].filter((region) => usados.includes(region) && azar() < 0.95);

  const locales: string[] = [];
  const vectores = parametros.filter(({ tipo }) => tipo.includes('Vec'));
  const referencia = (): string => {
    const opciones = [
      ...parametros.flatMap(({ nombre, tipo }) => {
        if (tipo.includes('Vec') || tipo === 'i32') return [];
        return tipo.includes('R') ? [`${nombre}.r`, `${nombre}.r`] : [nombre, nombre];
      }),
      ...locales,
      '&1',
    ];
    return azar() < 0.05 ? '&n' : elegir(opciones);
  };
  const lineas = ['let n = 1;'];
  const cuantas = Math.floor(azar() * 4);
  for (let lugar = 0; lugar < cuantas; lugar++) {
    const suerte = azar();
    const cambia = parametros.find(({ tipo, cambia: puede }) => puede && /^&(?:'\w+ )?i32$/u.test(tipo));
    const vector = vectores[0];
    if (suerte < 0.15) lineas.push(`pide(${referencia()});`);
    else if (suerte < 0.4 && vector !== undefined) lineas.push(`guarda(${vector.nombre}, ${referencia()});`);
    else if (suerte < 0.55 && cambia !== undefined) lineas.push(`${cambia.nombre} = ${referencia()};`);
    else {
      const valor = [
        () => referencia(),
        () => `uno(${referencia()}, ${referencia()})`,
        () => `lleva(R { r: ${referencia()} })`,
      ][Math.floor(azar() * 3)];
      lineas.push(`let x${lugar} = ${valor?.() ?? '&1'};`);
      locales.push(`x${lugar}`);
    }
  }
  if (devuelve.includes('R')) lineas.push(`R { r: ${referencia()} }`);
  else if (devuelve !== '') lineas.push(referencia());
  const lista = declarados.length === 0 ? '' : `<${declarados.join(', ')}>`;
  const escritos = parametros.map(({ nombre, cambia, tipo }) => `${cambia ? 'mut ' : ''}${nombre}: ${tipo}`);
  const otra = azar() < 0.1 ? `\n${elegir(ESTRUCTURAS)}` : '';
  return `${PRELUDIO_DE_FIRMAS}fn f${lista}(${escritos.join(', ')})${devuelve === '' ? '' : ` -> ${devuelve}`} {\n${lineas.join('\n')}\n}${otra}\n`;
}
