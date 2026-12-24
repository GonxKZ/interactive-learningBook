#pragma once
// Medir entre varios hilos en una máquina que está haciendo otras cosas.
#include <algorithm>
#include <atomic>
#include <functional>
#include <pthread.h>
#include <sys/resource.h>
#include <thread>
#include <vector>
#include <x86intrin.h>

// Las veces que el sistema ha sacado a este hilo de su núcleo.
inline long expulsiones() {
    rusage u;
    getrusage(RUSAGE_THREAD, &u);
    return u.ru_nivcsw;
}

// Los tics del reloj que dura una suma detrás de otra, ahora mismo. Van
// de veinte en veinte para que mande la suma y no el salto del bucle.
inline double tics_por_suma() {
    long x = 1;
    const auto antes = __rdtsc();
    for (int k = 0; k < 100; ++k)
        asm volatile(".rept 20\n\tadd $1, %0\n\t.endr" : "+r"(x));
    return static_cast<double>(__rdtsc() - antes) / 2'000;
}

// region: rondas
// Cada ronda la hacen `hilos` a la vez, en núcleos distintos, y las
// maneras se turnan. Si a alguno lo sacan a mitad, la ronda se tira. De
// las que quedan da la mediana, en sumas seguidas.
using Manera = std::function<void(int)>;

inline std::vector<double> compara(int hilos,
                                   const std::vector<Manera>& maneras) {
    struct alignas(64) Suyo {
        unsigned long long empieza = 0, acaba = 0;
        double suma = 1;
        bool entera = false;
    };
    constexpr std::size_t bastantes = 101;
    constexpr int limite = 20'000;
    std::vector<Suyo> suyos(hilos);
    std::vector<std::vector<double>> medidas(maneras.size());
    std::atomic<int> llegan = 0, listos = 0, abierta = -1;
    bool basta = false;

    auto apunta = [&](int ronda) {
        auto empieza = suyos[0].empieza, acaba = suyos[0].acaba;
        bool enteras = true;
        for (const Suyo& s : suyos) {
            enteras = enteras && s.entera;
            empieza = std::min(empieza, s.empieza);
            acaba = std::max(acaba, s.acaba);
        }
        if (enteras)
            medidas[ronda % maneras.size()].push_back(
                static_cast<double>(acaba - empieza) / suyos[0].suma);
        basta = ronda >= limite ||
                std::ranges::all_of(medidas, [](const auto& m) {
                    return m.size() >= bastantes;
                });
    };
    auto hilo = [&](int h) {
        cpu_set_t donde;
        CPU_ZERO(&donde);
        CPU_SET(h, &donde);
        pthread_setaffinity_np(pthread_self(), sizeof donde, &donde);
        for (int ronda = 0;; ++ronda) {
            // El último que llega apunta la ronda anterior y abre esta.
            if (llegan.fetch_add(1) + 1 == hilos) {
                if (ronda > 0) apunta(ronda - 1);
                llegan = 0;
                listos = 0;
                abierta = ronda;
            }
            while (abierta.load() < ronda) std::this_thread::yield();
            if (basta) return;
            Suyo& s = suyos[h];
            const long antes = expulsiones();
            s.suma = tics_por_suma();
            ++listos;
            while (listos.load() < hilos && expulsiones() == antes)
                _mm_pause();
            s.empieza = __rdtsc();
            maneras[ronda % maneras.size()](h);
            s.acaba = __rdtsc();
            s.entera = expulsiones() == antes;
        }
    };
    {
        std::vector<std::jthread> equipo;
        for (int h = 0; h < hilos; ++h) equipo.emplace_back(hilo, h);
    }
    std::vector<double> medianas;
    for (auto& m : medidas) {
        m.push_back(0);  // Para que haya algo si no ha valido ninguna.
        std::ranges::sort(m);
        medianas.push_back(m[m.size() / 2]);
    }
    return medianas;
}
// endregion
