#pragma once
#include "comun.hpp"

class RatonConFijos;

// region: estado
struct Fijo {
    virtual ~Fijo() = default;
    virtual void entra(Punto) {}
    virtual Fijo* ocurre(RatonConFijos&, Suceso, Punto, Diario&) = 0;
};
// endregion

struct QuietoFijo : Fijo {
    Fijo* ocurre(RatonConFijos&, Suceso, Punto, Diario&) override;
};

struct ApretadoFijo : Fijo {
    void entra(Punto p) override { desde = p; }
    Fijo* ocurre(RatonConFijos&, Suceso, Punto, Diario&) override;
    Punto desde{};
};

// region: trazando
struct TrazandoFijo : Fijo {
    void entra(Punto p) override {
        puntos.clear();
        puntos.push_back(p);
    }
    Fijo* ocurre(RatonConFijos&, Suceso, Punto, Diario&) override;
    std::vector<Punto> puntos;
};
// endregion

// region: raton
class RatonConFijos {
public:
    void ocurre(Suceso s, Punto p, Diario& diario) {
        if (Fijo* otro = ahora->ocurre(*this, s, p, diario)) {
            ahora = otro;
            ahora->entra(p);
        }
    }
    QuietoFijo quieto;
    ApretadoFijo apretado;
    TrazandoFijo trazando;

private:
    Fijo* ahora = &quieto;
};
// endregion

inline Fijo* QuietoFijo::ocurre(RatonConFijos& r, Suceso s, Punto, Diario&) {
    return s == Suceso::pulsa ? &r.apretado : nullptr;
}

inline Fijo* ApretadoFijo::ocurre(RatonConFijos& r, Suceso s, Punto,
                                  Diario& diario) {
    if (s == Suceso::pulsa) return nullptr;
    if (s == Suceso::mueve) return &r.trazando;
    if (s == Suceso::suelta) diario.apunta("un punto");
    return &r.quieto;
}

inline Fijo* TrazandoFijo::ocurre(RatonConFijos& r, Suceso s, Punto p,
                                  Diario& diario) {
    if (s == Suceso::pulsa) return nullptr;
    if (s == Suceso::mueve) {
        puntos.push_back(p);
        return nullptr;
    }
    if (s == Suceso::suelta) diario.apunta(un_trazo(puntos.size() + 1));
    return &r.quieto;
}
