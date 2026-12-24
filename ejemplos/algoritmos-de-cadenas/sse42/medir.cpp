#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>

#include "sse42.hpp"
#include "reloj.hpp"

std::string al_azar(std::mt19937& azar, std::size_t largo, unsigned letras) {
    std::string s(largo, 'a');
    for (char& c : s) c = static_cast<char>('a' + azar() % letras);
    return s;
}

// Lo que contesta la instrucción cuando compara «patron» con 16 letras.
void ensena(const char* letras) {
    char buscado[16] = "patron", dieciseis[17] = {};
    std::memcpy(dieciseis, letras, 16);
    const int k = _mm_cmpestri(_mm_loadu_si128(reinterpret_cast<const __m128i*>(buscado)), 6,
                               _mm_loadu_si128(reinterpret_cast<const __m128i*>(dieciseis)), 16,
                               _SIDD_UBYTE_OPS | _SIDD_CMP_EQUAL_ORDERED);
    std::printf("[%s] %d\n", dieciseis, k);
}

int main() {
    ensena("busca un patron.");
    ensena("aquí no hay nada");
    ensena("a medias: el pat");

    std::mt19937 azar(4);
    for (int vez = 0; vez < 200'000; ++vez) {
        const std::string texto = al_azar(azar, azar() % 100, 3), patron = al_azar(azar, 1 + azar() % 16, 3);
        if (con_sse42(texto, patron) != texto.find(patron)) return EXIT_FAILURE;
    }
    for (const unsigned letras : {26, 4}) {
        const std::string texto = al_azar(azar, 500'000, letras), patron = al_azar(azar, 16, letras);
        volatile std::size_t donde = 0;
        const double ns = la_mejor(40, [&] { donde = con_sse42(texto, patron); });
        std::printf("con %2u letras, %.2f ciclos por letra\n", letras, ns / un_ciclo() / 500'000);
    }
}
