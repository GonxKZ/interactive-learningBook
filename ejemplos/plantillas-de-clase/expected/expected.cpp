#include <charconv>
#include <expected>
#include <print>
#include <string_view>

enum class Fallo { vacio, no_es_un_numero, negativo };

std::expected<int, Fallo> leer(std::string_view texto) {
    if (texto.empty()) return std::unexpected(Fallo::vacio);
    int n = 0;
    auto [fin, error] = std::from_chars(texto.data(), texto.data() + texto.size(), n);
    if (error != std::errc{} || fin != texto.data() + texto.size())
        return std::unexpected(Fallo::no_es_un_numero);
    return n;
}

std::expected<int, Fallo> positivo(int n) {
    if (n < 0) return std::unexpected(Fallo::negativo);
    return n;
}

int main() {
    for (std::string_view texto : {"21", "", "x", "-4"}) {
        auto doble = leer(texto).and_then(positivo).transform([](int n) { return n * 2; });
        if (doble) std::println("«{}» da {}", texto, *doble);
        else std::println("«{}» da el fallo {}", texto, static_cast<int>(doble.error()));
    }
    std::println("{} bytes", sizeof(std::expected<int, Fallo>));
}
