#pragma once
#include <memory>
#include <mutex>
#include <shared_mutex>
#include "tarifas.h"

// region: cerrojo
class ConCerrojo {
    std::shared_mutex puerta;
    Tarifas* vigente = new Tarifas(0);

public:
    template <class F>
    auto lee(int, F usa) {
        std::shared_lock dentro(puerta);
        return usa(*vigente);
    }
    void publica(Tarifas* nueva) {
        {
            std::unique_lock solo(puerta);
            std::swap(vigente, nueva);
        }
        delete nueva;  // Aquí ya es la vieja.
    }
    ~ConCerrojo() { delete vigente; }
};
// endregion

// region: contar
class Contando {
    std::atomic<std::shared_ptr<Tarifas>> vigente =
        std::make_shared<Tarifas>(0);

public:
    template <class F>
    auto lee(int, F usa) {
        std::shared_ptr<Tarifas> t = vigente.load();
        return usa(*t);
    }
    void publica(Tarifas* nueva) {
        vigente.store(std::shared_ptr<Tarifas>(nueva));
    }
};
// endregion
