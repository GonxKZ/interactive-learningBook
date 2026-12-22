/**
 * Las reglas de tipo de L, escritas una sola vez. El comprobador las aplica por su nombre y los capítulos las
 * enseñan con su enunciado y con su juicio formal.
 */

export interface ReglaDeTipo {
  readonly nombre: string;
  readonly enunciado: string;
  /** Lo que va encima de la raya. `Γ` es la lista de nombres que se conocen con su tipo. */
  readonly premisas: readonly string[];
  /** Lo que va debajo. */
  readonly conclusion: string;
}

const regla = (
  nombre: string,
  enunciado: string,
  premisas: readonly string[],
  conclusion: string,
): ReglaDeTipo => ({ nombre, enunciado, premisas, conclusion });

export const REGLAS_DE_TIPO = {
  entero: regla('entero', 'Un número sin punto es `Ent`.', [], 'Γ ⊢ n : Ent'),
  real: regla('real', 'Un número con punto es `Num`.', [], 'Γ ⊢ r : Num'),
  texto: regla('texto', 'Lo que va entre comillas es `Texto`.', [], 'Γ ⊢ "…" : Texto'),
  bool: regla('booleano', '`cierto` y `falso` son `Bool`.', [], 'Γ ⊢ cierto : Bool'),
  nombre: regla('nombre', 'Un nombre tiene el tipo con el que se declaró.', ['(x : T) ∈ Γ'], 'Γ ⊢ x : T'),
  signo: regla(
    'cambio de signo',
    'El `-` delante de un número da otro del mismo tipo.',
    ['Γ ⊢ e : T', 'T ∈ {Ent, Num}'],
    'Γ ⊢ -e : T',
  ),
  negacion: regla('negación', '`no` da la vuelta a un `Bool`.', ['Γ ⊢ e : Bool'], 'Γ ⊢ no e : Bool'),
  aritmetica: regla(
    'aritmética',
    'Los dos lados son `Ent`, o los dos son `Num`, y el resultado es del mismo tipo.',
    ['Γ ⊢ a : T', 'Γ ⊢ b : T', 'T ∈ {Ent, Num}'],
    'Γ ⊢ a + b : T',
  ),
  union: regla(
    'unión de textos',
    '`++` une dos `Texto` y da otro.',
    ['Γ ⊢ a : Texto', 'Γ ⊢ b : Texto'],
    'Γ ⊢ a ++ b : Texto',
  ),
  orden: regla(
    'orden',
    'Se ordenan dos `Ent` o dos `Num`, y sale un `Bool`.',
    ['Γ ⊢ a : T', 'Γ ⊢ b : T', 'T ∈ {Ent, Num}'],
    'Γ ⊢ a < b : Bool',
  ),
  igualdad: regla(
    'igualdad',
    'Se comparan dos datos del mismo tipo, que no sean estructuras ni funciones.',
    ['Γ ⊢ a : T', 'Γ ⊢ b : T', 'T ∈ {Ent, Num, Bool, Texto}'],
    'Γ ⊢ a == b : Bool',
  ),
  logica: regla(
    'lógica',
    '`y` y `o` toman dos `Bool` y dan otro.',
    ['Γ ⊢ a : Bool', 'Γ ⊢ b : Bool'],
    'Γ ⊢ a y b : Bool',
  ),
  llamada: regla(
    'llamada',
    'Se llama a una función con un argumento por parámetro, cada uno del tipo que pide. La llamada tiene el tipo del resultado.',
    ['Γ ⊢ f : fn(T₁, …, Tₙ) -> R', 'Γ ⊢ e₁ : T₁', '…', 'Γ ⊢ eₙ : Tₙ'],
    'Γ ⊢ f(e₁, …, eₙ) : R',
  ),
  sobrecarga: regla(
    'sobrecarga',
    'Entre varias funciones con el mismo nombre se elige la que pide lo que se le da.',
    ['Γ ⊢ eᵢ : T', 'fₜ : fn(T, …) -> R es una versión de f'],
    'Γ ⊢ f(e₁, …, eₙ) : R',
  ),
  campo: regla(
    'campo',
    'Leer un campo da el tipo con el que se declaró.',
    ['Γ ⊢ e : E', '(c : T) es un campo de E'],
    'Γ ⊢ e.c : T',
  ),
  estructura: regla(
    'estructura nueva',
    'Se dan todos los campos, una vez cada uno y con su tipo.',
    ['E tiene los campos c₁ : T₁, …, cₙ : Tₙ', 'Γ ⊢ eᵢ : Tᵢ'],
    'Γ ⊢ E { c₁: e₁, …, cₙ: eₙ } : E',
  ),
  copia: regla(
    'copia con cambios',
    'Los campos que cambian conservan su tipo, y la copia es de la misma estructura.',
    ['Γ ⊢ e : E', '(c : T) es un campo de E', 'Γ ⊢ v : T'],
    'Γ ⊢ e con { c: v } : E',
  ),
  funcion: regla(
    'función',
    'Con los parámetros apuntados, el cuerpo devuelve por todos los caminos lo que se ha prometido.',
    ['Γ, x₁ : T₁, …, xₙ : Tₙ ⊢ cuerpo devuelve R'],
    'Γ ⊢ fn(x₁: T₁, …, xₙ: Tₙ) -> R { cuerpo } : fn(T₁, …, Tₙ) -> R',
  ),
  ligadura: regla(
    'declaración',
    'La variable queda apuntada con el tipo de su valor. Si lleva un tipo escrito, es el mismo.',
    ['Γ ⊢ e : T', 'T ≠ Nada'],
    'Γ ⊢ sea x = e; apunta x : T',
  ),
  variable: regla(
    'declaración que cambia',
    'Como `sea`, y además su tipo no puede llevar funciones dentro.',
    ['Γ ⊢ e : T', 'T ≠ Nada', 'T no guarda funciones'],
    'Γ ⊢ var x = e; apunta x : T',
  ),
  asignacion: regla(
    'asignación',
    'El valor nuevo es del tipo de la variable.',
    ['(x : T) ∈ Γ', 'Γ ⊢ e : T'],
    'Γ ⊢ x = e; vale',
  ),
  condicion: regla(
    'condicional',
    'La condición es un `Bool`. L no toma los números por verdades.',
    ['Γ ⊢ c : Bool', 'Γ ⊢ A vale', 'Γ ⊢ B vale'],
    'Γ ⊢ si c { A } sino { B } vale',
  ),
  bucle: regla(
    'bucle',
    'Los límites son `Ent`, y la variable también.',
    ['Γ ⊢ a : Ent', 'Γ ⊢ b : Ent', 'Γ, i : Ent ⊢ A vale'],
    'Γ ⊢ para i en a..b { A } vale',
  ),
  devolucion: regla(
    'devolución',
    'Se devuelve un valor del tipo que promete la función.',
    ['la función devuelve R', 'Γ ⊢ e : R'],
    'Γ ⊢ devuelve e; vale',
  ),
  registro: regla(
    'estructura declarada',
    'Los campos usan tipos que ya se conocen, y ninguno se repite.',
    ['cada Tᵢ se conoce', 'los cᵢ son distintos'],
    'estructura E { c₁: T₁, …, cₙ: Tₙ } apunta E',
  ),
} as const;

export type NombreDeRegla = keyof typeof REGLAS_DE_TIPO;
