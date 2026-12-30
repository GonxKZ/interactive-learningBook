#include <print>
#include <utility>
#include "tipo.hpp"

int doble(int n) { return 2 * n; }

#define FILA(e) { auto a = e; auto const& b = e; auto&& c = e; \
    std::println("{:<18}{:<16}{:<18}{}", #e, \
        tipo<decltype(a)>(), tipo<decltype(b)>(), tipo<decltype(c)>()); }

int main() {
    int nota = 7;
    int const fija = 10;
    int const& otra = nota;
    int datos[3]{4, 6, 8};

    std::println("{:<18}{:<16}{:<18}{}", "", "auto", "auto const&", "auto&&");
    FILA(nota)
    FILA(fija)
    FILA(otra)
    FILA(&fija)
    FILA(datos)
    FILA(doble)
    FILA(7)
    FILA(std::move(nota))
}
