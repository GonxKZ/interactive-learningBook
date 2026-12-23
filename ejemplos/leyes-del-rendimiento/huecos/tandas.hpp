#pragma once
#include <algorithm>
#include <atomic>
#include <cstdint>
#include <functional>
#include <numeric>
#include <sched.h>
#include <sys/resource.h>
#include <thread>
#include <vector>
#include <x86intrin.h>

// region: limpia
// Un hilo por procesador, y todos empiezan a la vez. Una tanda vale si
// de principio a fin nadie se ha quedado sin el suyo.
struct alignas(64) Parte {
    long empieza, acaba;  // en marcas del reloj, que es el mismo en todos
    double ciclos;        // los que ha dado ese núcleo entre las dos
    bool entera;
};

inline bool limpia(const std::vector<Parte>& partes, double& tarda) {
    long primero = partes[0].empieza, ultimo = primero, acaba = 0;
    bool enteras = true;
    for (auto& parte : partes) {
        primero = std::min(primero, parte.empieza);
        ultimo = std::max(ultimo, parte.empieza);
        acaba = std::max(acaba, parte.acaba);
        enteras = enteras && parte.entera;
    }
    long marcas = partes[0].acaba - partes[0].empieza;
    tarda = (acaba - primero) * partes[0].ciclos / marcas;
    return enteras && ultimo - primero < (acaba - primero) / 50;
}
// endregion

// Los primeros procesadores son núcleos distintos.
inline std::vector<int> nucleos(int cuantos) {
    std::vector<int> lista(cuantos);
    std::iota(lista.begin(), lista.end(), 0);
    return lista;
}

inline double mediana(const std::vector<double>& en_orden) {
    return en_orden.at(en_orden.size() / 2);
}

inline long cambios() {
    rusage uso;
    getrusage(RUSAGE_THREAD, &uso);
    return uso.ru_nivcsw + uso.ru_nvcsw;
}

inline std::uint64_t ciclos() {
    std::uint32_t bajos, altos;
    // Las vallas hacen que lo de antes haya acabado y lo de después no
    // haya empezado.
    asm volatile("lfence; rdpru; lfence"
                 : "=a"(bajos), "=d"(altos)
                 : "c"(1));
    return std::uint64_t{altos} << 32 | bajos;
}

inline void quedarse_en(int procesador) {
    cpu_set_t uno;
    CPU_ZERO(&uno);
    CPU_SET(procesador, &uno);
    sched_setaffinity(0, sizeof uno, &uno);
}

// Repite `hacer(yo, tanda)` con un hilo en cada procesador de la lista,
// hasta juntar bastantes tandas limpias o acabar el plazo. Devuelve los
// ciclos de cada una, en orden.
inline std::vector<double> tandas(
    const std::vector<int>& procesadores,
    const std::function<void(int, long)>& hacer) {
    const std::size_t bastantes = 500;
    const long limite = __rdtsc() + 60 * 3'800'000'000;
    const int hilos = procesadores.size();
    std::vector<Parte> partes(hilos);
    std::vector<double> buenas;
    std::atomic<int> llegan = 0;
    std::atomic<long> abierta = 0;
    std::atomic<bool> basta = false;

    auto hilo = [&](int yo) {
        quedarse_en(procesadores[yo]);
        for (long tanda = 1;; tanda++) {
            if (llegan.fetch_add(1) + 1 == hilos) {
                double tarda;
                if (tanda > 1 && limpia(partes, tarda))
                    buenas.push_back(tarda);
                basta = buenas.size() >= bastantes ||
                        long(__rdtsc()) > limite;
                llegan = 0;
                abierta = tanda;
            }
            for (int vueltas = 0; abierta < tanda; vueltas++)
                vueltas < 20'000 ? _mm_pause() : (void)sched_yield();
            if (basta) return;
            long antes = cambios(), empieza = __rdtsc(), da = ciclos();
            hacer(yo, tanda);
            double dados = ciclos() - da;
            long acaba = __rdtsc();
            partes[yo] = {empieza, acaba, dados, cambios() == antes};
        }
    };
    {
        std::vector<std::jthread> todos;
        for (int yo = 0; yo < hilos; yo++) todos.emplace_back(hilo, yo);
    }
    std::ranges::sort(buenas);
    return buenas;
}
