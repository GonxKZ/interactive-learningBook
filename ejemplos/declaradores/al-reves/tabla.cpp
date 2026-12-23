#include <type_traits>

double (*(*tabla[4])(char))[10];

using Diez = double[10];
using Lector = Diez* (*)(char);
static_assert(std::is_same_v<decltype(tabla), Lector[4]>);
