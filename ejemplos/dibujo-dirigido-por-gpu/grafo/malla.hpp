// Una rosquilla con bultos, y lo que hace falta para quitarle triángulos.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <map>
#include <set>
#include <utility>
#include <vector>

struct Punto {
    double x, y, z;
    friend Punto operator-(Punto a, Punto b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
    friend Punto operator+(Punto a, Punto b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
    friend Punto operator*(Punto a, double k) { return {a.x * k, a.y * k, a.z * k}; }
};
inline double escalar(Punto a, Punto b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline double largo(Punto a) { return std::sqrt(escalar(a, a)); }
inline Punto cruz(Punto a, Punto b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}

using Triangulo = std::array<int, 3>;
using Trozo = std::vector<Triangulo>;

struct Esfera {
    Punto centro;
    double radio;
};

// Cerrada: la última fila y la última columna se juntan con las primeras.
struct Rosquilla {
    static constexpr int VUELTA = 256, TUBO = 128;
    std::vector<Punto> puntos;
    Trozo triangulos;
    Rosquilla() {
        const double dos_pi = 2 * std::acos(-1.0);
        for (int j = 0; j < TUBO; ++j)
            for (int i = 0; i < VUELTA; ++i) {
                const double a = dos_pi * i / VUELTA, b = dos_pi * j / TUBO;
                const double bulto = 0.02 * std::sin(9 * a) * std::sin(5 * b) + 0.004 * std::sin(41 * a) * std::sin(29 * b);
                const double r = 0.35 + bulto;
                puntos.push_back({(1 + r * std::cos(b)) * std::cos(a), r * std::sin(b), (1 + r * std::cos(b)) * std::sin(a)});
            }
        const auto en = [](int i, int j) { return (j % TUBO) * VUELTA + i % VUELTA; };
        for (int j = 0; j < TUBO; ++j)
            for (int i = 0; i < VUELTA; ++i) {
                triangulos.push_back({en(i, j), en(i, j + 1), en(i + 1, j)});
                triangulos.push_back({en(i + 1, j), en(i, j + 1), en(i + 1, j + 1)});
            }
    }
};

using Arista = std::pair<int, int>;
inline Arista arista(int a, int b) { return a < b ? Arista{a, b} : Arista{b, a}; }

// Cuántos triángulos de los que se dan tocan cada arista.
inline std::vector<std::pair<Arista, int>> aristas(const Trozo& t) {
    std::vector<Arista> todas;
    for (const auto& [a, b, c] : t) todas.insert(todas.end(), {arista(a, b), arista(b, c), arista(c, a)});
    std::ranges::sort(todas);
    std::vector<std::pair<Arista, int>> n;
    for (const Arista& a : todas) {
        if (n.empty() || n.back().first != a) n.emplace_back(a, 0);
        ++n.back().second;
    }
    return n;
}

// Los puntos del borde de un trozo, que son los que comparte con otros.
inline std::set<int> borde(const Trozo& t) {
    std::set<int> puntos;
    for (const auto& [par, cuantos] : aristas(t))
        if (cuantos == 1) puntos.insert({par.first, par.second});
    return puntos;
}

// Garland y Heckbert: la suma de las distancias al cuadrado a unos planos.
struct Cuadrica {
    std::array<double, 10> q{};
    void suma(const Cuadrica& o) {
        for (std::size_t i = 0; i < 10; ++i) q[i] += o.q[i];
    }
    static Cuadrica plano(Punto n, double d) {
        return {{n.x * n.x, n.x * n.y, n.x * n.z, n.x * d, n.y * n.y, n.y * n.z, n.y * d, n.z * n.z, n.z * d, d * d}};
    }
    double en(Punto p) const {
        return q[0] * p.x * p.x + 2 * q[1] * p.x * p.y + 2 * q[2] * p.x * p.z + 2 * q[3] * p.x + q[4] * p.y * p.y +
               2 * q[5] * p.y * p.z + 2 * q[6] * p.y + q[7] * p.z * p.z + 2 * q[8] * p.z + q[9];
    }
};

// La distancia de un punto a un triángulo (Ericson, §5.1.5).
inline double distancia(Punto p, Punto a, Punto b, Punto c) {
    const Punto ab = b - a, ac = c - a, ap = p - a, bp = p - b, cp = p - c;
    const double d1 = escalar(ab, ap), d2 = escalar(ac, ap), d3 = escalar(ab, bp), d4 = escalar(ac, bp);
    const double d5 = escalar(ab, cp), d6 = escalar(ac, cp);
    if (d1 <= 0 && d2 <= 0) return largo(ap);
    if (d3 >= 0 && d4 <= d3) return largo(bp);
    if (d6 >= 0 && d5 <= d6) return largo(cp);
    const double va = d3 * d6 - d5 * d4, vb = d5 * d2 - d1 * d6, vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) return largo(ap - ab * (d1 / (d1 - d3)));
    if (vb <= 0 && d2 >= 0 && d6 <= 0) return largo(ap - ac * (d2 / (d2 - d6)));
    if (va <= 0 && d4 >= d3 && d5 >= d6) return largo(bp - (c - b) * ((d4 - d3) / (d4 - d3 + d5 - d6)));
    const double k = 1 / (va + vb + vc);
    return largo(ap - ab * (vb * k) - ac * (vc * k));
}

// Lo que se aparta el punto de `antes` que más lejos queda de `ahora`.
inline double se_aparta(const std::vector<Punto>& puntos, const Trozo& antes, const Trozo& ahora) {
    std::set<int> suyos;
    for (const Triangulo& a : antes) suyos.insert(a.begin(), a.end());
    double peor = 0;
    for (const int v : suyos) {
        double cerca = 1e9;
        for (const auto& [a, b, c] : ahora) {
            cerca = std::min(cerca, distancia(puntos[v], puntos[a], puntos[b], puntos[c]));
            if (cerca <= peor) break;
        }
        peor = std::max(peor, cerca);
    }
    return peor;
}

// Junta puntos hasta quedarse con `meta` triángulos. Los fijos no se mueven.
inline Trozo simplifica(const std::vector<Punto>& puntos, Trozo t, std::size_t meta, const std::set<int>& fijos) {
    std::map<int, Cuadrica> cuadricas;
    const auto normal = [&](const Triangulo& a) { return cruz(puntos[a[1]] - puntos[a[0]], puntos[a[2]] - puntos[a[0]]); };
    for (const Triangulo& a : t) {
        const Punto n = normal(a) * (1 / largo(normal(a)));
        for (const int v : a) cuadricas[v].suma(Cuadrica::plano(n, -escalar(n, puntos[a[0]])));
    }
    while (t.size() > meta) {
        std::map<int, std::vector<std::size_t>> de;  // los triángulos de cada punto
        for (std::size_t i = 0; i < t.size(); ++i)
            for (const int v : t[i]) de[v].push_back(i);
        std::vector<std::tuple<double, int, int>> posibles;
        for (const auto& [par, _] : aristas(t))
            for (const auto& [quita, deja] : {par, Arista{par.second, par.first}}) {
                if (fijos.contains(quita)) continue;
                Cuadrica q = cuadricas[quita];
                q.suma(cuadricas[deja]);
                posibles.emplace_back(std::max(q.en(puntos[deja]), 0.0), quita, deja);
            }
        std::ranges::sort(posibles);
        std::set<int> tocados;
        std::vector<bool> fuera(t.size(), false);
        std::size_t quedan = t.size();
        for (const auto& [_, quita, deja] : posibles) {
            if (quedan <= meta) break;
            const auto vecinos = [&](int v) {
                std::set<int> s;
                for (const std::size_t i : de[v]) s.insert(t[i].begin(), t[i].end());
                s.erase(v);
                return s;
            };
            const std::set<int> a = vecinos(quita), b = vecinos(deja);
            if (tocados.contains(quita) || tocados.contains(deja) || std::ranges::any_of(a, [&](int v) { return tocados.contains(v); })) continue;
            std::vector<int> comunes;
            std::ranges::set_intersection(a, b, std::back_inserter(comunes));
            if (comunes.size() != 2) continue;  // dejaría la superficie pellizcada
            // Una arista nueva entre dos fijos podría existir ya al otro lado.
            if (fijos.contains(deja) && std::ranges::any_of(a, [&](int v) { return v != deja && fijos.contains(v) && !b.contains(v); })) continue;
            const bool vuelca = std::ranges::any_of(de[quita], [&](std::size_t i) {
                Triangulo nuevo = t[i];
                if (std::ranges::contains(nuevo, deja)) return false;
                std::ranges::replace(nuevo, quita, deja);
                return escalar(normal(nuevo), normal(t[i])) <= 0.2 * largo(normal(nuevo)) * largo(normal(t[i]));
            });
            if (vuelca) continue;
            for (const std::size_t i : de[quita]) {
                if (std::ranges::contains(t[i], deja)) fuera[i] = true, --quedan;
                else std::ranges::replace(t[i], quita, deja);
            }
            cuadricas[deja].suma(cuadricas[quita]);
            tocados.insert(quita), tocados.insert(deja), tocados.insert(a.begin(), a.end());
        }
        if (quedan == t.size()) break;  // ya no se puede quitar nada
        Trozo siguen;
        for (std::size_t i = 0; i < t.size(); ++i)
            if (!fuera[i]) siguen.push_back(t[i]);
        t = siguen;
    }
    return t;
}

// Parte una lista de triángulos por la mitad, por donde es más larga.
inline void parte(const std::vector<Punto>& puntos, Trozo t, std::size_t caben, std::vector<Trozo>& salen) {
    if (t.size() <= caben) {
        salen.push_back(std::move(t));
        return;
    }
    const auto centro = [&](const Triangulo& a) { return (puntos[a[0]] + puntos[a[1]] + puntos[a[2]]) * (1.0 / 3); };
    std::array<double, 3> menor{1e9, 1e9, 1e9}, mayor{-1e9, -1e9, -1e9};
    const auto eje = [](Punto p) { return std::array{p.x, p.y, p.z}; };
    for (const Triangulo& a : t)
        for (std::size_t k = 0; k < 3; ++k) {
            menor[k] = std::min(menor[k], eje(centro(a))[k]);
            mayor[k] = std::max(mayor[k], eje(centro(a))[k]);
        }
    std::size_t e = 0;
    for (std::size_t k = 1; k < 3; ++k)
        if (mayor[k] - menor[k] > mayor[e] - menor[e]) e = k;
    // El corte cae en un múltiplo de lo que cabe, para llenar los trozos.
    const std::size_t trozos = (t.size() + caben - 1) / caben, corte = trozos / 2 * caben;
    std::ranges::stable_sort(t, {}, [&](const Triangulo& a) { return eje(centro(a))[e]; });
    parte(puntos, Trozo(t.begin(), t.begin() + static_cast<long>(corte)), caben, salen);
    parte(puntos, Trozo(t.begin() + static_cast<long>(corte), t.end()), caben, salen);
}
