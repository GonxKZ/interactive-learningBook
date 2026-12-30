// Una ciudad inventada de 40 000 objetos y diez millones de triángulos justos.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <numeric>
#include <vector>

struct Punto {
    float x, y, z;
};

struct Caja {
    Punto min, max;
};

struct Malla {
    std::vector<Punto> puntos;
    std::vector<unsigned> indices;
    int triangulos() const { return static_cast<int>(indices.size() / 3); }
};

inline std::uint32_t azar(std::uint32_t n) {
    n = (n ^ (n >> 16)) * 0x45d9f3bU;
    n = (n ^ (n >> 16)) * 0x45d9f3bU;
    return n ^ (n >> 16);
}

// Una rejilla de cuadros, cada uno partido en dos triángulos.
template <typename Sitio>
void rejilla(Malla& m, int ancho, int alto, Sitio sitio) {
    const auto base = static_cast<unsigned>(m.puntos.size());
    for (int j = 0; j <= alto; ++j)
        for (int i = 0; i <= ancho; ++i) m.puntos.push_back(sitio(i, j));
    const auto fila = static_cast<unsigned>(ancho + 1);
    for (int j = 0; j < alto; ++j)
        for (int i = 0; i < ancho; ++i) {
            const unsigned a = base + static_cast<unsigned>(j) * fila + static_cast<unsigned>(i);
            for (unsigned v : {a, a + 1, a + fila, a + 1, a + fila + 1, a + fila}) m.indices.push_back(v);
        }
}

// Un edificio de un metro por un metro por un metro: cuatro fachadas con relieve y el tejado.
inline Malla edificio(int ancho, int alto, int techoX, int techoZ, float relieve) {
    Malla m;
    for (int cara = 0; cara < 4; ++cara)
        rejilla(m, ancho, alto, [&](int i, int j) {
            const bool borde = i == 0 || j == 0 || i == ancho || j == alto;
            const auto n = static_cast<std::uint32_t>(i * 37 + j * 101 + cara);
            const float hueco = borde ? 0 : relieve * static_cast<float>(azar(n) % 100) / 100;
            const float u = static_cast<float>(i) / static_cast<float>(ancho) - 0.5F;
            const float v = static_cast<float>(j) / static_cast<float>(alto);
            const float f = 0.5F - hueco;
            const std::array<Punto, 4> lados{{{u, v, f}, {f, v, -u}, {-u, v, -f}, {-f, v, u}}};
            return lados[cara];
        });
    rejilla(m, techoX, techoZ, [&](int i, int j) {
        return Punto{static_cast<float>(i) / static_cast<float>(techoX) - 0.5F, 1,
                     static_cast<float>(j) / static_cast<float>(techoZ) - 0.5F};
    });
    return m;
}

// Un árbol, una farola o una papelera: un perfil que da la vuelta.
inline Malla mueble(int lados, int pisos) {
    Malla m;
    rejilla(m, lados, pisos, [&](int i, int j) {
        const float a = 6.2831853F * static_cast<float>(i % lados) / static_cast<float>(lados);
        const float v = static_cast<float>(j) / static_cast<float>(pisos);
        const float r = v < 0.3F ? 0.12F : 0.5F * std::sin(3.1415927F * (v - 0.1F) / 0.9F);
        return Punto{r * std::cos(a), v, r * std::sin(a)};
    });
    return m;
}

struct Objeto {
    Punto pie;    // el centro de la base
    Punto talla;  // ancho, alto y fondo, en metros
    int clase;    // 0 edificio, 1 mueble
    Caja caja() const {
        return {{pie.x - talla.x / 2, pie.y, pie.z - talla.z / 2},
                {pie.x + talla.x / 2, pie.y + talla.y, pie.z + talla.z / 2}};
    }
};

// Con un centímetro de más por cada lado, para que un redondeo no la tape.
inline Caja holgada(const Caja& c) {
    return {{c.min.x - 0.01F, c.min.y - 0.01F, c.min.z - 0.01F}, {c.max.x + 0.01F, c.max.y + 0.01F, c.max.z + 0.01F}};
}

constexpr int MANZANAS = 50;
constexpr float PASO = 60;  // de una manzana a la siguiente
constexpr float CALLE = 16;

