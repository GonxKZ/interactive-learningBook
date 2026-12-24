// Cuántos rebotes chocan con la canica de la que salen, según desde dónde se busca.
#include "canicas.hpp"

// Un rayo llega de lejos a una bola. El sitio donde da se redondea,
// y desde ahí sale otro rayo hacia fuera, que no debería volver a tocarla.
template <typename Real>
bool vuelve_a_dar(Real radio, Real desde, Azar& azar) {
    const Vec n = en_la_esfera(azar);
    const Real lejos = Real(4) * radio;
    const Real ox = Real(n.x) * lejos, oy = Real(n.y) * lejos, oz = Real(n.z) * lejos;
    // Se apunta a un sitio de dentro de la bola.
    const Vec a = en_la_esfera(azar);
    const Real medio = radio / 2;
    Real dx = Real(a.x) * medio - ox, dy = Real(a.y) * medio - oy, dz = Real(a.z) * medio - oz;
    const Real d = std::sqrt(dx * dx + dy * dy + dz * dz);
    dx /= d; dy /= d; dz /= d;
    const Real mitad = -(dx * ox + dy * oy + dz * oz);
    const Real t = mitad - std::sqrt(mitad * mitad - (ox * ox + oy * oy + oz * oz) + radio * radio);
    const Real x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;

    // El rebote, en el lado de fuera.
    const Vec s = en_la_esfera(azar);
    Real sx = x / radio + Real(s.x), sy = y / radio + Real(s.y), sz = z / radio + Real(s.z);
    const Real l = std::sqrt(sx * sx + sy * sy + sz * sz);
    sx /= l; sy /= l; sz /= l;
    const Real m = -(sx * x + sy * y + sz * z);
    const Real dentro = m * m - (x * x + y * y + z * z) + radio * radio;
    if (dentro < 0) return false;
    const Real raiz = std::sqrt(dentro);
    return m - raiz > desde || m + raiz > desde;
}

template <typename Real>
double de_cada_cien(double radio, double desde) {
    Azar azar(7);
    const int n = 1'000'000;
    int pegados = 0;
    for (int i = 0; i < n; ++i) pegados += vuelve_a_dar(Real(radio), Real(desde), azar);
    return 100.0 * pegados / n;
}

int main() {
    std::printf("rebotes que vuelven a dar en la bola de la que salen, de cada cien\n\n");
    std::printf("radio de la bola      desde 0   0.00001    0.001\n");
    for (double radio : {1.0, 200.0, 20000.0})
        std::printf("float  %9.0f     %7.2f   %7.2f  %7.2f\n", radio, de_cada_cien<float>(radio, 0),
                    de_cada_cien<float>(radio, 0.00001), de_cada_cien<float>(radio, 0.001));
    for (double radio : {1.0, 200.0, 20000.0})
        std::printf("double %9.0f     %7.2f   %7.2f  %7.2f\n", radio, de_cada_cien<double>(radio, 0),
                    de_cada_cien<double>(radio, 0.00001), de_cada_cien<double>(radio, 0.001));
}
