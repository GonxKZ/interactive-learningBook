#include <print>
#include <string>
#include <type_traits>

template <typename T>
std::enable_if_t<std::is_arithmetic_v<T>, T> doble(T x) { return x * 2; }

template <typename T>
std::enable_if_t<!std::is_arithmetic_v<T>, T> doble(T const& x) { return x + x; }

int main() { std::println("{} {}", doble(7), doble(std::string("ja"))); }
