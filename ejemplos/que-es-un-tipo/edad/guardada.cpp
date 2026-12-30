#include <cstddef>
#include <print>

void bytes_de(const char* linea, const auto& objeto) {
    auto byte = reinterpret_cast<const unsigned char*>(&objeto);
    std::print("{} ", linea);
    for (std::size_t i = 0; i < sizeof objeto; i++) std::print(" {:02x}", byte[i]);
    std::println("");
}
#define GUARDA(tipo, nombre, valor) \
    { tipo nombre = valor; bytes_de(#tipo " " #nombre " = " #valor ";", nombre); }

int main() {
    GUARDA(int, edad, 25)
    GUARDA(short, edad, 25)
    GUARDA(char, edad, 25)
    GUARDA(double, edad, 25)
    GUARDA(double, edad, 25.5)
    GUARDA(float, edad, 25)
    GUARDA(auto, edad, 25)
    GUARDA(auto, peso, 70.5)
    GUARDA(int, edad, 1000)
    GUARDA(int, edad, 2147483647)
    GUARDA(int, edad, 1234)
    GUARDA(int, edad, -1)
    GUARDA(unsigned, edad, -1)
}
