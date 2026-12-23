// Un cubo de un metro da media vuelta por segundo. Se mira cuánto mide después de un rato.
#include <array>
#include <cmath>
#include <numbers>
#include <print>

using Vector = std::array<double, 3>;
constexpr double H = 1.0 / 60, W = std::numbers::pi;  // media vuelta por segundo

double largo(const auto& v) {
    double suma = 0;
    for (double x : v) suma += x * x;
    return std::sqrt(suma);
}

// region: matriz
// El eje x del cubo es la primera columna de la matriz. Gira alrededor de z.
void girar_columna(Vector& c) {
    Vector antes = c;
    c[0] += -W * antes[1] * H;
    c[1] += W * antes[0] * H;
}
// endregion

// region: cuaternion
struct Cuaternion {
    double w = 1, x = 0, y = 0, z = 0;
};

Cuaternion operator*(const Cuaternion& a, const Cuaternion& b) {
    return {a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
            a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
            a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
            a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w};
}

double largo(const Cuaternion& q) {
    return std::sqrt(q.w * q.w + q.x * q.x + q.y * q.y + q.z * q.z);
}

void girar(Cuaternion& q, const Vector& velocidad) {
    auto [x, y, z] = velocidad;
    Cuaternion d = Cuaternion{0, x, y, z} * q;
    double m = H / 2;
    q = {q.w + d.w * m, q.x + d.x * m, q.y + d.y * m, q.z + d.z * m};
    double l = largo(q);
    q = {q.w / l, q.x / l, q.y / l, q.z / l};
}
// endregion

int main() {
    Vector columna{1, 0, 0};
    Cuaternion q;
    std::println("       con matriz   con cuaternión");
    for (int k = 0; k <= 3600; ++k) {
        if (k == 0 || k == 60 || k == 600 || k == 3600)
            std::println("{:2} s: {:8.3g} m {:12.3g} m", k / 60, largo(columna), largo(q));
        if (k == 3600) break;
        girar_columna(columna);
        girar(q, {0, 0, W});
    }
    double grados = 2 * std::atan2(q.z, q.w) * 180 / std::numbers::pi;
    std::println("en un minuto son 30 vueltas, y al cuaternión le faltan {:.1f} grados", -grados);
}
