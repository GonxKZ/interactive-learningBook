#include <format>
#include <print>
#include <ranges>
#include <string_view>

#include "progresiva.hpp"

// ---- una roca

inline Malla esfera(int veces) {
    const float g = (1 + std::sqrt(5.0F)) / 2;
    Malla m{{{-1, g, 0}, {1, g, 0}, {-1, -g, 0}, {1, -g, 0}, {0, -1, g}, {0, 1, g}, {0, -1, -g}, {0, 1, -g}, {g, 0, -1}, {g, 0, 1}, {-g, 0, -1}, {-g, 0, 1}},
            {{0, 11, 5}, {0, 5, 1}, {0, 1, 7}, {0, 7, 10}, {0, 10, 11}, {1, 5, 9}, {5, 11, 4}, {11, 10, 2}, {10, 7, 6}, {7, 1, 8}, {3, 9, 4}, {3, 4, 2}, {3, 2, 6}, {3, 6, 8}, {3, 8, 9}, {4, 9, 5}, {2, 4, 11}, {6, 2, 10}, {8, 6, 7}, {9, 8, 1}}};
    for (int v = 0; v < veces; ++v) {
        std::map<std::pair<int, int>, int> medios;
        std::vector<Triangulo> nuevos;
        const auto medio = [&](int a, int b) {
            const auto [sitio, es_nuevo] = medios.try_emplace({std::min(a, b), std::max(a, b)}, static_cast<int>(m.puntos.size()));
            if (es_nuevo) {
                const Punto p = m.puntos[a], q = m.puntos[b];
                m.puntos.push_back(suma(p, q));
            }
            return sitio->second;
        };
        for (const auto& [a, b, c] : m.triangulos) {
            const int ab = medio(a, b), bc = medio(b, c), ca = medio(c, a);
            nuevos.insert(nuevos.end(), {{a, ab, ca}, {b, bc, ab}, {c, ca, bc}, {ab, bc, ca}});
        }
        m.triangulos = nuevos;
        for (Punto& p : m.puntos) {
            const float l = std::sqrt(escalar(p, p));
            p = {p.x / l, p.y / l, p.z / l};
        }
    }
    return m;
}

inline Malla roca() {
    Malla m = esfera(4);
    for (Punto& p : m.puntos) {
        const float grande = 0.18F * std::sin(3 * p.x + 1) * std::sin(2.5F * p.y) + 0.1F * std::sin(5 * p.z + 2 * p.x);
        const float fino = 0.012F * std::sin(19 * p.x) * std::sin(17 * p.y) * std::sin(23 * p.z);
        const float r = 1 + grande + fino;
        p = {p.x * r, p.y * r * 0.8F, p.z * r};
    }
    return m;
}

// ---- cuánto se separa una malla de la buena

inline float distancia(Punto p, Punto a, Punto b, Punto c) {  // Ericson, 5.1.5
    const Punto ab = resta(b, a), ac = resta(c, a), ap = resta(p, a);
    const float d1 = escalar(ab, ap), d2 = escalar(ac, ap);
    const auto hasta = [&](Punto q) { const Punto d = resta(p, q); return escalar(d, d); };
    if (d1 <= 0 && d2 <= 0) return hasta(a);
    const Punto bp = resta(p, b);
    const float d3 = escalar(ab, bp), d4 = escalar(ac, bp);
    if (d3 >= 0 && d4 <= d3) return hasta(b);
    const float vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) return hasta(suma(a, ab, d1 / (d1 - d3)));
    const Punto cp = resta(p, c);
    const float d5 = escalar(ab, cp), d6 = escalar(ac, cp);
    if (d6 >= 0 && d5 <= d6) return hasta(c);
    const float vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) return hasta(suma(a, ac, d2 / (d2 - d6)));
    const float va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0)
        return hasta(suma(b, resta(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6))));
    const float k = 1 / (va + vb + vc);
    return hasta(suma(suma(a, ab, vb * k), ac, vc * k));
}

