import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-a-funcion',
  nombre: 'puntero a función',
  ingles: 'function pointer',
  variantes: ['punteros a función', 'function pointer', 'function pointers'],
  necesidad:
    'Quien escribe una función que ordena no sabe qué le van a pedir que ordene. Hace falta poder decirle, con el programa ya compilado, qué función tiene que llamar para comparar.',
  definicion:
    'Valor que señala una función y cuyo tipo dice qué parámetros recibe y qué devuelve. Con él se la puede llamar sin escribir su nombre.',
  frontera:
    'En x86-64 y en AArch64 es la dirección de su primera instrucción, y C no lo promete. La norma no garantiza que quepa en un `void *`, aunque POSIX lo exige para `dlsym`. Tampoco lleva datos consigo: si la función necesita algo más que sus argumentos, hay que pasárselo aparte.',
  falsosAmigos: [
    {
      palabra: 'callback',
      idioma: 'en',
      aclaracion:
        'Un *callback* es una función que entregas para que otro la llame cuando le convenga. Es un uso, y el puntero a función es la manera de hacerlo en C. En otros lenguajes se entrega una función con sus datos dentro.',
    },
    {
      palabra: 'función que devuelve un puntero',
      idioma: 'es',
      aclaracion:
        'Las separa un par de paréntesis. `int *f(void)` es una función que devuelve un puntero, y `int (*f)(void)`, un puntero a una función.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El nombre de una función se convierte solo en un puntero a ella. Para llamar valen `f(x)` y `(*f)(x)`.',
      codigo: 'double (*f)(double) = sqrt;\ndouble r = f(9.0);',
    },
    cpp: {
      como: 'Los de C, y aparte los punteros a función miembro, que son de otro tipo y necesitan un objeto para llamar.',
      codigo: 'double (*f)(double) = std::sqrt;\ndouble (Circulo::*g)() const = &Circulo::area;',
    },
    java: {
      noExiste:
        'No hay punteros a función. Una expresión lambda o una referencia a método crean un objeto que cumple una interfaz con un solo método.',
    },
    python: {
      como: 'Las funciones son objetos, así que un nombre cualquiera puede referirse a una y llamarla.',
      codigo: 'f = math.sqrt\nf(9.0)',
    },
    rust: {
      como: 'El tipo `fn(f64) -> f64`, en minúscula. Las clausuras que no capturan nada se convierten en uno.',
      codigo: 'let f: fn(f64) -> f64 = f64::sqrt;\nlet r = f(9.0);',
    },
    cuda: {
      como: 'Se puede tomar la dirección de una función `__device__` y llamarla dentro de la GPU. La que se toma en la CPU no sirve en la GPU, ni al revés.',
    },
  },
  vecinos: [
    {
      termino: 'tabla-de-operaciones',
      vinculo: 'presupone',
      explicacion: 'Cada casilla de la tabla es un puntero a función.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.2.1, párr. 4' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.2.3, párr. 8' },
  ],
});
