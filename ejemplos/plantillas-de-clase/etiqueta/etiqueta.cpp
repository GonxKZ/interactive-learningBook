#include <algorithm>
#include <cstddef>
#include <print>

template <std::size_t N>
struct Texto {
    char letras[N];
    consteval Texto(char const (&literal)[N]) { std::copy_n(literal, N, letras); }
};

template <Texto Nombre>
struct Medida {
    double valor;
    void escribir() const { std::println("{} {}", valor, Nombre.letras); }
};

int main() {
    Medida<"metros"> alto{1.8};
    Medida<"segundos"> dura{9.6};
    alto.escribir();
    dura.escribir();
#ifdef MEZCLAR
    alto = dura;
#endif
}
