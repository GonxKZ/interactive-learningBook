#include <print>
#include <random>

#include "grafo.hpp"

// La misma pregunta, pero cada grupo mide la distancia hasta sí mismo.
bool por_su_cuenta(const std::vector<Punto>& puntos, const Grupo& g, const Ojo& ojo) {
    const Esfera e = envuelve(puntos, g.triangulos);
    return se_nota({g.del_padre.error, e}, ojo) > 1 && se_nota({g.suya.error, e}, ojo) <= 1;
}
int main() {
    const Grafo g{Rosquilla{}};
    std::println("distancia   triángulos   grupos   niveles   rotas");
    const auto corta = [&](const Ojo& ojo, bool juntos = true) {
        Trozo t;
        std::size_t cuantos = 0;
        int menor = 99, mayor = 0;
        for (const Grupo& x : g.grupos)
            if (juntos ? se_dibuja(x, ojo) : por_su_cuenta(g.puntos, x, ojo)) {
                t.append_range(x.triangulos);
                ++cuantos, menor = std::min(menor, x.nivel), mayor = std::max(mayor, x.nivel);
            }
        return std::tuple{t, cuantos, menor, mayor};
    };
    for (const double d : {0.4, 1.0, 3.0, 10.0, 30.0, 100.0, 1000.0}) {
        const auto [t, cuantos, menor, mayor] = corta({{1.35 + d, 0.1, 0}});
        std::println("{:>9.1f}{:>13}{:>9}{:>8}-{}{:>8}", d, t.size(), cuantos, menor, mayor, rotas(t));
    }
    std::mt19937 azar{7};
    std::normal_distribution<double> uno;
    std::size_t mal = 0, solos = 0;
    for (int i = 0; i < 200; ++i) {
        const double lejos = std::exp(uno(azar) + 1);
        const Ojo ojo{{uno(azar) * lejos, uno(azar) * lejos, uno(azar) * lejos}};
        mal += rotas(std::get<0>(corta(ojo)));
        solos += rotas(std::get<0>(corta(ojo, false))) > 0 ? 1 : 0;
    }
    std::println("\n200 cámaras al azar");
    std::println("con la medida del padre, la misma para los hermanos: {} aristas rotas", mal);
    std::println("si cada grupo mide la distancia por su cuenta: {} dibujos con grietas", solos);
}
