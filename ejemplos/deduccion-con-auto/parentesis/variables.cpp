#include <type_traits>

int numero = 7;

auto a = (numero);
decltype(auto) b = numero;
decltype(auto) c = (numero);

static_assert(std::is_same_v<decltype(a), int>);
static_assert(std::is_same_v<decltype(b), int>);
static_assert(std::is_same_v<decltype(c), int&>);

int main() {}
