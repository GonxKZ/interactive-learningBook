#include <type_traits>

void ajustada(int notas[10], const int tope, int regla(double));

using Queda = void(int*, int, int (*)(double));
static_assert(std::is_same_v<decltype(ajustada), Queda>);
