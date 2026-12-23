// Un árbol de cajas en un array, y un rayo que lo recorre.
#pragma once
#include <fstream>
#include <span>

#include "escena.hpp"

constexpr float INFINITO = std::numeric_limits<float>::infinity();

struct Caja {
    V menor{INFINITO, INFINITO, INFINITO}, mayor{-INFINITO, -INFINITO, -INFINITO};
    void crece(V p) {
        menor = {std::min(menor.x, p.x), std::min(menor.y, p.y), std::min(menor.z, p.z)};
        mayor = {std::max(mayor.x, p.x), std::max(mayor.y, p.y), std::max(mayor.z, p.z)};
    }
    void crece(const Caja& c) { crece(c.menor), crece(c.mayor); }
    bool vacia() const { return menor.x > mayor.x; }
    float area() const {
        if (vacia()) return 0;
        const V d = mayor - menor;
        return 2 * (d.x * d.y + d.y * d.z + d.z * d.x);
    }
    V centro() const { return (menor + mayor) * 0.5F; }
};
inline Caja caja_de(const Triangulo& t) {
    Caja c;
    c.crece(t.a), c.crece(t.b), c.crece(t.c);
    return c;
}

// region: nodo
struct alignas(32) Nodo {
    Caja caja;              // 24 bytes
    std::uint32_t otro;     // el segundo hijo, o su primer triángulo
    std::uint16_t cuantas;  // cero si no es una hoja
    std::uint8_t eje;       // por dónde se partió
};
static_assert(sizeof(Nodo) == 32);
// endregion

// region: rayo
struct Rayo {
    V origen, hacia;
    float desde = 0, hasta = INFINITO;  // lo que importa de él
};
// endregion

struct Golpe {
    float t = INFINITO;
    std::uint32_t triangulo = 0xFFFFFFFF;
};

// region: triangulo
// ¿A qué distancia lo cruza? Si no lo cruza, a ninguna.
inline float cruza(const Rayo& r, const Triangulo& t) {
    const V ab = t.b - t.a, ac = t.c - t.a, p = cruz(r.hacia, ac);
    const float det = punto(ab, p);
    if (det == 0) return INFINITO;  // va paralelo
    const V ao = r.origen - t.a, q = cruz(ao, ab);
    const float u = punto(ao, p) / det, v = punto(r.hacia, q) / det;
    if (u < 0 || v < 0 || u + v > 1) return INFINITO;
    const float d = punto(ac, q) / det;
    return d > r.desde && d < r.hasta ? d : INFINITO;
}
// endregion

struct Listo {  // lo que se calcula una vez por rayo
    V inversa;
    std::array<bool, 3> atras;
    explicit Listo(const Rayo& r) : inversa{1 / r.hacia.x, 1 / r.hacia.y, 1 / r.hacia.z}, atras{inversa.x < 0, inversa.y < 0, inversa.z < 0} {}
};

// Unas pocas veces el error de redondeo de un float.
constexpr float HOLGURA = 1 + 4 * std::numeric_limits<float>::epsilon();

// region: losas
// Se recorta el intervalo con cada par de caras. Si queda algo, la toca.
inline bool toca(const Caja& c, const Rayo& r, const Listo& l) {
    float entra = r.desde, sale = r.hasta;
    for (int k = 0; k < 3; ++k) {
        const float a = (c.menor[k] - r.origen[k]) * l.inversa[k];
        const float b = (c.mayor[k] - r.origen[k]) * l.inversa[k];
        entra = std::max(entra, l.atras[k] ? b : a);
        sale = std::min(sale, (l.atras[k] ? a : b) * HOLGURA);
    }
    return entra <= sale;
}
// endregion

struct Arbol {
    std::vector<Nodo> nodos;
    std::vector<std::uint32_t> orden;  // las cosas, hoja a hoja

    // Karras y Aila, ecuación 1, con 1 por caja y 1 por triángulo.
    double coste() const {
        double suma = 0;
        for (const Nodo& n : nodos) suma += n.caja.area() * (n.cuantas == 0 ? 1.0 : static_cast<double>(n.cuantas));
        return suma / nodos[0].caja.area();
    }
};

