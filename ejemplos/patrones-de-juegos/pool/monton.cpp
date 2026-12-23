#include <malloc.h>

#include <algorithm>
#include <array>
#include <cstdlib>
#include <print>
#include <random>

struct Chispa {
    float x, y, vx, vy;
    float r, g, b, a;
    int queda;
};

// Lo que hace falta para llevar la cuenta, fuera del montón.
std::array<std::array<Chispa*, 600>, 700> mueren;
std::array<std::size_t, 700> cuantas;
std::array<void*, 600> se_quedan;
long encendidas = 0, a_la_vez = 0;

// Aparte, para que el compilador no quite las peticiones que no se usan.
[[gnu::noipa]] void* pide(std::size_t bytes) { return std::malloc(bytes); }

// region: prueba
// Diez segundos de batalla. En cada fotograma se encienden trescientas
// chispas que duran entre medio segundo y uno y medio. Entre ellas nace, de
// vez en cuando, algo que se queda: una marca en el suelo, un dron nuevo.
void batalla(bool chispas_en_el_monton, int fotogramas_por_cosa) {
    std::mt19937 azar{10};
    for (std::size_t f = 0; f < 600; ++f) {
        for (int i = 0; i < 300; ++i) {
            const std::size_t cuando = f + 30 + azar() % 61;
            Chispa* una = chispas_en_el_monton ? new Chispa{} : nullptr;
            mueren[cuando][cuantas[cuando]++] = una;
            a_la_vez = std::max(a_la_vez, ++encendidas);
        }
        if (int(f) % fotogramas_por_cosa == 0)
            se_quedan[f] = pide(100 + azar() % 400);
        for (std::size_t i = 0; i < cuantas[f]; ++i) delete mueren[f][i];
        encendidas -= long(cuantas[f]);
    }
    for (std::size_t f = 600; f < mueren.size(); ++f)
        for (std::size_t i = 0; i < cuantas[f]; ++i) delete mueren[f][i];
}
// endregion

// region: cabe
// Lo más grande que se puede pedir sin que el montón tenga que crecer.
std::size_t lo_mas_grande() {
    const std::size_t antes = mallinfo2().arena;
    std::size_t cabe = 0, no_cabe = antes;
    while (no_cabe - cabe > 16) {
        const std::size_t medio = (cabe + no_cabe) / 2;
        void* p = pide(medio);
        const bool ha_crecido = mallinfo2().arena > antes;
        std::free(p);
        if (ha_crecido) malloc_trim(0);
        (ha_crecido ? no_cabe : cabe) = medio;
    }
    return cabe;
}
// endregion

int main(int, char** argv) {
    const bool en_el_monton = argv[1][0] == 'n';
    const int cada = std::atoi(argv[2]);
    mallopt(M_MMAP_THRESHOLD, 1 << 28);  // que todo salga del montón
    batalla(en_el_monton, cada);
    malloc_trim(0);
    const auto m = mallinfo2();
    std::print("{:>5}{:>9}", cada, argv[1]);
    if (en_el_monton) {
        std::println("{:>10}{:>8}{:>9}{:>9}{:>10}", m.arena / 1024, 0,
                     m.fordblks / 1024, m.ordblks, lo_mas_grande() / 1024);
        return 0;
    }
    // Con la misma memoria que el otro, lo que sobra está entero detrás.
    const std::size_t pool = std::size_t(a_la_vez) * sizeof(Chispa);
    const std::size_t sobra =
        std::size_t(std::atoi(argv[3])) * 1024 - m.arena - pool;
    std::println("{:>10}{:>8}{:>9}{:>9}{:>10}", m.arena / 1024, pool / 1024,
                 sobra / 1024, 1, sobra / 1024);
}