inline std::vector<Objeto> levanta() {
    std::vector<Objeto> todo;
    for (int k = 0; k < MANZANAS * MANZANAS; ++k) {
        const float x = static_cast<float>(k % MANZANAS) * PASO, z = static_cast<float>(k / MANZANAS) * PASO;
        for (int e = 0; e < 4; ++e) {
            const float alto = 12.0F + static_cast<float>(azar(static_cast<std::uint32_t>(k * 16 + e)) % 40);
            const float a = 11 + 22 * static_cast<float>(e % 2), b = 11 + 22 * static_cast<float>(e / 2);
            todo.push_back({{x + a, 0, z + b}, {21, alto, 21}, 0});
        }
        for (int e = 0; e < 12; ++e) {  // tres en cada acera
            const float a = 8 + 14 * static_cast<float>(e % 3), b = PASO - CALLE + 2;
            const float grueso = 1 + static_cast<float>(azar(static_cast<std::uint32_t>(k * 16 + e + 4)) % 3);
            const std::array<Punto, 4> aceras{{{a, 0, -2}, {a, 0, b}, {-2, 0, a}, {b, 0, a}}};
            const Punto p = aceras[e / 3];
            todo.push_back({{x + p.x, 0, z + p.z}, {grueso, 2.5F + grueso, grueso}, 1});
        }
    }
    return todo;
}

// region: plano
// El punto está dentro si a·x + b·y + c·z + d no es negativo.
struct Plano {
    float a, b, c, d;
    float distancia(Punto p) const {
        return a * p.x + b * p.y + c * p.z + d;
    }
};
// endregion

struct Camara {
    Punto ojo;
    float rumbo, cabeceo;      // en radianes
    float campo = 0.8726646F;  // 50° en vertical
    int ancho = 640, alto = 360;
    float cerca = 0.25F, lejos = 5000;

    // La derecha, el arriba y el adelante de la cámara.
    std::array<Punto, 3> ejes() const {
        const float s = std::sin(rumbo), c = std::cos(rumbo), h = std::sin(cabeceo), k = std::cos(cabeceo);
        return {{{-s, 0, c}, {-h * c, k, -h * s}, {k * c, h, k * s}}};
    }
    float foco() const { return 1 / std::tan(campo / 2); }

    std::array<float, 16> matriz() const {  // por columnas, como la pide OpenGL
        const auto [d, u, f] = ejes();
        const float fy = foco(), fx = fy * static_cast<float>(alto) / static_cast<float>(ancho);
        const float p = (lejos + cerca) / (lejos - cerca), q = -2 * lejos * cerca / (lejos - cerca);
        const auto en = [this](Punto e) { return -(e.x * ojo.x + e.y * ojo.y + e.z * ojo.z); };
        return {fx * d.x, fy * u.x, p * f.x, f.x, fx * d.y,   fy * u.y,   p * f.y,       f.y,
                fx * d.z, fy * u.z, p * f.z, f.z, fx * en(d), fy * en(u), p * en(f) + q, en(f)};
    }

    // region: planos
    // Los seis planos salen de sumar y restar filas de la matriz.
    std::array<Plano, 6> planos() const {
        const std::array<float, 16> m = matriz();
        std::array<Plano, 6> seis{};
        for (std::size_t i = 0; i < 6; ++i) {
            const float signo = i % 2 == 0 ? 1.0F : -1.0F;
            std::array<float, 4> v{};
            for (std::size_t c = 0; c < 4; ++c)
                v[c] = m[c * 4 + 3] + signo * m[c * 4 + i / 2];
            const float largo = std::hypot(v[0], v[1], v[2]);
            for (float& x : v) x /= largo;
            seis[i] = {v[0], v[1], v[2], v[3]};
        }
        return seis;
    }
    // endregion

    // Los píxeles del rectángulo que rodea a la caja en la pantalla.
    double pixeles(const Caja& c) const {
        const std::array<float, 16> m = matriz();
        std::array<float, 4> r{1, 1, -1, -1};
        for (unsigned i = 0; i < 8; ++i) {
            const Punto p{i & 1 ? c.max.x : c.min.x, i & 2 ? c.max.y : c.min.y, i & 4 ? c.max.z : c.min.z};
            const auto fila = [&](std::size_t f) { return m[f] * p.x + m[4 + f] * p.y + m[8 + f] * p.z + m[12 + f]; };
            if (fila(3) < cerca) return ancho * alto;
            const float x = fila(0) / fila(3), y = fila(1) / fila(3);
            r = {std::min(r[0], x), std::min(r[1], y), std::max(r[2], x), std::max(r[3], y)};
        }
        const auto tope = [](float v) { return std::clamp(v, -1.0F, 1.0F); };
        return (tope(r[2]) - tope(r[0])) * (tope(r[3]) - tope(r[1])) / 4 * static_cast<float>(ancho * alto);
    }

    float distancia(const Caja& c) const {
        const auto fuera = [](float v, float a, float b) { return std::max({a - v, v - b, 0.0F}); };
        return std::hypot(fuera(ojo.x, c.min.x, c.max.x), fuera(ojo.y, c.min.y, c.max.y),
                          fuera(ojo.z, c.min.z, c.max.z));
    }
};

// region: prueba
enum class Donde { fuera, corta, dentro };

