#include <cstdio>
#include <random>
#include <string_view>
#include <sys/mman.h>
#include <vector>

using Cuenta = int(const char*, int, char);
Cuenta de_una_en_una, primera, segunda, tercera;

int main(int, char** orden) {
    const std::string_view cual = orden[1];
    Cuenta* const f = cual == "primera" ? primera : cual == "segunda" ? segunda : tercera;
    std::setbuf(stdout, nullptr);
    std::mt19937 azar(1);
    std::vector<char> texto(1 << 20);
    for (char& c : texto) c = 'a' + azar() % 4;

    // region: al-azar
    const bool bien = f(texto.data(), texto.size(), 'a') == de_una_en_una(texto.data(), texto.size(), 'a');
    std::printf("un millón de letras al azar        %s\n", bien ? "bien" : "mal");
    // endregion

    // region: largos
    int mal = 0;
    for (int n = 0; n <= 200; ++n)
        for (int desde = 0; desde < 64; ++desde)
            mal += f(&texto[desde], n, 'a') != de_una_en_una(&texto[desde], n, 'a');
    std::printf("201 largos en 64 posiciones        %d mal de %d\n", mal, 201 * 64);
    // endregion

    // region: al-borde
    // Dos páginas, y la segunda no se puede leer. Cada texto acaba donde acaba la primera.
    char* const paginas =
        static_cast<char*>(mmap(nullptr, 8192, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0));
    mprotect(paginas + 4096, 4096, PROT_NONE);
    for (int n = 0; n <= 200; ++n) f(paginas + 4096 - n, n, 'a');
    std::printf("201 largos al borde de una página  bien\n");
    // endregion
}