// Hacer un árbol cuesta unos segundos. Los programas de después lo leen hecho.
template <typename T>
void escribe(std::ofstream& f, const std::vector<T>& v) {
    const std::size_t n = v.size();
    f.write(reinterpret_cast<const char*>(&n), sizeof n);
    f.write(reinterpret_cast<const char*>(v.data()), static_cast<std::streamsize>(n * sizeof(T)));
}
template <typename T>
void lee(std::ifstream& f, std::vector<T>& v) {
    std::size_t n = 0;
    f.read(reinterpret_cast<char*>(&n), sizeof n);
    v.resize(n);
    f.read(reinterpret_cast<char*>(v.data()), static_cast<std::streamsize>(n * sizeof(T)));
}
inline void guarda(const Arbol& a, const char* nombre) {
    std::ofstream f{nombre, std::ios::binary};
    escribe(f, a.nodos), escribe(f, a.orden);
}
inline Arbol abre_arbol(const char* nombre) {
    std::ifstream f{nombre, std::ios::binary};
    Arbol a;
    lee(f, a.nodos), lee(f, a.orden);
    return a;
}

struct Cuenta {
    long nodos = 0, triangulos = 0;
};

// region: recorre
inline Golpe recorre(const Arbol& a, const Escena& e, Rayo r, Cuenta& c) {
    const Listo l{r};
    Golpe g;
    std::array<std::uint32_t, 128> pendientes;  // la pila
    int n = 0;
    for (std::uint32_t i = 0;;) {
        const Nodo& nodo = a.nodos[i];
        ++c.nodos;
        if (toca(nodo.caja, r, l)) {
            if (nodo.cuantas == 0) {  // primero el que le pilla antes
                const bool al_reves = l.atras[nodo.eje];
                pendientes[n++] = al_reves ? i + 1 : nodo.otro;
                i = al_reves ? nodo.otro : i + 1;
                continue;
            }
            for (std::uint32_t k = 0; k < nodo.cuantas; ++k) {
                const std::uint32_t t = a.orden[nodo.otro + k];
                ++c.triangulos;
                const float d = cruza(r, e[t]);
                if (d < g.t) g = {d, t}, r.hasta = d;  // lo demás, más cerca
            }
        }
        if (n == 0) return g;
        i = pendientes[--n];
    }
}
// endregion

// Los rayos de una cámara y, desde donde dan, otros en cualquier dirección.
struct Rayos {
    std::vector<Rayo> camara, rebote;
};
inline Rayos rayos(const Arbol& a, const Escena& e, int ancho = 320, int alto = 180) {
    Rayos todos;
    std::mt19937 azar{3};
    std::normal_distribution<float> n;
    const V ojo{-10, 3.2F, 7}, al = unidad(V{0, 2.4F, 0} - ojo), derecha = unidad(cruz(al, {0, 1, 0})), arriba = cruz(derecha, al);
    for (int y = 0; y < alto; ++y)
        for (int x = 0; x < ancho; ++x) {
            const float u = (static_cast<float>(x) + 0.5F) / static_cast<float>(alto) - 0.5F * static_cast<float>(ancho) / static_cast<float>(alto);
            const float v = 0.5F - (static_cast<float>(y) + 0.5F) / static_cast<float>(alto);
            const Rayo r{ojo, unidad(al + derecha * u + arriba * v)};
            todos.camara.push_back(r);
            Cuenta c;
            const Golpe g = recorre(a, e, r, c);
            if (g.t == INFINITO) continue;
            const Triangulo& t = e[g.triangulo];
            V normal = unidad(cruz(t.b - t.a, t.c - t.a));
            if (punto(normal, r.hacia) > 0) normal = normal * -1;
            const V rumbo = unidad(unidad({n(azar), n(azar), n(azar)}) + normal * 1.001F);
            todos.rebote.push_back({r.origen + r.hacia * g.t + normal * 0.001F, rumbo});
        }
    return todos;
}