inline float error(const Malla& buena, const Malla& basta) {
    float peor = 0;
    for (const Punto& p : buena.puntos) {
        float mejor = std::numeric_limits<float>::max();
        for (const auto& [a, b, c] : basta.triangulos)
            mejor = std::min(mejor, distancia(p, basta.puntos[a], basta.puntos[b], basta.puntos[c]));
        peor = std::max(peor, mejor);
    }
    return std::sqrt(peor);
}

// ---- deshacer

struct Colapso {
    int s, t, izquierda, derecha;
    Punto de_s, de_t;
};

class Deshace {
public:
    Deshace(const Malla& m, bool al_azar) : malla{m}, vecinos(m.puntos.size()), vivo(m.triangulos.size(), 1), azar{al_azar} {
        for (std::size_t t = 0; t < m.triangulos.size(); ++t)
            for (int v : m.triangulos[t]) vecinos[v].push_back(t);
        for (std::size_t v = 0; v < m.puntos.size(); ++v) anota(static_cast<int>(v));
    }

    // region: colapsa
    // Quita la arista que menos estropea. Devuelve falso si no puede.
    bool un_paso() {
        while (!cola.empty()) {
            const auto [coste, s, t] = *cola.begin();
            cola.erase(cola.begin());
            if (se_puede(s, t) && !da_la_vuelta(s, t)) {
                junta(s, t);
                return true;
            }
        }
        return false;
    }

    // Los dos extremos solo pueden compartir dos vecinos, los de los dos
    // triángulos que van a desaparecer. Y el borde, si lo hay, se queda.
    bool se_puede(int s, int t) const {
        if (triangulos() <= 4 || en_el_borde(s) || en_el_borde(t))
            return false;
        const std::set<int> a = alrededor(s), b = alrededor(t);
        return std::ranges::count_if(
                   a, [&](int v) { return b.contains(v); }) == 2;
    }
    // endregion

    std::size_t triangulos() const { return static_cast<std::size_t>(std::ranges::count(vivo, 1)); }
    Malla ahora() const {
        Malla m{malla.puntos, {}};
        for (std::size_t t = 0; t < vivo.size(); ++t)
            if (vivo[t] != 0) m.triangulos.push_back(malla.triangulos[t]);
        return m;
    }

    std::vector<Colapso> hechos;

private:
    std::set<int> alrededor(int v) const {
        std::set<int> s;
        for (std::size_t t : vecinos[v])
            for (int u : malla.triangulos[t])
                if (u != v) s.insert(u);
        return s;
    }
    // Alguna de sus aristas es de un solo triángulo.
    bool en_el_borde(int v) const {
        return std::ranges::any_of(alrededor(v), [&](int u) {
            return std::ranges::count_if(vecinos[v], [&](std::size_t t) { return std::ranges::contains(malla.triangulos[t], u); }) == 1;
        });
    }
    Punto en(int v) const { return malla.puntos[v]; }

    float hasta_el_plano(Punto p, std::size_t f) const {
        const auto [a, b, c] = malla.triangulos[f];
        const Punto n = vectorial(resta(en(b), en(a)), resta(en(c), en(a)));
        return std::abs(escalar(n, resta(p, en(a)))) / std::sqrt(escalar(n, n));
    }

    // region: coste
    // Dónde va el vértice que queda, y lo que se aparta de los planos de
    // los triángulos que había alrededor.
    std::pair<float, Punto> mejor_sitio(int s, int t) const {
        std::pair<float, Punto> mejor{1e9F, {}};
        for (const float k : {0.0F, 0.5F, 1.0F}) {
            const Punto p = suma(en(s), resta(en(t), en(s)), k);
            float peor = 0;
            for (const int v : {s, t})
                for (const std::size_t f : vecinos[v])
                    peor = std::max(peor, hasta_el_plano(p, f));
            if (peor < mejor.first) mejor = {peor, p};
        }
        return mejor;
    }
    // endregion

    bool da_la_vuelta(int s, int t) const {
        const Punto p = mejor_sitio(s, t).second;
        for (const int v : {s, t})
            for (const std::size_t f : vecinos[v]) {
                Triangulo q = malla.triangulos[f];
                if (std::ranges::count(q, s) + std::ranges::count(q, t) == 2) continue;
                const Punto antes = vectorial(resta(en(q[1]), en(q[0])), resta(en(q[2]), en(q[0])));
                std::array<Punto, 3> e{en(q[0]), en(q[1]), en(q[2])};
                for (std::size_t i = 0; i < 3; ++i)
                    if (q[i] == v) e[i] = p;
                const Punto despues = vectorial(resta(e[1], e[0]), resta(e[2], e[0]));
                if (escalar(antes, despues) <= 0.2F * std::sqrt(escalar(antes, antes) * escalar(despues, despues))) return true;
            }
        return false;
    }

