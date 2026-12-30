/** Qué tarjetas admiten un cubin o un PTX, y qué versiones de PTX sabe leer cada controlador. */

/** Las tarjetas por su número, sin el punto. La 8.9 es la 89. */
export const TARJETAS = [75, 80, 86, 89, 90] as const;
export type Tarjeta = (typeof TARJETAS)[number];

export const VIRTUALES = ['75', '80', '86', '89', '90', '90a'] as const;
export type Virtual = (typeof VIRTUALES)[number];

/** CUDA 13.0 escribe y lee PTX 9.0, la 13.1, PTX 9.1, y así hasta la 13.5. */
export const ULTIMA_DE_LA_13 = 5;
export const versionDePtx = (cuda: number): string => `9.${cuda}`;
export const versionDeCuda = (cuda: number): string => `13.${cuda}`;

export const conPunto = (tarjeta: Tarjeta): string => (tarjeta / 10).toFixed(1);

const generacion = (numero: number): number => Math.floor(numero / 10);

export type Motivo = 'vale' | 'otra-generacion' | 'mas-nueva' | 'solo-esa';

/** Por qué no vale algo que se compiló para la tarjeta `suya`, dicho de la que hay. */
export function porQueNoVale(motivo: Exclude<Motivo, 'vale'>, suya: string, tarjeta: Tarjeta): string {
  const esta = conPunto(tarjeta);
  switch (motivo) {
    case 'otra-generacion':
      return `una ${esta} es de otra generación`;
    case 'mas-nueva':
      return `pide una ${suya} y esta es una ${esta}`;
    case 'solo-esa':
      return `es solo para la ${suya}`;
  }
}

/** El primer número tiene que ser el mismo, y el segundo de la tarjeta, igual o mayor. */
export function mirarCubin(cubin: Tarjeta, tarjeta: Tarjeta): Motivo {
  if (generacion(cubin) !== generacion(tarjeta)) return 'otra-generacion';
  return tarjeta >= cubin ? 'vale' : 'mas-nueva';
}

/** El PTX vale para su tarjeta y para todas las que van detrás, salvo si acaba en «a». */
export function mirarPtx(virtual: Virtual, tarjeta: Tarjeta): Motivo {
  const suya = Number.parseInt(virtual, 10);
  if (tarjeta < suya) return 'mas-nueva';
  return virtual.endsWith('a') && tarjeta !== suya ? 'solo-esa' : 'vale';
}
