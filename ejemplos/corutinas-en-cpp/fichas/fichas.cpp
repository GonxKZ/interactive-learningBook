#include "generador.hpp"
#include <cctype>
#include <print>
#include <string_view>

// region: fichas
generador<std::string_view> fichas(std::string_view texto) {
    std::println("(empieza a leer)");
    std::size_t i = 0;
    while (i < texto.size()) {
        if (std::isspace(static_cast<unsigned char>(texto[i]))) {
            i++;
            continue;
        }
        std::size_t desde = i++;
        if (std::isalnum(static_cast<unsigned char>(texto[desde])))
            while (i < texto.size() && std::isalnum(static_cast<unsigned char>(texto[i]))) i++;
        co_yield texto.substr(desde, i - desde);
    }
    std::println("(no hay más texto)");
}
// endregion

// region: principal
int main() {
    auto lector = fichas("sea total = 12 + iva;");
    std::println("ya tengo el lector");
    while (lector.siguiente()) std::println("  {}", lector.valor());
}
// endregion