    void junta(int s, int t) {
        Colapso c{s, t, -1, -1, en(s), en(t)};
        const Punto p = mejor_sitio(s, t).second;
        std::set<int> tocados = alrededor(s);
        tocados.merge(alrededor(t));
        for (const int v : tocados) olvida(v);
        olvida(s), olvida(t);
        for (const std::size_t f : vecinos[t]) {
            Triangulo& q = malla.triangulos[f];
            if (std::ranges::count(q, s) == 1) {  // uno de los dos que desaparecen
                for (std::size_t i = 0; i < 3; ++i)
                    if (q[i] == s) (q[(i + 1) % 3] == t ? c.izquierda : c.derecha) = q[(i + 1) % 3] == t ? q[(i + 2) % 3] : q[(i + 1) % 3];
                vivo[f] = 0;
                for (const int v : q) std::erase(vecinos[v], v == t ? vivo.size() : f);
            } else {
                std::ranges::replace(q, t, s);
                vecinos[s].push_back(f);
            }
        }
        vecinos[t].clear();
        malla.puntos[s] = p;
        hechos.push_back(c);
        tocados.erase(t), tocados.insert(s);
        for (const int v : tocados) anota(v);
    }

    void anota(int v) {
        for (const int u : alrededor(v)) {
            const int a = std::min(u, v), b = std::max(u, v);
            const float coste = azar ? static_cast<float>((static_cast<unsigned>(a) * 2654435761U ^ static_cast<unsigned>(b) * 40503U) % 1000003U) : mejor_sitio(a, b).first;
            quita(a, b);
            cola.emplace(coste, a, b);
            costes[{a, b}] = coste;
        }
    }
    void quita(int a, int b) {
        if (const auto i = costes.find({a, b}); i != costes.end()) cola.erase({i->second, a, b}), costes.erase(i);
    }
    void olvida(int v) {
        for (const int u : alrededor(v)) quita(std::min(u, v), std::max(u, v));
    }

    Malla malla;
    std::vector<std::vector<std::size_t>> vecinos;
    std::vector<char> vivo;
    bool azar;
    std::set<std::tuple<float, int, int>> cola;
    std::map<std::pair<int, int>, float> costes;
};

// ---- la malla progresiva

struct Progresiva {
    Malla base;
    std::vector<Division> divisiones;
    std::size_t bytes() const { return base.bytes() + divisiones.size() * sizeof(Division); }
};

// Numera los vértices en el orden en que van a ir apareciendo.
inline Progresiva guarda(const Deshace& d, const Malla& buena) {
    std::vector<int> nuevo(buena.puntos.size(), -1);
    std::set<int> quitados;
    for (const Colapso& c : d.hechos) quitados.insert(c.t);
    int n = 0;
    for (std::size_t v = 0; v < nuevo.size(); ++v)
        if (!quitados.contains(static_cast<int>(v))) nuevo[v] = n++;
    for (std::size_t i = d.hechos.size(); i-- > 0;) nuevo[d.hechos[i].t] = n++;
    const auto de = [&](int v) { return nuevo[v]; };
    Progresiva p;
    const Malla basta = d.ahora();
    p.base.puntos.resize(buena.puntos.size() - quitados.size());
    for (std::size_t v = 0; v < nuevo.size(); ++v)
        if (!quitados.contains(static_cast<int>(v))) p.base.puntos[nuevo[v]] = basta.puntos[v];
    for (const auto& [a, b, c] : basta.triangulos) p.base.triangulos.push_back({de(a), de(b), de(c)});
    for (std::size_t i = d.hechos.size(); i-- > 0;) {
        const Colapso& c = d.hechos[i];
        p.divisiones.push_back({de(c.s), de(c.izquierda), de(c.derecha), c.de_s, c.de_t});
    }
    return p;
}

