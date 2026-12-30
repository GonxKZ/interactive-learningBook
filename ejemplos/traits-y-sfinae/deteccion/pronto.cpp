#include <print>
#include <type_traits>
#include <utility>

template <typename T, typename = void>
struct TieneClear : std::false_type {};
template <typename T>
struct TieneClear<T, std::void_t<decltype(std::declval<T&>().clear())>> : std::true_type {};

struct Carta;  // Se sabe que existe, y nada más.
#ifndef SIN_PREGUNTAR
bool antes = TieneClear<Carta>::value;
#endif

struct Carta {
    void clear() {}
};

int main() { std::println("{}", TieneClear<Carta>::value); }
