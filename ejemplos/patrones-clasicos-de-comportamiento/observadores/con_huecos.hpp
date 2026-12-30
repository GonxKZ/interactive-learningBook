// El vector, cuando alguien se puede ir en mitad de un aviso.
#pragma once
#include <algorithm>
#include "lienzo.hpp"

// region: huecos
class LienzoConHuecos {
public:
    void apunta(Observador& o) { observadores.push_back(&o); }
    void borra(Observador& o) {
        std::ranges::replace(observadores, &o, nullptr);
        quita_huecos();
    }
    void pinta(const Zona& zona) {
        ++recorridos;
        for (std::size_t i = 0; i < observadores.size(); ++i)
            if (Observador* o = observadores[i]) o->ha_cambiado(zona);
        --recorridos;
        quita_huecos();
    }

private:
    void quita_huecos() {
        if (recorridos == 0) std::erase(observadores, nullptr);
    }
    std::vector<Observador*> observadores;
    int recorridos = 0;  // puede haber uno dentro de otro
};
// endregion
