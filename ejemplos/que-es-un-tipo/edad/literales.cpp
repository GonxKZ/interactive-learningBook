#include <cstddef>
#include <print>

template <class Tipo> constexpr const char* nombre = "?";
template <> constexpr const char* nombre<int> = "int";
template <> constexpr const char* nombre<long> = "long";
template <> constexpr const char* nombre<double> = "double";
template <> constexpr const char* nombre<char> = "char";
template <> constexpr const char* nombre<char[3]> = "const char[3]";

template <class Tipo> void bytes_de(const char* escrito, const Tipo& valor) {
    auto byte = reinterpret_cast<const unsigned char*>(&valor);
    std::print("{} es {} ", escrito, nombre<Tipo>);
    for (std::size_t i = 0; i < sizeof valor; i++) std::print(" {:02x}", byte[i]);
    std::println("");
}
#define LITERAL(valor) bytes_de(#valor, valor)

int main() {
    LITERAL(25);
    LITERAL(25.0);
    LITERAL('2');
    LITERAL("25");
    LITERAL(3000000000);
}
