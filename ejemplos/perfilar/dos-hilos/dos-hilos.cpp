#include <algorithm>
#include <atomic>
#include <barrier>
#include <cstdio>
#include <sys/resource.h>
#include <thread>
#include <vector>
#include <x86intrin.h>

// region: trabajo
// Lo que tarda depende solo de cuántas vueltas dé.
void trabajar(int vueltas) {
    for (int i = 0; i < vueltas; i++)
        asm volatile("imul %%rax, %%rax" ::: "rax");
}

struct Prueba {
    const char* que;
    int a = 10'000, b = 5'000;  // vueltas de cada trozo
    double perdon_a = 0, perdon_b = 0;
};

const std::vector<Prueba> pruebas = {
    {.que = "como está"},
    {.que = "como está, otra vez"},
    {.que = "B, la mitad de vueltas", .b = 2'500},
    {.que = "B, la mitad perdonada", .perdon_b = 0.5},
    {.que = "A, un cuarto menos", .a = 7'500},
    {.que = "A, un cuarto perdonado", .perdon_a = 0.25},
    {.que = "A, tres cuartos menos", .a = 2'500},
    {.que = "A, tres cuartos perdonados", .perdon_a = 0.75},
};
// endregion

// region: hilo
struct Vuelta {
    long empieza, acaba, debe;
    bool limpia;  // nadie le ha quitado el procesador
};

long cambios() {
    rusage uso;
    getrusage(RUSAGE_THREAD, &uso);
    return uso.ru_nivcsw + uso.ru_nvcsw;
}

// Trabaja y se para lo que deba. Las cuentas, en tics de rdtsc.
Vuelta hilo(int vueltas, double perdon, std::atomic<long>& debe_el_otro,
            std::atomic<long>& debo) {
    long antes_cambios = cambios(), empieza = __rdtsc(), pagado = 0;
    for (int trozo = 0; trozo < 40; trozo++) {
        long antes = __rdtsc();
        trabajar(vueltas);
        debe_el_otro += long(perdon * (__rdtsc() - antes));
        while (pagado < debo) {
            long desde = __rdtsc(), falta = debo - pagado;
            while (long(__rdtsc()) - desde < falta) _mm_pause();
            pagado += falta;
        }
    }
    long acaba = __rdtsc();
    return {empieza, acaba, debe_el_otro, cambios() == antes_cambios};
}
// endregion

int main() {
    // region: rondas
    const int rondas = 500 * pruebas.size();
    std::vector<Vuelta> de_a(rondas), de_b(rondas);
    std::atomic<long> debe_a, debe_b;
    std::atomic<int> listos;
    std::barrier llegada(
        2, [&]() noexcept { debe_a = debe_b = listos = 0; });
    auto esperar_al_otro = [&] {
        llegada.arrive_and_wait();  // aquí se puede dormir
        listos++;
        while (listos < 2) _mm_pause();  // y aquí ya no
    };
    {
        std::jthread a([&] {
            for (int i = 0; i < rondas; i++) {
                auto& p = pruebas[i % pruebas.size()];
                esperar_al_otro();
                de_a[i] = hilo(p.a, p.perdon_a, debe_b, debe_a);
            }
        });
        std::jthread b([&] {
            for (int i = 0; i < rondas; i++) {
                auto& p = pruebas[i % pruebas.size()];
                esperar_al_otro();
                de_b[i] = hilo(p.b, p.perdon_b, debe_a, debe_b);
            }
        });
    }
    // endregion
    // region: resumir
    std::vector<std::vector<double>> tardan(pruebas.size());
    for (int i = 0; i < rondas; i++) {
        auto [a, b] = std::pair(de_a[i], de_b[i]);
        // A la vez, y sin que nadie les quite el procesador.
        bool juntos = std::abs(a.empieza - b.empieza) < 20'000;
        if (!juntos || !a.limpia || !b.limpia) continue;
        double entera = std::max(a.acaba, b.acaba) -
                        std::min(a.empieza, b.empieza);
        tardan[i % pruebas.size()].push_back(entera - a.debe - b.debe);
    }
    // endregion
    double como_esta = 0;
    std::printf("%-27s %6s %8s\n", "", "rondas", "tiempo");
    for (std::size_t i = 0; i < pruebas.size(); i++) {
        auto& tandas = tardan[i];
        std::ranges::sort(tandas);
        double mediana = tandas.at(tandas.size() / 2);
        if (i == 0) como_esta = mediana;
        std::printf("%-27s %6zu %+6.0f %%\n", pruebas[i].que,
                    tandas.size(), 100 * (mediana / como_esta - 1));
    }
}
