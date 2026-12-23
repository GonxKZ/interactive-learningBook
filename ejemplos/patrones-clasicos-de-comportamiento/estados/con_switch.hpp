#pragma once
#include "comun.hpp"

// region: switch
class RatonConSwitch {
public:
    void ocurre(Suceso s, Punto p, Diario& diario) {
        switch (estado) {
            case Estado::quieto:
                if (s == Suceso::pulsa) {
                    desde = p;
                    estado = Estado::apretado;
                }
                break;
            case Estado::apretado:
                if (s == Suceso::mueve) {
                    puntos = {desde, p};
                    estado = Estado::trazando;
                } else if (s == Suceso::suelta) {
                    diario.apunta("un punto");
                    estado = Estado::quieto;
                } else if (s == Suceso::escape) {
                    estado = Estado::quieto;
                }
                break;
            case Estado::trazando:
                if (s == Suceso::mueve) {
                    puntos.push_back(p);
                } else if (s == Suceso::suelta) {
                    diario.apunta(un_trazo(puntos.size()));
                    estado = Estado::quieto;
                } else if (s == Suceso::escape) {
                    estado = Estado::quieto;
                }
                break;
        }
    }

private:
    enum class Estado { quieto, apretado, trazando };
    Estado estado = Estado::quieto;
    Punto desde{};              // solo vale en apretado
    std::vector<Punto> puntos;  // solo vale en trazando
};
// endregion
