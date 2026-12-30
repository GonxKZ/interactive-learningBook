#pragma once
#include <string>

enum class Tecla { ninguna, izquierda, derecha };

// region: pez
class Pez {
public:
    void actualiza(Tecla pulsada, float lado) {
        if (dormido_ == 0) {
            if (pulsada == Tecla::izquierda) vx_ -= 1;
            if (pulsada == Tecla::derecha) vx_ += 1;
        }
        x_ += vx_;
        if (x_ < 0 || x_ > lado) {
            x_ = x_ < 0 ? 0 : lado;
            vx_ = -vx_ / 2;
            if (postura_ != 'z') altavoz_ += "toc ", postura_ = '!';
            dormido_ = 0;
        } else if (vx_ == 0 && ++quieto_ > 2) {
            dormido_ = 1, postura_ = 'z';
        } else {
            postura_ = vx_ < 0 ? '<' : '>';
        }
    }
    // Y así hasta donde haga falta: comer, crecer, pelearse, guardarse…
    // endregion
    float x() const { return x_; }
    char postura() const { return postura_; }
    const std::string& altavoz() const { return altavoz_; }

private:
    float x_ = 2, vx_ = 0;
    int dormido_ = 0, quieto_ = 0;
    char postura_ = '>';
    std::string altavoz_;
};
