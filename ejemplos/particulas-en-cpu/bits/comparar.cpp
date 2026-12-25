// La misma partida con P0 y con P1: ./comparar parejas, ./comparar cota o ./comparar pasos.
#include "rejilla.hpp"

// Las dos versiones en un solo programa, cada una en su espacio de nombres.
#define main sin_usar
namespace todos_contra_todos {
#include "p0.cpp"
}
namespace con_rejilla {
#include "p1.cpp"
}
#undef main

std::vector<Movil> por_id(std::vector<Movil> todas) {
    std::ranges::sort(todas, {}, &Movil::id);
    return todas;
}

// region: gamma
// Lo que se puede apartar una suma de k números en float, en proporción a la suma de sus tamaños.
double gamma(int k) {
    const double u = 0x1p-24;
    return k * u / (1 - k * u);
}
// endregion

struct Empujes {
    int cuantos = 0;
    double x = 0, y = 0;  // la suma de los tamaños, sin signo
};

Empujes empujes_de(const std::vector<Movil>& v, int i) {
    Empujes e;
    for (int j = 0; j < std::ssize(v); ++j) {
        if (j == i) continue;
        const float dx = v[i].x - v[j].x, dy = v[i].y - v[j].y;
        const float r2 = dx * dx + dy * dy;
        if (r2 >= 1.0f) continue;
        const float w = 1.0f - r2, f = RIGIDEZ * w * w;
        ++e.cuantos;
        e.x += std::fabs(f * dx);
        e.y += std::fabs(f * dy);
    }
    return e;
}

// region: cota
// Dos sumas de los mismos números, cada una con su error, y los redondeos de pasar de fuerza a velocidad.
double cota(int cuantos, double tamanos, double velocidad, double gravedad) {
    const double u = 0x1p-24;
    return DT * 2 * gamma(std::max(0, cuantos - 1)) * tamanos + 2 * u * (velocidad + DT * gravedad);
}
// endregion

void parejas(int cuantas) {
    const std::vector<Movil> v = partida(cuantas, 2026);
    int se_empujan = 0;
    for (int i = 0; i < cuantas; ++i) se_empujan += empujes_de(v, i).cuantos;

    // Las que encuentra la rejilla tienen que ser las mismas.
    Rejilla rejilla(v.size(), lado_para(cuantas));
    rejilla.repartir([&](int i) { return rejilla.celda_de(v[i].x, v[i].y); });
    std::vector<Movil> p(v.size());
    for (int i = 0; i < cuantas; ++i) p[rejilla.sitio[i]] = v[i];
    int con_ella = 0, miradas = 0;
    for (int c = 0; c < rejilla.celdas(); ++c)
        for (int i = rejilla.inicio[c]; i < rejilla.inicio[c + 1]; ++i)
            rejilla.vecinas(c, [&](int j) {
                const float dx = p[i].x - p[j].x, dy = p[i].y - p[j].y;
                miradas += j != i;
                con_ella += j != i && dx * dx + dy * dy < 1.0f;
            });
    std::printf("%10d  %13d  %8d  %13d  %7d\n", cuantas, cuantas * (cuantas - 1), se_empujan, miradas, con_ella);
}

void un_paso(int cuantas) {
    const float lado = lado_para(cuantas);
    const std::vector<Movil> antes = partida(cuantas, 2026);
    todos_contra_todos::Caja a(antes, lado, 1);
    con_rejilla::Caja b(antes, lado, 1);
    a.avanzar(1);
    b.avanzar(1);
    const std::vector<Movil> va = por_id(a.moviles()), vb = por_id(b.moviles());

    int distintas = 0, se_pasan = 0;
    double mayor = 0, su_cota = 0, mas_cerca = 0;
    for (int i = 0; i < cuantas; ++i) {
        const Empujes e = empujes_de(antes, i);
        const auto mirar = [&](float p, float q, double tamanos, double gravedad) {
            const double aparta = std::fabs(double(p) - q);
            const double hasta = cota(e.cuantos, tamanos, std::fabs(q), gravedad);
            distintas += aparta > 0;
            se_pasan += aparta > hasta;
            mas_cerca = std::max(mas_cerca, aparta / hasta);
            if (aparta > mayor) mayor = aparta, su_cota = hasta;
        };
        mirar(va[i].vx, vb[i].vx, e.x, 0);
        mirar(va[i].vy, vb[i].vy, e.y, e.y + GRAVEDAD);
    }
    std::printf("%d partículas, un paso\n", cuantas);
    std::printf("  velocidades distintas: %d de %d\n", distintas, 2 * cuantas);
    std::printf("  la que más se aparta: %.1e, y su cota es %.1e\n", mayor, su_cota);
    std::printf("  la que más se acerca a su cota llega al %.0f %%, y se pasan %d\n", 100 * mas_cerca, se_pasan);
}

void muchos_pasos(int cuantas) {
    const float lado = lado_para(cuantas);
    todos_contra_todos::Caja a(partida(cuantas, 2026), lado, 1);
    con_rejilla::Caja b(partida(cuantas, 2026), lado, 1);
    std::printf("             distintas   la de en medio   la que más   energía del movimiento   fuera\n");
    int dados = 0;
    for (const int pasos : {10, 50, 100, 200, 400, 1000}) {
        a.avanzar(pasos - dados);
        b.avanzar(pasos - dados);
        dados = pasos;
        const std::vector<Movil> va = por_id(a.moviles()), vb = por_id(b.moviles());
        std::vector<double> aparta;
        double de_a = 0, de_b = 0;
        int fuera = 0;
        for (int i = 0; i < cuantas; ++i) {
            aparta.push_back(std::hypot(double(va[i].x) - vb[i].x, double(va[i].y) - vb[i].y));
            for (const Movil& m : {va[i], vb[i]}) fuera += m.x < 0 || m.x > lado || m.y < 0 || m.y > lado;
            de_a += (double(va[i].vx) * va[i].vx + double(va[i].vy) * va[i].vy) / 2;
            de_b += (double(vb[i].vx) * vb[i].vx + double(vb[i].vy) * vb[i].vy) / 2;
        }
        std::ranges::sort(aparta);
        std::printf("%5d pasos  %6td       %8.1e      %8.1e            %.2f y %.2f           %d\n", pasos,
                    std::ranges::count_if(aparta, [](double d) { return d > 0; }), aparta[cuantas / 2], aparta.back(),
                    de_a / cuantas, de_b / cuantas, fuera);
    }
}

int main(int argc, char** argv) {
    const std::string_view que = argc > 1 ? argv[1] : "";
    if (que == "parejas") {
        std::printf("             todas contra todas          con rejilla\n");
        std::printf("partículas  comparaciones   empujes  comparaciones  empujes\n");
        for (const int cuantas : {256, 1024, 4096}) parejas(cuantas);
    } else if (que == "cota") {
        un_paso(1024);
        un_paso(4096);
    } else {
        muchos_pasos(1024);
    }
}
