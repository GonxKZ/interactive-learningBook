import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nan',
  nombre: 'NaN',
  ingles: 'not a number',
  variantes: ['NaNs'],
  necesidad:
    'Una cuenta larga llega a 0 / 0 en la mitad. Parar el programa pierde el resto del trabajo, y poner un número cualquiera esconde el problema.',
  definicion:
    'Valor de un formato de [[coma-flotante|coma flotante]] que indica que una operación no tiene resultado. Se guarda con el campo del exponente a unos y la fracción distinta de cero. Las operaciones aritméticas con un `NaN` dan `NaN`, y todas las comparaciones de orden y de igualdad en las que interviene son falsas.',
  frontera:
    'Los patrones de bits que son `NaN` forman una familia muy grande, y ni el signo ni la fracción significan nada para la aritmética. El contagio tampoco es total: una comparación lo hace desaparecer, y hay funciones de máximo y de mínimo que lo tiran y devuelven el otro valor.',
  falsosAmigos: [
    {
      palabra: 'null',
      idioma: 'en',
      aclaracion:
        '`null` suele querer decir que falta un dato, y es igual a sí mismo en casi todos los lenguajes. `NaN` dice que una cuenta salió mal y es distinto de sí mismo.',
    },
  ],
  lenguajes: {
    c: {
      como: '`isnan(x)` lo detecta y la macro `NAN` lo da. `fmax(NAN, 3.0)` devuelve 3.',
    },
    cpp: { como: '`std::isnan` y `std::numeric_limits<double>::quiet_NaN()`.' },
    java: {
      como: '`Double.NaN == Double.NaN` es falso, pero dos objetos `Double` que lo contienen son iguales según `equals`, para poder usarlos en una tabla. `Double.compare` lo pone detrás de todos los demás.',
    },
    python: {
      como: 'Dividir entre cero lanza `ZeroDivisionError` en lugar de dar infinito o `NaN`. Se obtiene con `float("nan")`. La lista `[n]` contiene a `n` aunque `n != n`, porque la búsqueda mira antes si es el mismo objeto.',
    },
    rust: {
      como: '`f64` no implementa `Ord`, así que `sort` sobre un vector de `f64` no compila. `total_cmp` da un orden que también coloca los `NaN`.',
    },
    cuda: {
      como: 'Se propaga como en el procesador, y no hay trampas que avisen de que ha aparecido.',
    },
  },
  vecinos: [
    {
      termino: 'coma-flotante',
      vinculo: 'parte-de',
      explicacion: 'Ocupa patrones de bits del formato que quedaban fuera de los números.',
    },
    {
      termino: 'exponente-sesgado',
      vinculo: 'presupone',
      explicacion:
        'Comparte con los infinitos el campo del exponente todo a unos, y la fracción los distingue.',
    },
  ],
  citas: [
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 7 y 8' },
    { recurso: 'goldberg-1991-floating-point', lugar: '«NaNs», p. 198 y 199' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§7.12.3.5' },
  ],
});
