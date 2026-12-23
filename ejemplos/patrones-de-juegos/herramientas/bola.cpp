#include "herramienta.hpp"

// region: bola
class Bola final : public Herramienta {
    void usa() override {
        suena("silbido", 0.6F);
        empuja(300);
    }
};
// endregion
Herramienta* nueva_bola() { return new Bola; }
