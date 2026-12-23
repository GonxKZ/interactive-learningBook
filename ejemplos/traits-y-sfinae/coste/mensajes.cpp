#include <concepts>
#include <string>
#include <type_traits>

#if defined(VIEJA)
template <typename T>
std::enable_if_t<std::is_integral_v<T>, T> doble(T x) { return x * 2; }
#elif defined(CONCEPTO)
template <std::integral T>
T doble(T x) { return x * 2; }
#else
template <typename T>
T doble(T x) { return x * 2; }
#endif

int main() { doble(std::string("ja")); }
