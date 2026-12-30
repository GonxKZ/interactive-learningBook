// Un lienzo avisa a quien se haya apuntado cada vez que se pinta en él.
#pragma once
#include <string>
#include <vector>

struct Zona {
    int x, y, ancho, alto;
};

// region: observador
struct Observador {
    virtual ~Observador() = default;
    virtual void ha_cambiado(const Zona& zona) = 0;
};
// endregion

// region: lista
class Lienzo {
public:
    void apunta(Observador& o) { observadores.push_back(&o); }
    void borra(Observador& o) { std::erase(observadores, &o); }

    void pinta(const Zona& zona) {
        // …aquí cambian los píxeles…
        for (std::size_t i = 0; i < observadores.size(); ++i)
            observadores[i]->ha_cambiado(zona);
    }

private:
    std::vector<Observador*> observadores;
};
// endregion
