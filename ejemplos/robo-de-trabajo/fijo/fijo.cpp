#include <algorithm>
#include <ctime>
#include <functional>
#include <print>
#include <thread>
#include <vector>

#include "dibujo.h"

constexpr int hilos = 8;

double cpu_ms() {
    timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return static_cast<double>(t.tv_sec) * 1e3
         + static_cast<double>(t.tv_nsec) / 1e6;
}

std::vector<double> reparte(std::function<void(int)> parte) {
    std::vector<double> tiempo(hilos);
    std::vector<std::jthread> grupo;
    for (int h = 0; h < hilos; ++h)
        grupo.emplace_back([&, h] {
            const double antes = cpu_ms();
            parte(h);
            tiempo[static_cast<std::size_t>(h)] = cpu_ms() - antes;
        });
    grupo.clear();
    return tiempo;
}

void cuenta(const char* nombre, const std::vector<double>& t) {
    const double mas = std::ranges::max(t);
    double suma = 0;
    std::print("{:<14}", nombre);
    for (double x : t) {
        std::print("{:>5.0f} %", 100 * x / mas);
        suma += x;
    }
    std::println("{:>8.1f}", suma / mas);
}

volatile long guarda;

int main() {
    std::print("{:<14}", "trabaja");
    for (int h = 0; h < hilos; ++h) std::print("{:>7}", h);
    std::println("{:>8}", "veces");

    // region: franjas
    cuenta("franjas", reparte([](int h) {
        const int alto = lado / hilos;
        for (int f = h * alto; f < (h + 1) * alto; ++f)
            guarda = pinta(f, 0, lado);
    }));
    // endregion
    cuenta("alternas", reparte([](int h) {
        for (int f = h; f < lado; f += hilos) guarda = pinta(f, 0, lado);
    }));
}