// De las ocho esquinas basta con dos, la que más entra y la que menos.
inline Donde prueba(const Caja& c, const Plano& p) {
    const Punto mas{p.a > 0 ? c.max.x : c.min.x,
                    p.b > 0 ? c.max.y : c.min.y,
                    p.c > 0 ? c.max.z : c.min.z};
    if (p.distancia(mas) < 0) return Donde::fuera;
    const Punto menos{p.a > 0 ? c.min.x : c.max.x,
                      p.b > 0 ? c.min.y : c.max.y,
                      p.c > 0 ? c.min.z : c.max.z};
    return p.distancia(menos) < 0 ? Donde::corta : Donde::dentro;
}
// endregion

struct Cuenta {
    int planos = 0, cajas = 0;
};

// Una caja contra los seis planos. En `pueden` quedan los que aún la cortan.
inline Donde contra(const Caja& c, const std::array<Plano, 6>& planos, unsigned& pueden, Cuenta& n) {
    ++n.cajas;
    for (std::size_t i = 0; i < 6; ++i) {
        if ((pueden >> i & 1U) == 0) continue;
        ++n.planos;
        const Donde d = prueba(c, planos[i]);
        if (d == Donde::fuera) return d;
        if (d == Donde::dentro) pueden &= ~(1U << i);
    }
    return pueden == 0 ? Donde::dentro : Donde::corta;
}

struct Nodo {
    Caja caja;
    int primero, cuantos;    // los objetos que hay debajo
    int izquierda, derecha;  // -1 en una hoja
};

struct Arbol {
    std::vector<int> orden;  // los objetos, juntos los que están cerca
    std::vector<Nodo> nodos;

    Arbol(const std::vector<Objeto>& todo, int por_hoja) : orden(todo.size()) {
        std::iota(orden.begin(), orden.end(), 0);
        parte(todo, 0, static_cast<int>(todo.size()), por_hoja);
    }

    int parte(const std::vector<Objeto>& todo, int primero, int cuantos, int por_hoja) {
        Caja c{{1e9F, 1e9F, 1e9F}, {-1e9F, -1e9F, -1e9F}};
        const auto principio = orden.begin() + primero;
        for (auto i = principio; i != principio + cuantos; ++i) {
            const Caja o = todo[*i].caja();
            c = {{std::min(c.min.x, o.min.x), std::min(c.min.y, o.min.y), std::min(c.min.z, o.min.z)},
                 {std::max(c.max.x, o.max.x), std::max(c.max.y, o.max.y), std::max(c.max.z, o.max.z)}};
        }
        const auto yo = nodos.size();
        nodos.push_back({c, primero, cuantos, -1, -1});
        if (cuantos <= por_hoja) return static_cast<int>(yo);
        const bool en_x = c.max.x - c.min.x > c.max.z - c.min.z;
        const auto donde = [&](int i) {
            const Punto p = todo[i].pie;
            return en_x ? p.x : p.z;
        };
        std::nth_element(principio, principio + cuantos / 2, principio + cuantos, [&](int a, int b) {
            return donde(a) != donde(b) ? donde(a) < donde(b) : a < b;
        });
        const int i = parte(todo, primero, cuantos / 2, por_hoja);
        const int d = parte(todo, primero + cuantos / 2, cuantos - cuantos / 2, por_hoja);
        nodos[yo].izquierda = i, nodos[yo].derecha = d;
        return static_cast<int>(yo);
    }
};

// region: bajar
// Los objetos que no están fuera. Una rama entera se decide en su nodo.
template <typename Haz>
void dentro(const Arbol& a, const std::vector<Objeto>& todo,
            const std::array<Plano, 6>& planos, Cuenta& n, Haz haz,
            int i = 0, unsigned pueden = 0b111111) {
    const Nodo& nodo = a.nodos[i];
    if (contra(nodo.caja, planos, pueden, n) == Donde::fuera) return;
    if (pueden != 0 && nodo.izquierda >= 0) {
        dentro(a, todo, planos, n, haz, nodo.izquierda, pueden);
        dentro(a, todo, planos, n, haz, nodo.derecha, pueden);
        return;
    }
    for (int j = nodo.primero; j < nodo.primero + nodo.cuantos; ++j) {
        const int objeto = a.orden[j];
        unsigned suyos = pueden;
        if (pueden == 0 ||
            contra(todo[objeto].caja(), planos,
                   suyos, n) != Donde::fuera)
            haz(objeto);
    }
}
// endregion

inline Camara en_la_calle() { return {.ojo = {1490, 1.7F, 1492}, .rumbo = 0.05F, .cabeceo = 0.05F}; }
inline Camara en_el_aire() { return {.ojo = {200, 400, 200}, .rumbo = 0.7853982F, .cabeceo = -0.5F, .cerca = 20}; }
