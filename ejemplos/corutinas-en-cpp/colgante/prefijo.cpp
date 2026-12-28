#include "generador.hpp"
#include <print>
#include <string>

#ifdef POR_VALOR
using texto = std::string;
#else
using texto = const std::string &;
#endif

// region: letras
generador<char> letras(texto palabra) {
    for (char letra : palabra) co_yield letra;
}

int main() {
    auto nombre = letras("Guadalquivir navegable");
    while (nombre.siguiente()) std::print("{}", nombre.valor());
    std::println("");
}
// endregion
