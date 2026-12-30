#include <print>
#include <string>
#include <vector>
#include "falla.hpp"

// region: lote
// Cada masa va con el nombre de su misma posición.
class Lote {
public:
    void meter_a_medias(double masa, const std::string& nombre) {
        masas_.push_back(masa);
        nombres_.push_back(nombre);
    }

    void meter(double masa, const std::string& nombre) {
        masas_.push_back(masa);
        try {
            nombres_.push_back(nombre);
        } catch (...) {
            masas_.pop_back();
            throw;
        }
    }

    void meter_varias(const Lote& otro) {
        for (std::size_t i = 0; i < otro.masas_.size(); ++i)
            meter(otro.masas_[i], otro.nombres_[i]);
    }

    void intercambiar(Lote& otro) noexcept {
        masas_.swap(otro.masas_);
        nombres_.swap(otro.nombres_);
    }

    void escribir() const { std::println("{} masas y {} nombres", masas_.size(), nombres_.size()); }

private:
    std::vector<double> masas_;
    std::vector<std::string> nombres_;
};
// endregion

// region: probar
// Repite la operación negando cada vez una petición más tarde.
void probar(const char* titulo, void (*operacion)(Lote&, Lote&)) {
    std::println("{}", titulo);
    bool ha_fallado = true;
    for (int n = 0; ha_fallado; ++n) {
        Lote lote, nuevas;
        for (int i = 0; i < 2; ++i) {
            lote.meter(1.0, "una partícula con el nombre largo");
            nuevas.meter(2.0, "otra que tampoco lo tiene corto");
        }
        concedidas = n;
        try {
            operacion(lote, nuevas);
            ha_fallado = false;
        } catch (const std::bad_alloc&) {
        }
        concedidas = -1;
        std::print("  {}  ", ha_fallado ? "falla  " : "va bien");
        lote.escribir();
    }
}
// endregion

const std::string tardia = "una partícula que llega tarde";

void a_medias(Lote& lote, Lote&) { lote.meter_a_medias(3.0, tardia); }
void una(Lote& lote, Lote&) { lote.meter(3.0, tardia); }
void varias(Lote& lote, Lote& nuevas) { lote.meter_varias(nuevas); }
void cambiar(Lote& lote, Lote& nuevas) { lote.intercambiar(nuevas); }

int main() {
    probar("meter_a_medias", a_medias);
    probar("meter", una);
    probar("meter_varias", varias);
    probar("intercambiar", cambiar);
}
