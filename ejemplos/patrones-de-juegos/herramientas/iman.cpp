#include "herramienta.hpp"

// region: iman
class Iman final : public Herramienta {
    void usa() override {
        if (!hay_hierro()) {
            suena("zumbido", 0.3F);
            return;
        }
        suena("golpe", 1);
        echa_chispas(40);
        empuja(-20);
    }
};
// endregion
Herramienta* nuevo_iman() { return new Iman; }
