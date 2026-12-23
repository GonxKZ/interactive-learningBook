// La caja de partículas, con cada fase de un paso partida en trabajos.
#pragma once

#include "en-paralelo.hpp"
#include "trabajos.hpp"

class Caja {
public:
    Caja(const std::vector<Movil>& todas, float lado, int trozos)
        : lado_{lado}, trozos_{trozos}, rejilla_(todas.size(), lado, trozos),
          p_(todas), otra_(todas), fx_(todas.size()), fy_(todas.size()) {}

    // region: para-cada
    // Parte `total` cosas en trozos, los lanza y espera a que acaben.
    void para_cada(Sistema& s, int total, auto hacer) {
        Contador c;
        std::vector<Trabajo> trabajos;
        for (int t = 0; t < trozos_; ++t)
            trabajos.push_back({[=, this] {
                hacer(t, tramo(total, t, trozos_));
            }});
        s.lanzar(std::move(trabajos), c);
        s.esperar(c);
    }
    // endregion

    // region: paso
    void paso(Sistema& s) {
        para_cada(s, p_.cuantas(), [this](int t, Tramo mias) {
            rejilla_.contar(t, mias, [this](int i) {
                return rejilla_.celda_de(p_.x[i], p_.y[i]);
            });
        });
        rejilla_.acumular();
        para_cada(s, p_.cuantas(), [this](int t, Tramo mias) {
            for (int i = mias.desde; i < mias.hasta; ++i)
                otra_.poner(rejilla_.sitio_para(t, i), p_, i);
        });
        std::swap(p_, otra_);
        para_cada(s, rejilla_.celdas(), [this](int, Tramo celdas) {
            for (int c = celdas.desde; c < celdas.hasta; ++c) fuerzas(c);
        });
        para_cada(s, p_.cuantas(), [this](int, Tramo mias) {
            for (int i = mias.desde; i < mias.hasta; ++i) mover(i);
        });
    }
    // endregion

    std::vector<Movil> moviles() const { return p_.moviles(); }
    const Rejilla& rejilla() const { return rejilla_; }

private:
    // region: fuerzas
    // Lee posiciones de las vecinas y solo escribe la fuerza de las suyas.
    void fuerzas(int c) {
        for (int i = rejilla_.inicio[c]; i < rejilla_.inicio[c + 1]; ++i) {
            float fx = 0.0f, fy = 0.0f;
            rejilla_.vecinas(c, [&](int j) {
                if (j == i) return;
                float dx = p_.x[i] - p_.x[j], dy = p_.y[i] - p_.y[j];
                float r2 = dx * dx + dy * dy;
                if (r2 < 1.0f) {
                    float w = 1.0f - r2;
                    float f = RIGIDEZ * w * w;
                    fx = fx + f * dx;
                    fy = fy + f * dy;
                }
            });
            fx_[i] = fx;
            fy_[i] = fy;
        }
    }
    // endregion

    void mover(int i) {
        p_.vx[i] = p_.vx[i] + fx_[i] * DT;
        p_.vy[i] = p_.vy[i] + (fy_[i] - GRAVEDAD) * DT;
        p_.x[i] = p_.x[i] + p_.vx[i] * DT;
        p_.y[i] = p_.y[i] + p_.vy[i] * DT;
        rebotar(p_.x[i], p_.vx[i], lado_);
        rebotar(p_.y[i], p_.vy[i], lado_);
    }

    float lado_;
    int trozos_;
    RejillaEnParalelo rejilla_;
    Particulas p_, otra_;
    Columna<float> fx_, fy_;
};
