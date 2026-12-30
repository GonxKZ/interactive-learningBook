#include <charconv>
#include <cstdio>
#include <expected>
#include <string>
#include <string_view>
#include <vector>

// region: a-numero
std::expected<int, std::string> a_numero(std::string_view nombre, std::string_view letras) {
    int numero = 0;
    auto [hasta, error] = std::from_chars(letras.data(), letras.data() + letras.size(), numero);
    if (error != std::errc{} || hasta != letras.data() + letras.size())
        return std::unexpected(std::string(nombre) + " no es un número");
    return numero;
}
// endregion

struct Dato {
    std::string_view nombre, letras;
};

// region: el-primero
std::expected<std::vector<int>, std::string> hasta_el_primero(const std::vector<Dato>& datos) {
    std::vector<int> numeros;
    for (const auto& [nombre, letras] : datos) {
        auto numero = a_numero(nombre, letras);
        if (!numero) return std::unexpected(numero.error());
        numeros.push_back(*numero);
    }
    return numeros;
}
// endregion

// region: todos
std::expected<std::vector<int>, std::vector<std::string>> revisar(const std::vector<Dato>& datos) {
    std::vector<int> numeros;
    std::vector<std::string> fallos;
    for (const auto& [nombre, letras] : datos) {
        auto numero = a_numero(nombre, letras);
        if (numero)
            numeros.push_back(*numero);
        else
            fallos.push_back(numero.error());
    }
    if (!fallos.empty()) return std::unexpected(fallos);
    return numeros;
}
// endregion

int main() {
    const std::vector<Dato> datos{{"puerto", "80a80"}, {"jugadores", "16"}, {"espera", "poco"}};
    if (auto numeros = hasta_el_primero(datos); !numeros) std::printf("%s\n", numeros.error().c_str());
    std::puts("--");
    if (auto numeros = revisar(datos); !numeros)
        for (const auto& fallo : numeros.error()) std::printf("%s\n", fallo.c_str());
}
