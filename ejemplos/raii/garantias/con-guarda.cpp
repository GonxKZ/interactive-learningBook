#include <print>
#include <string>
#include <vector>
#include "falla.hpp"

template <class Accion>
class Guarda {
public:
    explicit Guarda(Accion accion) : accion_{accion} {}
    ~Guarda() {
        if (activa_) accion_();
    }
    void desactivar() { activa_ = false; }
    Guarda(const Guarda&) = delete;
    Guarda& operator=(const Guarda&) = delete;

private:
    Accion accion_;
    bool activa_ = true;
};

// region: lote
class Lote {
public:
    void meter(double masa, const std::string& nombre) {
        masas_.push_back(masa);
        Guarda quitar{[&] { masas_.pop_back(); }};
        nombres_.push_back(nombre);
        quitar.desactivar();
    }

    // O entran todas o no entra ninguna.
    void meter_varias(const Lote& otro) {
        Lote copia{*this};
        for (std::size_t i = 0; i < otro.masas_.size(); ++i)
            copia.meter(otro.masas_[i], otro.nombres_[i]);
        masas_.swap(copia.masas_);
        nombres_.swap(copia.nombres_);
    }
    // endregion

    void escribir() const { std::println("{} masas y {} nombres", masas_.size(), nombres_.size()); }

private:
    std::vector<double> masas_;
    std::vector<std::string> nombres_;
};

const std::string tardia = "una partícula que llega tarde";

void una(Lote& lote, const Lote&) { lote.meter(3.0, tardia); }
void varias(Lote& lote, const Lote& nuevas) { lote.meter_varias(nuevas); }

void probar(const char* titulo, void (*operacion)(Lote&, const Lote&)) {
    std::println("{}", titulo);
    bool ha_fallado = true;
    for (int n = 0; ha_fallado; ++n) {
        Lote lote;
        for (int i = 0; i < 2; ++i) lote.meter(1.0, "una partícula con el nombre largo");
        const Lote nuevas{lote};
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

int main() {
    probar("meter", una);
    probar("meter_varias", varias);
}
