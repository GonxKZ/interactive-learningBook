// Lo justo para parar un trabajo a la mitad y seguirlo desde otro hilo.
#pragma once

#include <cstddef>
#include <memory>
#include <thread>

extern "C" void cambia(void** guarda, void* sigue);  // cambia.S

class Fibra {
public:
    explicit Fibra(void (*empieza)()) {
        void** p = reinterpret_cast<void**>(pila.get() + bytes);
        *--p = nullptr;
        *--p = reinterpret_cast<void*>(empieza);
        for (int i = 0; i < 6; ++i) *--p = nullptr;
        suya = p;
    }
    // Corre en este hilo hasta que cede.
    void seguir() { cambia(&la_del_hilo, suya); }
    void ceder() { cambia(&suya, la_del_hilo); }

private:
    static constexpr std::size_t bytes = 64 * 1024;
    std::unique_ptr<std::byte[]> pila = std::make_unique<std::byte[]>(bytes);
    void* suya = nullptr;
    void* la_del_hilo = nullptr;
};

inline void en_otro_hilo(auto hacer) { std::thread{hacer}.join(); }
