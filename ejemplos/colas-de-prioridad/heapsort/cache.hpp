#pragma once
#include <array>
#include <cstdint>

// region: cache
// Una caché de 32 KiB con 64 conjuntos de 8 líneas, que tira la que lleva más tiempo sin usarse.
class Cache {
public:
    long fallos = 0;

    void mirar(const void* p) {
        const std::uint64_t linea = reinterpret_cast<std::uintptr_t>(p) / 64;
        auto& conjunto = lineas_[linea % 64];
        std::uint64_t anterior = linea;
        for (std::uint64_t& sitio : conjunto) {
            const std::uint64_t estaba = sitio;
            sitio = anterior;
            if (estaba == linea) return;
            anterior = estaba;
        }
        ++fallos;
    }

private:
    std::array<std::array<std::uint64_t, 8>, 64> lineas_{};
};
// endregion

// Un entero que avisa a la caché cada vez que se lee o se escribe.
struct Vigilado {
    static inline Cache cache;
    static inline long comparaciones = 0;
    int valor = 0;

    Vigilado() = default;
    Vigilado(int v) : valor(v) { cache.mirar(this); }
    Vigilado(const Vigilado& o) : valor(o.valor) {
        cache.mirar(&o);
        cache.mirar(this);
    }
    Vigilado& operator=(const Vigilado& o) {
        cache.mirar(&o);
        cache.mirar(this);
        valor = o.valor;
        return *this;
    }
    friend bool operator<(const Vigilado& a, const Vigilado& b) {
        cache.mirar(&a);
        cache.mirar(&b);
        ++comparaciones;
        return a.valor < b.valor;
    }
};
