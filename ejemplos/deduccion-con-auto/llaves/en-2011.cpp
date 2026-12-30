#include <type_traits>

auto x{1};
static_assert(std::is_same<decltype(x), int>::value, "es un int");

int main() {}
