// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>
#include <type_traits>

// region: alias
using Metros = double;

constexpr bool mismo_tipo = std::is_same_v<Metros, double>;
constexpr bool mismo_reflejo = ^^Metros == ^^double;
// endregion

static_assert(dealias(^^Metros) == ^^double);

int main() { std::println("{} {}", mismo_tipo, mismo_reflejo); }
