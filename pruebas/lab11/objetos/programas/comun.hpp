// Lo que comparten los programas de contraste de la mesa `objetos`.
//
// Cada programa lee un guion de la entrada estándar, una operación por línea, y ejecuta cada una
// entre `marca_inicio(i)` y `marca_fin(i)`. El asignador de `cuenta.cpp` apunta cada reserva y cada
// liberación con el número de la operación en curso, y `rastrear.py` sigue con gdb lo que ocurre
// entre las dos marcas, instrucción a instrucción.
//
// Nada de lo que hay aquí reserva memoria: así las únicas reservas que se cuentan son las del patrón.
#pragma once

extern "C" {
void marca_inicio(int operacion);
void marca_fin(int operacion);
}

namespace contraste {

constexpr int MAXIMO_DE_ARGUMENTOS = 6;

struct Linea {
  char orden;
  int argumentos[MAXIMO_DE_ARGUMENTOS];
  int cuantos;
};

/** Lee el guion entero de la entrada estándar. Devuelve cuántas líneas tiene. */
int leer_guion(Linea* lineas, int maximo);

/** Apunta un resultado de la operación en curso; una operación puede dar varios. */
void anotar(long valor);

/** Apunta un resultado de la operación `operacion`, ya terminada. */
void anotar_resultado(int operacion, long valor);

/** La operación en curso no acabaría nunca: lo apunta, vuelca lo que hay y termina. */
[[noreturn]] void cortar_sin_fin();

/** Escribe en la salida estándar todo lo apuntado, en orden, y termina. */
[[noreturn]] void volcar_y_salir();

}  // namespace contraste
