// Bolas colgadas del techo, unidas por barras. Se mira cuánto se estira todo después de un minuto.
#include <cmath>
#include <cstdlib>
#include <print>
#include <string_view>
#include <vector>

constexpr double G = 9.8;

struct Bola {
    double y, v, w;  // la altura, la velocidad y 1 / masa
};
struct Barra {
    double largo;
    double suma = 0;  // solo la usa XPBD
};

// region: pbd
void pbd(Bola& a, Bola& b, const Barra& barra, double dureza) {
    double sobra = (a.y - b.y) - barra.largo;
    double p = dureza * sobra / (a.w + b.w);
    a.y -= p * a.w;
    b.y += p * b.w;
}
// endregion

// region: xpbd
void xpbd(Bola& a, Bola& b, Barra& barra, double cede, double h) {
    double sobra = (a.y - b.y) - barra.largo;
    double c = cede / (h * h);
    double p = (sobra - c * barra.suma) / (a.w + b.w + c);
    barra.suma += p;
    a.y -= p * a.w;
    b.y += p * b.w;
}
// endregion

struct Caso {
    int bolas;
    double masa, largo;
    bool extendido;
    double numero;  // la dureza de PBD o lo que cede en XPBD
};

double estirado(const Caso& caso, int por_segundo, int vueltas) {
    double h = 1.0 / por_segundo;
    std::vector<Bola> bolas{{0, 0, 0}};
    for (int i = 1; i <= caso.bolas; ++i) bolas.push_back({-i * caso.largo, 0, 1 / caso.masa});
    std::vector<Barra> barras(caso.bolas, Barra{caso.largo});

    // region: paso
    for (int paso = 0; paso < 60 * por_segundo; ++paso) {
        std::vector<Bola> antes = bolas;
        for (Bola& b : bolas)
            if (b.w > 0) b.y += (b.v - G * h) * h;
        for (Barra& barra : barras) barra.suma = 0;
        for (int k = 0; k < vueltas; ++k)
            for (int i = 0; i < caso.bolas; ++i) {
                Bola &a = bolas[i], &b = bolas[i + 1];
                if (caso.extendido) xpbd(a, b, barras[i], caso.numero, h);
                else pbd(a, b, barras[i], caso.numero);
            }
        for (int i = 0; i <= caso.bolas; ++i)
            bolas[i].v = (bolas[i].y - antes[i].y) / h;
    }
    // endregion
    return -bolas.back().y - caso.bolas * caso.largo;
}

void tabla(const Caso& a, const Caso& b, const char* titulo) {
    std::println("{}", titulo);
    for (int por_segundo : {60, 240})
        for (int vueltas : {1, 5, 20, 100})
            std::println("{:6}{:9}{:13.2f} cm{:9.2f} cm", por_segundo, vueltas, 100 * estirado(a, por_segundo, vueltas),
                         100 * estirado(b, por_segundo, vueltas));
}

int main(int argc, char** argv) {
    if (argc > 1 && std::string_view{argv[1]} == "cadena")
        tabla({20, 0.1, 0.1, false, 1}, {20, 0.1, 0.1, true, 0.001}, "pasos/s  vueltas   PBD, dureza 1    XPBD");
    else
        tabla({1, 1, 1, false, 0.1}, {1, 1, 1, true, 0.01}, "pasos/s  vueltas   PBD, dureza 0,1  XPBD");
}
