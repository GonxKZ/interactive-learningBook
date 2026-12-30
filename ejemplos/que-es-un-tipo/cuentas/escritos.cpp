#include <bit>
#include <cstring>
#include <print>
#include <stdexcept>
#include <string>
#include <type_traits>

#define ESCRIBE(cuenta) std::println("{} da {}", #cuenta, cuenta)

// La división de los `float`, con dos enteros.
int con_la_de_los_float(int a, int b) {
    int sale;
    asm("movss %1, %%xmm0\n\t"
        "divss %2, %%xmm0\n\t"
        "movss %%xmm0, %0"
        : "=m"(sale)
        : "m"(a), "m"(b)
        : "xmm0");
    return sale;
}

int main() {
    std::println("3000000000 es un long: {}", std::is_same_v<decltype(3000000000), long>);
    ESCRIBE(sizeof("25"));
    ESCRIBE(sizeof("veinticinco"));
    ESCRIBE(int{'2'});
    ESCRIBE(std::stoi("25"));
    try {
        std::stoi("veinticinco");
    } catch (const std::invalid_argument&) {
        std::println("std::stoi(\"veinticinco\") lanza std::invalid_argument");
    }
    int hola;
    std::memcpy(&hola, "hola", 4);
    std::println("\"hola\" leído como un int, {}", hola);
    std::println("el 25 de un int leído como un float, {}", std::bit_cast<float>(25));
    std::println("el 25 de un float leído como un int, {}", std::bit_cast<int>(25.0f));
    std::println("25 y 2 con divss, leído como un int, {}", con_la_de_los_float(25, 2));
    int año = 3;
    ESCRIBE(año);
}
