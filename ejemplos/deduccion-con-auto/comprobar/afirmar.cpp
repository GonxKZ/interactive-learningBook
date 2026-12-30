#include <type_traits>

int datos[3]{4, 6, 8};
auto a = datos;
auto& b = datos;

static_assert(std::is_same_v<decltype(a), int*>);
static_assert(std::is_same_v<decltype(b), int*>);
