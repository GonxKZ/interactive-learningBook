#include <algorithm>
#include <print>

template <std::size_t N>
struct Texto {
    char letras[N];
    consteval Texto(const char (&origen)[N]) {
        std::ranges::copy(origen, letras);
    }
};

template <Texto nombre>
void contar() {
    static int veces = 0;
    ++veces;
    std::println("{} {}", nombre.letras, veces);
}

int main() {
    contar<"saltos">();
    contar<"monedas">();
    contar<"saltos">();
}
