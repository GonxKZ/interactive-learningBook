#include <type_traits>

#ifndef ARREGLO
template <typename T, typename = std::enable_if_t<std::is_integral_v<T>>>
void probar(T) {}
template <typename T, typename = std::enable_if_t<std::is_floating_point_v<T>>>
void probar(T) {}
#else
template <typename T, std::enable_if_t<std::is_integral_v<T>, int> = 0>
void probar(T) {}
template <typename T, std::enable_if_t<std::is_floating_point_v<T>, int> = 0>
void probar(T) {}
#endif

int main() { probar(7), probar(2.5); }
