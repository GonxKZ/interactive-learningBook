#include <cstdint>
#include <print>
#include <utility>

enum class Color : std::uint8_t { Rojo, Verde, Azul };

const char* nombre(Color c) {
    switch (c) {
        case Color::Rojo: return "rojo";
        case Color::Verde: return "verde";
        case Color::Azul: return "azul";
    }
    return "ninguno de los tres";
}

int main() {
    std::println("{} byte, verde es el {}", sizeof(Color), std::to_underlying(Color::Verde));
    std::println("{}", nombre(static_cast<Color>(7)));
}
