#include <algorithm>
#include <array>
#include <print>
#include <random>
#include <vector>

constexpr int LARGO = 16, PUNTOS = 20'000, GRUPOS = 128;
using Vector = std::array<float, LARGO>;

long distancias = 0;
float lejos(const Vector& a, const Vector& b) {
    ++distancias;
    float suma = 0;
    for (int i = 0; i < LARGO; ++i) suma += (a[i] - b[i]) * (a[i] - b[i]);
    return suma;
}

// Los índices de `candidatos`, del más cercano al más lejano.
std::vector<int> por_cercania(const Vector& a,
                              const std::vector<Vector>& candidatos) {
    std::vector<std::pair<float, int>> orden;
    for (int i = 0; const Vector& c : candidatos)
        orden.push_back({lejos(a, c), i++});
    std::ranges::sort(orden);
    std::vector<int> indices;
    for (auto [_, i] : orden) indices.push_back(i);
    return indices;
}

int main(int argc, char**) {
    std::mt19937 azar(7);
    std::normal_distribution<float> normal;
    auto suelto = [&] {
        Vector v;
        for (float& x : v) x = normal(azar);
        return v;
    };
    std::vector<Vector> temas(100);
    if (argc > 1)
        for (Vector& t : temas) t = suelto();
    // Al azar, o cerca de uno de los cien temas.
    auto al_azar = [&] {
        Vector v = suelto();
        if (argc == 1) return v;
        const Vector& tema = temas[azar() % temas.size()];
        for (int i = 0; i < LARGO; ++i) v[i] = tema[i] + 0.3f * v[i];
        return v;
    };
    std::vector<Vector> puntos(PUNTOS);
    for (Vector& p : puntos) p = al_azar();

    // region: agrupar
    // Cada grupo tiene por centro uno de los primeros puntos.
    const std::vector centros(puntos.begin(), puntos.begin() + GRUPOS);
    std::vector<std::vector<int>> grupos(GRUPOS);
    for (int i = 0; i < PUNTOS; ++i)
        grupos[por_cercania(puntos[i], centros)[0]].push_back(i);
    // endregion

    std::vector<Vector> preguntas(200);
    for (Vector& p : preguntas) p = al_azar();
    std::println("grupos mirados   distancias   acierta");
    for (int mirados : {1, 4, 16, 64, 128}) {
        distancias = 0;
        int aciertos = 0;
        for (const Vector& p : preguntas) {
            const auto cercanos = por_cercania(p, centros);
            float mejor = 1e9f;
            for (int g = 0; g < mirados; ++g)
                for (int i : grupos[cercanos[g]])
                    mejor = std::min(mejor, lejos(p, puntos[i]));
            const long antes = distancias;
            float de_verdad = 1e9f;
            for (const Vector& q : puntos)
                de_verdad = std::min(de_verdad, lejos(p, q));
            distancias = antes;
            aciertos += mejor == de_verdad;
        }
        std::println("{:14}   {:10}   {:5} %", mirados,
                     distancias / 200, aciertos / 2);
    }
}
