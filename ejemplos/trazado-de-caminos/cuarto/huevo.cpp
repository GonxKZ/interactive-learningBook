// Un huevo es una canica estirada y girada. Se mueve el rayo en lugar de la canica.
#include "canicas.hpp"

// region: pose
// A dónde van los tres ejes de la copia, dónde está y cómo se deshace.
struct Pose {
    Vec i, j, k;     // las columnas: a dónde va cada eje
    Vec sitio;
    Vec fi, fj, fk;  // las filas de la inversa
};

inline Vec al_mundo(const Pose& p, Vec v) {
    return p.i * v.x + p.j * v.y + p.k * v.z;
}
inline Vec a_la_copia(const Pose& p, Vec v) {
    return {punto(p.fi, v), punto(p.fj, v), punto(p.fk, v)};
}
// endregion

Pose pose(Vec escala, float giro, Vec sitio) {
    const float c = std::cos(giro), s = std::sin(giro);
    const Vec i = {c, s, 0}, j = {-s, c, 0}, k = {0, 0, 1};
    return {i * escala.x, j * escala.y, k * escala.z, sitio,
            i * (1 / escala.x), j * (1 / escala.y), k * (1 / escala.z)};
}

// region: choque-del-huevo
// La bola de radio 1 que hay en el origen. La dirección puede no medir 1.
bool choca_bola(Vec o, Vec d, float& t, Vec& normal) {
    const float a = punto(d, d);
    const float mitad = -punto(o, d);
    const float dentro = mitad * mitad - a * (punto(o, o) - 1);
    if (dentro < 0) return false;
    t = (mitad - std::sqrt(dentro)) / a;
    normal = o + d * t;
    return t > 0;
}

bool choca_copia(const Pose& p, const Rayo& rayo, float& t, Vec& normal) {
    const Vec o = a_la_copia(p, rayo.origen - p.sitio);
    const Vec d = a_la_copia(p, rayo.direccion);  // ya no mide 1
    Vec n;
    if (!choca_bola(o, d, t, n)) return false;
    // La normal vuelve con las filas de la inversa.
    normal = unidad(p.fi * n.x + p.fj * n.y + p.fk * n.z);
    return true;
}
// endregion

int main() {
    const Pose p = pose({1, 1.6F, 1}, 0.6F, {0.4F, 1.2F, -0.3F});
    Azar azar(5);
    int dan = 0;
    double peor_t = 0, peor_n = 0, t_mal = 0, n_mal = 0;
    for (int v = 0; v < 200'000; ++v) {
        const Vec ojo = en_la_esfera(azar) * 8;
        const Vec a = p.sitio + en_la_esfera(azar) * 1.2F;
        const Rayo rayo = {ojo, unidad(a - ojo)};
        float t;
        Vec n;
        if (!choca_copia(p, rayo, t, n)) continue;
        ++dan;
        // El huevo escrito con su propia fórmula: |A x|^2 = 1.
        const Vec o = rayo.origen - p.sitio, d = rayo.direccion;
        double a2 = 0, b2 = 0, c2 = -1;
        for (Vec f : {p.fi, p.fj, p.fk}) {
            const double fo = static_cast<double>(f.x) * o.x + static_cast<double>(f.y) * o.y + static_cast<double>(f.z) * o.z;
            const double fd = static_cast<double>(f.x) * d.x + static_cast<double>(f.y) * d.y + static_cast<double>(f.z) * d.z;
            a2 += fd * fd; b2 += fo * fd; c2 += fo * fo;
        }
        const double exacto = (-b2 - std::sqrt(std::max(0.0, b2 * b2 - a2 * c2))) / a2;
        peor_t = std::max(peor_t, std::abs(t - exacto));
        // Si la dirección se vuelve a poner de largo 1.
        float t1;
        Vec n1;
        const Vec dl = a_la_copia(p, d);
        if (choca_bola(a_la_copia(p, o), unidad(dl), t1, n1)) t_mal = std::max(t_mal, std::abs(t1 - exacto));
        // La normal exacta sale del gradiente.
        const Vec x = o + d * static_cast<float>(exacto);
        Vec g;
        for (Vec f : {p.fi, p.fj, p.fk}) g = g + f * punto(f, x);
        g = unidad(g);
        peor_n = std::max(peor_n, 57.2957795 * std::acos(std::min(1.0F, punto(g, n))));
        n_mal = std::max(n_mal, 57.2957795 * std::acos(std::min(1.0F, punto(g, unidad(al_mundo(p, n1))))));
    }
    std::printf("%d rayos dan en el huevo\n\n", dan);
    std::printf("                                   lo peor\n");
    std::printf("distancia, moviendo el rayo        %.6f\n", peor_t);
    std::printf("si se vuelve a poner de largo 1    %.6f\n", t_mal);
    std::printf("normal, con la inversa             %.2f grados\n", peor_n);
    std::printf("normal, movida como un punto       %.2f grados\n", n_mal);
}