using Vecinos = std::vector<std::vector<std::size_t>>;

// region: divide
// Parte en dos el vértice `s`. El nuevo es el último de la lista.
inline void divide(Malla& m, Vecinos& de, const Division& d) {
    const int nuevo = static_cast<int>(m.puntos.size());
    m.puntos[d.s] = d.de_s;
    m.puntos.push_back(d.del_nuevo);
    de.emplace_back();
    // Los que van de la derecha a la izquierda pasan a ser del nuevo.
    auto vuelta = corro(m, de, d.s);
    for (int v = d.derecha; v != d.izquierda; v = vuelta[v].first) {
        const std::size_t f = vuelta[v].second;
        std::ranges::replace(m.triangulos[f], d.s, nuevo);
        std::erase(de[d.s], f);
        de[nuevo].push_back(f);
    }
    // Y en el hueco van dos triángulos.
    for (const Triangulo f : {Triangulo{d.s, nuevo, d.izquierda},
                              Triangulo{nuevo, d.s, d.derecha}}) {
        for (const int v : f) de[v].push_back(m.triangulos.size());
        m.triangulos.push_back(f);
    }
}
// endregion

inline Malla refina(const Progresiva& p, std::size_t cuantas) {
    Malla m = p.base;
    Vecinos de(m.puntos.size());
    for (std::size_t t = 0; t < m.triangulos.size(); ++t)
        for (const int v : m.triangulos[t]) de[v].push_back(t);
    for (const Division& d : p.divisiones | std::views::take(cuantas)) divide(m, de, d);
    return m;
}

// Los triángulos sin que importe el orden ni por qué esquina se empieza.
inline std::vector<std::array<Punto, 3>> en_orden(const Malla& m) {
    std::vector<std::array<Punto, 3>> v;
    const auto menor = [](Punto a, Punto b) { return std::tie(a.x, a.y, a.z) < std::tie(b.x, b.y, b.z); };
    for (const auto& [a, b, c] : m.triangulos) {
        std::array<Punto, 3> t{m.puntos[a], m.puntos[b], m.puntos[c]};
        std::ranges::rotate(t, std::ranges::min_element(t, menor));
        v.push_back(t);
    }
    std::ranges::sort(v, [&](const auto& a, const auto& b) { return std::ranges::lexicographical_compare(a, b, menor); });
    return v;
}

std::string en_cm(float metros) {
    std::string s = std::format("{:.2f}", metros * 100);
    std::ranges::replace(s, '.', ',');
    return s;
}

int main(int, char** argv) {
    const std::string_view que = argv[1];
    const Malla buena = roca();
    if (que == "errores") {
        std::println("{:>10}{:>14}{:>12}", "triángulos", "la que menos", "al azar");
        Deshace a{buena, false}, b{buena, true};
        for (std::size_t n : {2560, 1280, 640, 320, 160, 80, 40}) {
            while (a.triangulos() > n && a.un_paso()) continue;
            while (b.triangulos() > n && b.un_paso()) continue;
            if (a.triangulos() != b.triangulos()) return 1;
            std::println("{:>10}{:>11} cm{:>9} cm", n, en_cm(error(buena, a.ahora())), en_cm(error(buena, b.ahora())));
        }
        return 0;
    }
    Deshace d{buena, false};
    while (d.triangulos() > 40 && d.un_paso()) continue;
    const Progresiva p = guarda(d, buena);
    std::println("la roca            {:>5} vértices {:>5} triángulos {:>7} bytes", buena.puntos.size(), buena.triangulos.size(), buena.bytes());
    std::println("la base            {:>5} vértices {:>5} triángulos {:>7} bytes", p.base.puntos.size(), p.base.triangulos.size(), p.base.bytes());
    std::println("{} divisiones de {} bytes, {:>7} bytes; con la base, {}", p.divisiones.size(), sizeof(Division), p.divisiones.size() * sizeof(Division), p.bytes());
    const Malla otra = refina(p, p.divisiones.size());
    std::println("rehecha: {} triángulos, {}", otra.triangulos.size(), en_orden(otra) == en_orden(buena) ? "igual bit a bit" : "DISTINTA");
}
