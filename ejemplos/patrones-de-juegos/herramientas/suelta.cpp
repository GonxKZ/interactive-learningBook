// La misma herramienta, hablando ella con todo el juego.
#include "grafico.hpp"
#include "mundo.hpp"
#include "sonido.hpp"

// region: suelta
class ImanSuelto {
public:
    void usa() {
        const auto gancho = mundo::gancho();
        if (!mundo::hay_hierro(gancho)) {
            sonido::pon("zumbido", 0.3F);
            return;
        }
        sonido::pon("golpe", 1);
        grafico::chispas(gancho.x, gancho.y, 40);
        mundo::empuja(gancho, -20);
    }
};
// endregion
void usa_uno() { ImanSuelto{}.usa(); }
