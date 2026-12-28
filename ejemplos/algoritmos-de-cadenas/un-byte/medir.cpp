#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>

#include "palabra.hpp"
#include "reloj.hpp"

std::size_t de_uno_en_uno(std::string_view texto, char letra) {
    for (std::size_t i = 0; i < texto.size(); ++i)
        if (texto[i] == letra) return i;
    return std::string_view::npos;
}

std::size_t con_memchr(std::string_view texto, char letra) {
    const void* donde = std::memchr(texto.data(), letra, texto.size());
    return donde ? static_cast<std::size_t>(static_cast<const char*>(donde) - texto.data()) : std::string_view::npos;
}

int main() {
    std::mt19937 azar(8);
    for (int vez = 0; vez < 100'000; ++vez) {
        std::string s(azar() % 40, 'a');
        for (char& c : s) c = static_cast<char>(azar() % 4);
        if (de_ocho_en_ocho(s, 1) != s.find(1)) return EXIT_FAILURE;
    }
    const std::string texto(10'000, 'a');
    volatile std::size_t donde = 0;
    const auto mide = [&](const char* nombre, auto buscar) {
        const double ns = la_mejor(2000, [&] { donde = buscar(std::string_view(texto), 'z'); });
        std::printf("%-20s%6.2f ciclos por letra\n", nombre, ns / un_ciclo() / static_cast<double>(texto.size()));
    };
    mide("de una en una", de_uno_en_uno);
    mide("de ocho en ocho", de_ocho_en_ocho);
    mide("memchr", con_memchr);
}
