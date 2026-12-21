// Lo que comparten todas las versiones y no cambia de una a otra: las constantes, la partida, el
// volcado y el reloj. Cada versión escribe su clase Caja y llama a principal<Caja>.
//
// Todas se usan igual: ./p3 CUANTAS PASOS SEMILLA [HILOS]
// Con «medir» al final, en lugar del volcado escriben diez tiempos, en ns por partícula y paso.
#pragma once

#include <algorithm>
#include <bit>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <new>
#include <string_view>
#include <vector>

constexpr float DENSIDAD = 4.0f, RIGIDEZ = 64.0f, GRAVEDAD = 1.0f, DT = 1.0f / 128.0f;

// Lo que se compara entre versiones.
struct Movil {
    std::uint32_t id;
    float x, y, vx, vy;
};

inline float lado_para(int cuantas) { return std::sqrt(static_cast<float>(cuantas) / DENSIDAD); }

inline std::uint32_t mulberry32(std::uint32_t& estado) {
    std::uint32_t z = (estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}

inline float uniforme(std::uint32_t& estado) {
    return static_cast<float>(mulberry32(estado) >> 8) / 16777216.0f;
}

inline std::vector<Movil> partida(int cuantas, std::uint32_t semilla) {
    float lado = lado_para(cuantas);
    std::vector<Movil> todas(cuantas);
    std::uint32_t estado = semilla, id = 0;
    for (Movil& p : todas) {
        p.id = id++;
        p.x = uniforme(estado) * lado;
        p.y = uniforme(estado) * lado;
        p.vx = uniforme(estado) - 0.5f;
        p.vy = uniforme(estado) - 0.5f;
    }
    return todas;
}

inline void rebotar(float& x, float& v, float lado) {
    if (x < 0.0f) {
        x = -x;
        v = -v;
    }
    if (x > lado) {
        x = (lado + lado) - x;
        v = -v;
    }
}

// Un array que empieza en una línea de caché: hacen falta 64 bytes de alineación.
template <class T>
struct EnLineaDeCache {
    using value_type = T;
    EnLineaDeCache() = default;
    template <class U>
    EnLineaDeCache(const EnLineaDeCache<U>&) {}
    T* allocate(std::size_t n) {
        return static_cast<T*>(::operator new(n * sizeof(T), std::align_val_t{64}));
    }
    void deallocate(T* p, std::size_t) { ::operator delete(p, std::align_val_t{64}); }
    bool operator==(const EnLineaDeCache&) const = default;
};

template <class T>
using Columna = std::vector<T, EnLineaDeCache<T>>;

template <class Caja>
int principal(int argc, char** argv) {
    bool medir = argc > 4 && std::string_view{argv[argc - 1]} == "medir";
    if (medir) --argc;
    if (argc < 4 || argc > 5) {
        std::fprintf(stderr, "uso: %s CUANTAS PASOS SEMILLA [HILOS] [medir]\n", argv[0]);
        return 2;
    }
    int cuantas = std::atoi(argv[1]), pasos = std::atoi(argv[2]);
    auto semilla = static_cast<std::uint32_t>(std::strtoul(argv[3], nullptr, 10));
    int hilos = argc == 5 ? std::atoi(argv[4]) : 1;
    if (cuantas < 1 || cuantas > 1 << 24 || pasos < 0 || hilos < 1 || hilos > 256) {
        std::fprintf(stderr, "de 1 a %d partículas, 0 pasos o más y de 1 a 256 hilos\n", 1 << 24);
        return 2;
    }

    Caja caja(partida(cuantas, semilla), lado_para(cuantas), hilos);
    if (medir) {
        // La primera tanda no se apunta: paga los fallos de página de la primera escritura.
        for (int tanda = 0; tanda <= 10; ++tanda) {
            auto antes = std::chrono::steady_clock::now();
            caja.avanzar(pasos);
            std::chrono::duration<double, std::nano> ns = std::chrono::steady_clock::now() - antes;
            if (tanda > 0) std::printf("%.3f\n", ns.count() / pasos / cuantas);
        }
        return 0;
    }

    caja.avanzar(pasos);
    std::vector<Movil> todas = caja.moviles();
    std::ranges::sort(todas, {}, &Movil::id);
    for (const Movil& p : todas)
        std::printf("%u %08x %08x %08x %08x\n", p.id, std::bit_cast<std::uint32_t>(p.x),
                    std::bit_cast<std::uint32_t>(p.y), std::bit_cast<std::uint32_t>(p.vx),
                    std::bit_cast<std::uint32_t>(p.vy));
    return 0;
}
