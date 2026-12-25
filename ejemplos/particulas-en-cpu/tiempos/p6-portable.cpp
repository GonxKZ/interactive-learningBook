// P6, con la biblioteca de C++. Las mismas cuentas escritas con std::experimental::simd (TS 2), que
// compila para el ancho de cualquier procesador. El <simd> de C++26 no está en GCC 15.
#include <experimental/simd>

#include "columnas.hpp"
#include "rejilla.hpp"

namespace stdx = std::experimental;
using Reales = stdx::native_simd<float>;
constexpr int ANCHO = Reales::size();

class Caja {
    float lado_;
    Rejilla rejilla_;
    Particulas p_, otra_;
    Columna<float> fx_, fy_;

public:
    // Las columnas de fuerzas llevan un registro de más: se escriben enteras, y lo que sobra no se lee.
    Caja(const std::vector<Movil>& todas, float lado, int)
        : lado_{lado}, rejilla_(todas.size(), lado), p_(todas), otra_(todas), fx_(todas.size() + ANCHO),
          fy_(todas.size() + ANCHO) {}

    void avanzar(int pasos) {
        for (int k = 0; k < pasos; ++k) {
            ordenar();
            for (int c = 0; c < rejilla_.celdas(); ++c)
                for (int i = rejilla_.inicio[c]; i < rejilla_.inicio[c + 1]; i += ANCHO)
                    fuerzas(c, i, std::min(ANCHO, rejilla_.inicio[c + 1] - i));
            mover();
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
    void fuerzas(int c, int i, int usados) {
        Reales xi([&](int k) { return k < usados ? p_.x[i + k] : 0.0f; });
        Reales yi([&](int k) { return k < usados ? p_.y[i + k] : 0.0f; });
        Reales suma_x = 0.0f, suma_y = 0.0f;
        const Reales carril([](int k) { return static_cast<float>(k); });

        rejilla_.vecinas(c, [&](int j) {
            Reales dx = xi - p_.x[j], dy = yi - p_.y[j];
            Reales r2 = dx * dx + dy * dy;
            Reales w = 1.0f - r2;
            Reales f = RIGIDEZ * w * w;
            auto cuenta = r2 < 1.0f && carril < static_cast<float>(usados) && carril != static_cast<float>(j - i);
            stdx::where(cuenta, suma_x) = suma_x + f * dx;
            stdx::where(cuenta, suma_y) = suma_y + f * dy;
        });
        // Lo que se escribe de más lo pisa la celda siguiente, que se calcula después.
        suma_x.copy_to(&fx_[i], stdx::element_aligned);
        suma_y.copy_to(&fy_[i], stdx::element_aligned);
    }
    // endregion

    void mover() {
        for (int i = 0; i < p_.cuantas(); ++i) {
            p_.vx[i] = p_.vx[i] + fx_[i] * DT;
            p_.vy[i] = p_.vy[i] + (fy_[i] - GRAVEDAD) * DT;
            p_.x[i] = p_.x[i] + p_.vx[i] * DT;
            p_.y[i] = p_.y[i] + p_.vy[i] * DT;
            rebotar(p_.x[i], p_.vx[i], lado_);
            rebotar(p_.y[i], p_.vy[i], lado_);
        }
    }
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
