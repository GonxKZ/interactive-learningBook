#include <iostream>
#include <vector>

struct Vertice { double x, y, z, s; };  // s, la columna de la textura
struct Plano { double nx, ny, nz, distancia; };

// region: recortar
double dentro(const Plano &p, const Vertice &v) {
    return p.nx * v.x + p.ny * v.y + p.nz * v.z - p.distancia;
}

// Se queda con la parte del polígono que está dentro del plano.
std::vector<Vertice> recortar(const std::vector<Vertice> &poligono,
                              const Plano &plano) {
    std::vector<Vertice> sale;
    for (std::size_t i = 0; i < poligono.size(); i++) {
        const Vertice &a = poligono[i];
        const Vertice &b = poligono[(i + 1) % poligono.size()];
        double da = dentro(plano, a), db = dentro(plano, b);
        if (da >= 0) sale.push_back(a);
        if ((da >= 0) != (db >= 0)) {
            double t = da / (da - db);
            sale.push_back({a.x + t * (b.x - a.x), a.y + t * (b.y - a.y),
                            a.z + t * (b.z - a.z), a.s + t * (b.s - a.s)});
        }
    }
    return sale;
}
// endregion

void escribir(const char *que, const std::vector<Vertice> &poligono) {
    std::cout << que << ": " << poligono.size() << " vértices\n";
    for (const auto &[x, y, z, s] : poligono)
        std::cout << "  (" << x << ", " << y << ", " << z << ")  s = " << s
                  << '\n';
}

int main() {
    // Una pared que empieza detrás del ojo y se sale por la derecha.
    std::vector<Vertice> pared{
        {1, 0, -1, 0}, {1, 2, -1, 0}, {9, 2, 7, 64}, {9, 0, 7, 64}};
    escribir("entera", pared);
    // Lo que está al menos a 1 del ojo.
    pared = recortar(pared, {0, 0, 1, 1});
    escribir("por delante del ojo", pared);
    // El lado derecho de lo que se ve: x no puede pasar de 1,5 z.
    pared = recortar(pared, {-2, 0, 3, 0});
    escribir("sin lo que sale por la derecha", pared);
}
