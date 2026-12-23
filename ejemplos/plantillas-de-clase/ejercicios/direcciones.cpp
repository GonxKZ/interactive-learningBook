#include <algorithm>
#include <cstddef>
#include <print>
#include <type_traits>

template <char const* Nombre>
struct PorDireccion {};

template <std::size_t N>
struct Texto {
    char letras[N];
    consteval Texto(char const (&literal)[N]) { std::copy_n(literal, N, letras); }
};

template <Texto Nombre>
struct PorLetras {};

constexpr char aqui[] = "metros";
constexpr char alla[] = "metros";

int main() {
    std::println("{}", std::is_same_v<PorDireccion<aqui>, PorDireccion<aqui>>);
    std::println("{}", std::is_same_v<PorDireccion<aqui>, PorDireccion<alla>>);
    std::println("{}", std::is_same_v<PorLetras<aqui>, PorLetras<alla>>);
}
