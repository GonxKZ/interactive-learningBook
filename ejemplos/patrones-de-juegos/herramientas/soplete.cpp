#include "herramienta.hpp"

class Soplete final : public Herramienta {
    void usa() override {
        suena("llama", 0.5F);
        echa_chispas(hay_hierro() ? 200 : 10);
    }
};
Herramienta* nuevo_soplete() { return new Soplete; }
