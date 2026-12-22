/** El nombre de lo que se ha tocado, escrito al lado, con lo que es. Los textos vienen en la página (`nombres.ts`). */
const SEPARA = 18;
const ORILLA = 16;

function leerNombres(): ReadonlyMap<string, readonly [nombre: string, queEs: string]> {
  const crudo: unknown = JSON.parse(document.querySelector('[data-nombres]')?.textContent ?? '{}');
  if (typeof crudo !== 'object' || crudo === null) return new Map();
  return new Map(
    Object.entries(crudo).flatMap(([pieza, dicho]: [string, unknown]) =>
      typeof dicho === 'object' &&
      dicho !== null &&
      'nombre' in dicho &&
      'queEs' in dicho &&
      typeof dicho.nombre === 'string' &&
      typeof dicho.queEs === 'string'
        ? [[pieza, [dicho.nombre, dicho.queEs] as const] as const]
        : [],
    ),
  );
}

export class Rotulo {
  private readonly aire: HTMLElement;
  private nombres: ReturnType<typeof leerNombres> | null = null;
  private puesto: HTMLElement | null = null;

  constructor(aire: HTMLElement) {
    this.aire = aire;
  }

  poner(pieza: string, x: number, y: number): void {
    this.quitar();
    this.nombres ??= leerNombres();
    const dicho = this.nombres.get(pieza);
    if (dicho === undefined) return;
    const [nombre, queEs] = dicho;
    const papel = document.createElement('p');
    papel.className = 'rotulo';
    papel.setAttribute('role', 'status');
    const titulo = document.createElement('b');
    titulo.textContent = nombre;
    papel.append(titulo, queEs);
    this.aire.append(papel);
    this.puesto = papel;
    // Hacia el lado en el que hay más sitio, y siempre entero.
    const { width, height } = papel.getBoundingClientRect();
    const alLado = x < innerWidth / 2 ? x + SEPARA : x - SEPARA - width;
    papel.style.left = `${Math.min(innerWidth - ORILLA - width, Math.max(ORILLA, alLado))}px`;
    papel.style.top = `${Math.min(innerHeight - ORILLA - height, Math.max(ORILLA, y - height - SEPARA))}px`;
  }

  quitar(): void {
    this.puesto?.remove();
    this.puesto = null;
  }
}
