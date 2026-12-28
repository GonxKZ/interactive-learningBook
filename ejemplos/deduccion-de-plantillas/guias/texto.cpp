#include <print>
#include <string>
#include <type_traits>

template <typename T>
struct Caja {
    Caja(T x) : dentro{x} {}
    T dentro;
};

#ifdef CON_GUIA
Caja(char const*) -> Caja<std::string>;
#endif

int main() {
    Caja caja{"hola"};
    std::println("{}", std::is_same_v<decltype(caja.dentro), std::string>);
}
