#include <algorithm>
#include <print>
#include <vector>
#include <sys/resource.h>
#include "medir.hpp"

long fallos_de_pagina() {
    rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_minflt;
}

struct Tanda {
    double ciclos;   // por inserción
    long fallos;
    bool mudanza;
};

// region: medir
constexpr long TANDA = 1024, TANDAS = 4096;

std::vector<Tanda> medir(std::vector<long> v) {
    std::vector<Tanda> tandas(TANDAS);
    for (Tanda& tanda : tandas) {
        const std::size_t cabian = v.capacity();
        const long fallos = fallos_de_pagina();
        const auto antes = ciclos();
        for (long i = 0; i < TANDA; ++i) v.push_back(i);
        tanda.ciclos = double(ciclos() - antes) / TANDA;
        tanda.fallos = fallos_de_pagina() - fallos;
        tanda.mudanza = v.capacity() != cabian;
    }
    usar(v.data());
    return tandas;
}
// endregion

void contar(const char* nombre, std::vector<Tanda> tandas) {
    long mudanzas = 0, fallos = 0;
    double total = 0, en_mudanzas = 0;
    for (const Tanda& t : tandas) {
        mudanzas += t.mudanza;
        fallos += t.fallos;
        total += t.ciclos;
        if (t.mudanza) en_mudanzas += t.ciclos;
    }
    std::ranges::sort(tandas, {}, &Tanda::ciclos);
    const Tanda& peor = tandas.back();
    std::println("{}", nombre);
    std::println("  media {:.1f} ciclos por push_back, mediana {:.1f}",
                 total / TANDAS, tandas[TANDAS / 2].ciclos);
    std::println("  la peor tanda: {:.0f}, con {} fallos de página y {} mudanza",
                 peor.ciclos, peor.fallos, peor.mudanza ? "una" : "ninguna");
    std::println("  {} tandas con mudanza, el {:.0f} % del tiempo; {} fallos de página",
                 mudanzas, 100 * en_mudanzas / total, fallos);
}

int main() {
    fijar();
    contar("sin reserve", medir({}));
    std::vector<long> con_sitio;
    con_sitio.reserve(TANDA * TANDAS);
    contar("con reserve", medir(std::move(con_sitio)));
    std::vector<long> usado(TANDA * TANDAS);
    usado.clear();
    contar("con reserve y ya usado", medir(std::move(usado)));
}
