/** La escala del perfil: qué hondura le toca a un tamaño y cómo se escribe. Sin nada detrás, para que cargue al instante. */

/** Lo más grande y lo más pequeño que se dibuja, de lado a lado, en metros. */
export const TECHO = 10;
export const FONDO = 5e-9;

/** De 0, arriba, a 1, en el fondo. Bajar un dedo es siempre dividir por lo mismo. */
export function hondura(metros: number): number {
  const arriba = Math.log10(TECHO);
  return (arriba - Math.log10(metros)) / (arriba - Math.log10(FONDO));
}

const UNIDADES = [
  { desde: 1, mide: 1, nombre: 'm' },
  { desde: 1e-2, mide: 1e-2, nombre: 'cm' },
  { desde: 1e-3, mide: 1e-3, nombre: 'mm' },
  { desde: 1e-6, mide: 1e-6, nombre: 'µm' },
] as const;
const NANOMETROS = { mide: 1e-9, nombre: 'nm' } as const;

/** Un tamaño con dos cifras y su unidad, como se escribe en español: «1,3 µm». */
export function medida(metros: number): string {
  const { mide, nombre } = UNIDADES.find(({ desde }) => metros >= desde * 0.9995) ?? NANOMETROS;
  const valor = metros / mide;
  const cifras = valor.toFixed(valor >= 9.95 ? 0 : 1);
  return `${cifras.replace('.', ',').replace(/,0$/u, '')} ${nombre}`;
}
