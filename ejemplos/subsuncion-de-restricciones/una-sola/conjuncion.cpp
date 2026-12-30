#include <print>
#include <type_traits>

template <typename T>
concept Entero = std::is_integral_v<T>;

template <typename T>
concept Junto = std::conjunction_v<std::is_integral<T>, std::is_signed<T>>;

template <typename T>
concept Separado = (((Entero<T>)) && (std::is_signed_v<T>));

void ver(Entero auto) { std::println("entero"); }
#ifdef JUNTO
void ver(Junto auto) { std::println("con signo"); }
#else
void ver(Separado auto) { std::println("con signo"); }
#endif

int main() { ver(1); }
