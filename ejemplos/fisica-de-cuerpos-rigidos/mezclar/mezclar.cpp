// Una hélice pasa de 170 a 190 grados entre dos pasos. Se dibuja lo de en medio.
#include <cmath>
#include <numbers>
#include <print>

struct Giro {
    double w, z;  // gira alrededor de z, así que x e y son cero
};

constexpr double GRADO = std::numbers::pi / 180;

// region: mezclar
Giro mezclar(Giro a, Giro b, double parte) {
    double w = a.w * (1 - parte) + b.w * parte;
    double z = a.z * (1 - parte) + b.z * parte;
    double largo = std::sqrt(w * w + z * z);
    return {w / largo, z / largo};
}
// endregion

// region: por-el-corto
Giro por_el_corto(Giro a, Giro b, double parte) {
    if (a.w * b.w + a.z * b.z < 0) b = {-b.w, -b.z};
    return mezclar(a, b, parte);
}
// endregion

double grados(Giro q) {
    double g = 2 * std::atan2(q.z, q.w) / GRADO;
    return g < 0 ? g + 360 : g;
}

int main() {
    Giro antes{std::cos(85 * GRADO), std::sin(85 * GRADO)};     // 170 grados
    Giro ahora{-std::cos(95 * GRADO), -std::sin(95 * GRADO)};  // 190 grados, con todo cambiado de signo
    std::println("parte     tal cual    por el corto");
    for (double parte : {0.0, 0.25, 0.5, 0.75, 1.0})
        std::println("{:5}{:12.1f}{:15.1f}", parte, grados(mezclar(antes, ahora, parte)),
                     grados(por_el_corto(antes, ahora, parte)));
}
