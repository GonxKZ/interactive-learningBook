// La caja de partículas de siempre, con cuerdas de diez. Cada cuerda son nueve barras.
#include <print>
#include "rejilla.hpp"

struct Particula {
    std::uint32_t id;
    float x, y, vx, vy;
};

struct Barra {
    std::uint32_t a, b;  // identificadores
};

constexpr float LARGO = 0.4f;

struct Cuenta {
    long parejas = 0, barras = 0, lejos = 0;
};

class Caja {
    float lado_;
    Rejilla rejilla_;
    std::vector<Particula> p_, otra_;
    std::vector<float> fx_, fy_;
    std::vector<int> donde_;  // en qué sitio del array está cada identificador
    std::vector<Barra> barras_;

public:
    Cuenta cuenta;

    Caja(int cuantas, bool con_cuerdas)
        : lado_{lado_para(cuantas)}, rejilla_(cuantas, lado_), otra_(cuantas), fx_(cuantas), fy_(cuantas), donde_(cuantas) {
        for (const auto& [id, x, y, vx, vy] : partida(cuantas, 7)) p_.push_back({id, x, y, vx, vy});
        if (!con_cuerdas) return;
        // Cada cuerda empieza donde su primera partícula, y las demás se ponen al lado.
        for (std::uint32_t i = 1; i < p_.size(); ++i) {
            if (i % 10 == 0) continue;
            float paso = p_[i - i % 10].x < lado_ / 2 ? LARGO : -LARGO;
            p_[i].x = p_[i - 1].x + paso;
            p_[i].y = p_[i - 1].y;
            barras_.push_back({i - 1, i});
        }
    }

    void avanzar(int pasos, int vueltas) {
        for (int k = 0; k < pasos; ++k) {
            ordenar();
            fuerzas();
            mover();
            // region: vueltas
            for (int v = 0; v < vueltas; ++v)
                for (const Barra& barra : barras_) estirar(barra);
            // endregion
        }
    }

    // Lo que se ha alargado o encogido la barra que peor está, en tanto por ciento.
    float la_peor() const {
        float peor = 0;
        for (const Barra& b : barras_) {
            const Particula &p = p_[donde_[b.a]], &q = p_[donde_[b.b]];
            peor = std::max(peor, std::abs(std::hypot(p.x - q.x, p.y - q.y) - LARGO) / LARGO);
        }
        return 100 * peor;
    }

private:
    // region: ordenar
    void ordenar() {
        rejilla_.repartir([&](int i) {
            return rejilla_.celda_de(p_[i].x, p_[i].y);
        });
        for (int i = 0; i < std::ssize(p_); ++i) {
            otra_[rejilla_.sitio[i]] = p_[i];
            donde_[p_[i].id] = rejilla_.sitio[i];
        }
        std::swap(p_, otra_);
    }
    // endregion

    void fuerzas() {
        for (int c = 0; c < rejilla_.celdas(); ++c)
            for (int i = rejilla_.inicio[c]; i < rejilla_.inicio[c + 1]; ++i) {
                float fx = 0.0f, fy = 0.0f;
                rejilla_.vecinas(c, [&](int j) {
                    if (j == i) return;
                    ++cuenta.parejas;
                    float dx = p_[i].x - p_[j].x, dy = p_[i].y - p_[j].y;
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

    void mover() {
        for (int i = 0; i < std::ssize(p_); ++i) {
            Particula& p = p_[i];
            p.vx = p.vx + fx_[i] * DT;
            p.vy = p.vy + (fy_[i] - GRAVEDAD) * DT;
            p.x = p.x + p.vx * DT;
            p.y = p.y + p.vy * DT;
            rebotar(p.x, p.vx, lado_);
            rebotar(p.y, p.vy, lado_);
        }
    }

    void apuntar(const Barra& barra) {
        ++cuenta.barras;
        // Con 20 bytes por partícula, a más de tres sitios están seguro en otra línea.
        cuenta.lejos += std::abs(donde_[barra.a] - donde_[barra.b]) > 3;
    }

    // region: estirar
    void estirar(const Barra& barra) {
        Particula& p = p_[donde_[barra.a]];
        Particula& q = p_[donde_[barra.b]];
        apuntar(barra);

        float dx = p.x - q.x, dy = p.y - q.y;
        float mide = std::sqrt(dx * dx + dy * dy);
        if (mide == 0) return;
        float parte = (mide - LARGO) / mide / 2;  // la mitad cada una
        mover_a(p, -dx * parte, -dy * parte);
        mover_a(q, dx * parte, dy * parte);
    }

    void mover_a(Particula& p, float dx, float dy) {
        p.x += dx;
        p.y += dy;
        p.vx += dx / DT;  // lo que se ha movido cuenta como velocidad
        p.vy += dy / DT;
    }
    // endregion
};

int main() {
    constexpr int CUANTAS = 10'000, PASOS = 256;
    std::println("vueltas   parejas miradas   barras por paso   la peor barra");
    for (int vueltas : {0, 1, 5, 20}) {
        Caja caja(CUANTAS, true);
        caja.avanzar(PASOS, vueltas);
        std::println("{:7}{:18}{:18}{:14.1f} %", vueltas, caja.cuenta.parejas / PASOS, caja.cuenta.barras / PASOS,
                     caja.la_peor());
        if (vueltas == 20)
            std::println("barras con las dos partículas en líneas distintas: {:.0f} %",
                         100.0 * caja.cuenta.lejos / caja.cuenta.barras);
    }
}
