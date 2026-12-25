// P5 · Que vectorice el compilador. El bucle de dentro recorre las partículas i de una celda y deja
// quieta a la vecina j. Así cada carril del registro lleva una partícula distinta, y cada una suma
// sus fuerzas en el mismo orden que antes.
//
// Con -fopt-info-vec-optimized, GCC dice qué bucles ha vectorizado y con cuántos bytes. Del de las fuerzas
// hace tres, de dieciséis, de ocho y de cuatro partículas, y al ejecutar usa los que quepan. En una celda
// hay unas cuatro, y con esta densidad casi nunca dieciséis: el más ancho no llega a entrar.
#include "columnas.hpp"
#include "rejilla.hpp"

// region: selecciona
inline void rebotar_sin_saltos(float& x, float& v, float lado) {
    bool antes = x < 0.0f;
    x = antes ? -x : x;
    v = antes ? -v : v;
    bool despues = x > lado;
    x = despues ? (lado + lado) - x : x;
    v = despues ? -v : v;
}
// endregion

// region: vecina
// Lo que la partícula j empuja a las que van de desde a hasta - 1. Con __restrict__ prometemos que las
// cuatro columnas no se pisan. Sin esa promesa, escribir en fx podría cambiar x, y GCC lo comprueba cada vez
// que entra. fx[i] se lee antes de elegir: si se lee solo en una de las dos ramas, GCC 15 no se fía y también
// lo comprueba.
static void empujar(int j, int desde, int hasta, const float* __restrict__ x, const float* __restrict__ y,
                    float* __restrict__ fx, float* __restrict__ fy) {
    float xj = x[j], yj = y[j];
    for (int i = desde; i < hasta; ++i) {
        float dx = x[i] - xj, dy = y[i] - yj;
        float r2 = dx * dx + dy * dy;
        float w = 1.0f - r2;
        float f = RIGIDEZ * w * w;
        bool cuenta = (r2 < 1.0f) & (i != j);
        float fxi = fx[i], fyi = fy[i];
        fx[i] = cuenta ? fxi + f * dx : fxi;
        fy[i] = cuenta ? fyi + f * dy : fyi;
    }
}
// endregion

static void mover_columnas(int cuantas, float lado, float* __restrict__ x, float* __restrict__ y,
                           float* __restrict__ vx, float* __restrict__ vy, const float* __restrict__ fx,
                           const float* __restrict__ fy) {
    for (int i = 0; i < cuantas; ++i) {
        vx[i] = vx[i] + fx[i] * DT;
        vy[i] = vy[i] + (fy[i] - GRAVEDAD) * DT;
        x[i] = x[i] + vx[i] * DT;
        y[i] = y[i] + vy[i] * DT;
        rebotar_sin_saltos(x[i], vx[i], lado);
        rebotar_sin_saltos(y[i], vy[i], lado);
    }
}

class Caja {
    float lado_;
    Rejilla rejilla_;
    Particulas p_, otra_;
    Columna<float> fx_, fy_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int)
        : lado_{lado}, rejilla_(todas.size(), lado), p_(todas), otra_(todas), fx_(todas.size()), fy_(todas.size()) {}

    void avanzar(int pasos) {
        for (int k = 0; k < pasos; ++k) {
            ordenar();
            fuerzas();
            mover_columnas(p_.cuantas(), lado_, p_.x.data(), p_.y.data(), p_.vx.data(), p_.vy.data(), fx_.data(),
                           fy_.data());
        }
    }

    std::vector<Movil> moviles() const { return p_.moviles(); }

private:
    void ordenar() {
        rejilla_.repartir([&](int i) { return rejilla_.celda_de(p_.x[i], p_.y[i]); });
        for (int i = 0; i < p_.cuantas(); ++i) otra_.poner(rejilla_.sitio[i], p_, i);
        std::swap(p_, otra_);
    }

    // region: fuerzas
    void fuerzas() {
        std::ranges::fill(fx_, 0.0f);
        std::ranges::fill(fy_, 0.0f);
        for (int c = 0; c < rejilla_.celdas(); ++c)
            rejilla_.vecinas(c, [&](int j) {
                empujar(j, rejilla_.inicio[c], rejilla_.inicio[c + 1], p_.x.data(), p_.y.data(), fx_.data(),
                        fy_.data());
            });
    }
    // endregion
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
