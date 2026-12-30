#include "herramienta.hpp"

#include "grafico.hpp"
#include "mundo.hpp"
#include "sonido.hpp"

// region: base
void Herramienta::pulsa() {
    if (espera_ > 0) return;
    usa();
    espera_ = 30;
}
void Herramienta::suena(std::string_view cual, float volumen) {
    sonido::pon(std::string{cual}, volumen);
}
void Herramienta::echa_chispas(int cuantas) {
    const auto [x, y] = mundo::gancho();
    grafico::chispas(x, y, cuantas);
}
// endregion
void Herramienta::empuja(float fuerza) {
    mundo::empuja(mundo::gancho(), fuerza);
}
bool Herramienta::hay_hierro() const {
    return mundo::hay_hierro(mundo::gancho());
}
