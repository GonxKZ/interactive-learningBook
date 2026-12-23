#include <type_traits>

int const* (*buscar)(double);

using Resultado = int const*;
using Funcion = Resultado(double);
static_assert(std::is_same_v<decltype(buscar), Funcion*>);
