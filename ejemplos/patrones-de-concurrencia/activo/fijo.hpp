#pragma once
#include <array>
#include <atomic>
#include <semaphore>
#include <thread>

#include "analista.hpp"

// region: fijo
class AnalistaFijo {
public:
    static constexpr std::uint32_t SITIOS = 64;

    // Devuelve el sitio donde aparecerá la respuesta. Hay que recogerlas en
    // el mismo orden en que se encargaron.
    std::uint32_t analiza(Posicion p) {
        libres_.acquire();  // si están todos ocupados, espera
        const std::uint32_t mio = puestos_++ % SITIOS;
        sitio_[mio].posicion = p;
        sitio_[mio].lista.store(false, std::memory_order_relaxed);
        encargados_.release();
        return mio;
    }
    int recoge(std::uint32_t cual) {
        sitio_[cual].lista.wait(false);
        const int puntos = sitio_[cual].puntos;
        libres_.release();
        return puntos;
    }

private:
    void trabaja(std::stop_token fin) {
        for (std::uint32_t i = 0;; ++i) {
            encargados_.acquire();
            if (fin.stop_requested()) return;
            Sitio& este = sitio_[i % SITIOS];
            este.puntos = puntua(este.posicion);
            este.lista.store(true);
            este.lista.notify_one();
        }
    }
    struct Sitio {
        Posicion posicion = 0;
        int puntos = 0;
        std::atomic<bool> lista = false;
    };
    std::array<Sitio, SITIOS> sitio_;
    std::uint32_t puestos_ = 0;  // solo lo toca quien encarga
    std::counting_semaphore<SITIOS> libres_{SITIOS}, encargados_{0};
    std::jthread hilo_{[this](std::stop_token fin) { trabaja(fin); }};

public:
    ~AnalistaFijo() {
        hilo_.request_stop();
        encargados_.release();
    }
};
// endregion
