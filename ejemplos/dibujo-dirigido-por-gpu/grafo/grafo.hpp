// El grafo de grupos de triángulos, con el detalle de cada uno.
#pragma once
#include <limits>

#include "malla.hpp"

constexpr std::size_t CABEN = 128;   // triángulos en un grupo
constexpr std::size_t JUNTOS = 4;    // grupos que se simplifican a la vez

struct Medida {      // cuánto se aparta un trozo, y dónde está
    double error = 0;
    Esfera esfera{};
};

struct Grupo {
    Trozo triangulos;
    int nivel;
    Medida suya, del_padre;  // la del padre es la misma en los hermanos
    int hermanos = -1;       // con quiénes se simplificó
    int hijos = -1;          // de quiénes salió
};

inline Esfera envuelve(const std::vector<Punto>& puntos, const Trozo& t) {
    Punto suma{0, 0, 0};
    for (const Triangulo& a : t)
        for (const int v : a) suma = suma + puntos[v];
    Esfera e{suma * (1.0 / static_cast<double>(3 * t.size())), 0};
    for (const Triangulo& a : t)
        for (const int v : a) e.radio = std::max(e.radio, largo(puntos[v] - e.centro));
    return e;
}

// Junta los grupos de JUNTOS en JUNTOS, con los que más aristas compartan.
inline std::vector<std::vector<int>> agrupa(const std::vector<Grupo>& todos, const std::vector<int>& nivel) {
    std::map<Arista, std::vector<int>> de;
    for (const int g : nivel)
        for (const auto& [par, cuantos] : aristas(todos[g].triangulos))
            if (cuantos == 1) de[par].push_back(g);
    std::map<int, std::map<int, int>> comparten;
    for (const auto& [_, dos] : de)
        if (dos.size() == 2) ++comparten[dos[0]][dos[1]], ++comparten[dos[1]][dos[0]];
    std::set<int> libres(nivel.begin(), nivel.end());
    std::vector<std::vector<int>> juntos;
    while (!libres.empty()) {
        std::vector<int> estos{*libres.begin()};
        libres.erase(libres.begin());
        while (estos.size() < JUNTOS) {
            std::map<int, int> votos;
            for (const int g : estos)
                for (const auto& [otro, n] : comparten[g])
                    if (libres.contains(otro)) votos[otro] += n;
            if (votos.empty()) break;
            const int mejor = std::ranges::max_element(votos, {}, [](const auto& v) { return v.second; })->first;
            estos.push_back(mejor);
            libres.erase(mejor);
        }
        juntos.push_back(estos);
    }
    return juntos;
}

struct Grafo {
    std::vector<Punto> puntos;
    std::vector<Grupo> grupos;
    std::vector<std::vector<int>> familias;  // los que se simplificaron juntos

    explicit Grafo(const Rosquilla& r) : puntos{r.puntos} {
        std::vector<int> nivel = anade(r.triangulos, 0, {0, {}}, -1);
        // region: construye
        for (int n = 1; nivel.size() > 1; ++n) {
            std::vector<int> siguiente;
            for (const std::vector<int>& cuatro : agrupa(grupos, nivel)) {
                const Trozo junto = reune(cuatro);
                const Trozo mitad = simplifica(
                    puntos, junto, junto.size() / 2, borde(junto));
                const Medida m = apunta(cuatro, junto, mitad);
                for (const int g : anade(mitad, n, m, familia()))
                    siguiente.push_back(g);
            }
            if (siguiente.size() >= nivel.size()) break;
            nivel = siguiente;
        }
        // endregion
    }

private:
    int familia() const { return static_cast<int>(familias.size()) - 1; }
    Trozo reune(const std::vector<int>& cuatro) const {
        Trozo t;
        for (const int g : cuatro) t.append_range(grupos[g].triangulos);
        return t;
    }
    // El error de un padre nunca es menor que el de sus hijos.
    Medida apunta(const std::vector<int>& cuatro, const Trozo& junto, const Trozo& mitad) {
        const double error = se_aparta(puntos, junto, mitad);
        Medida m{error, envuelve(puntos, junto)};
        for (const int g : cuatro) {
            const Medida& h = grupos[g].suya;
            m.error = std::max(m.error, h.error + error);
            m.esfera.radio = std::max(m.esfera.radio, largo(h.esfera.centro - m.esfera.centro) + h.esfera.radio);
        }
        familias.push_back(cuatro);
        for (const int g : cuatro) grupos[g].del_padre = m, grupos[g].hermanos = familia();
        return m;
    }
    std::vector<int> anade(const Trozo& t, int nivel, const Medida& m, int hijos) {
        std::vector<Trozo> trozos;
        parte(puntos, t, CABEN, trozos);
        std::vector<int> nuevos;
        for (Trozo& uno : trozos) {
            nuevos.push_back(static_cast<int>(grupos.size()));
            const Medida suya = hijos < 0 ? Medida{0, envuelve(puntos, uno)} : m;
            grupos.push_back({std::move(uno), nivel, suya, {std::numeric_limits<double>::infinity(), {}}, -1, hijos});
        }
        return nuevos;
    }
};

struct Ojo {
    Punto donde;
    double pixeles = 1080 / (2 * std::tan(0.4363323));  // 50° en vertical
};

// region: corte
// Los píxeles que se aparta, vistos desde el punto más cercano.
inline double se_nota(const Medida& m, const Ojo& ojo) {
    if (m.error == 0) return 0;
    const double lejos = largo(m.esfera.centro - ojo.donde) - m.esfera.radio;
    if (lejos <= 0) return std::numeric_limits<double>::infinity();
    return m.error / lejos * ojo.pixeles;
}

inline bool se_dibuja(const Grupo& g, const Ojo& ojo) {
    return se_nota(g.del_padre, ojo) > 1 && se_nota(g.suya, ojo) <= 1;
}
// endregion

// Las aristas que no tienen un triángulo a cada lado: por ahí se ve el fondo.
inline std::size_t rotas(const Trozo& t) {
    return static_cast<std::size_t>(std::ranges::count_if(aristas(t), [](const auto& a) { return a.second != 2; }));
}
