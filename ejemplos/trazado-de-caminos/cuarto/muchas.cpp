// Dos mil bombillas y un rayo de sombra por punto.
#include "cuarto.hpp"

struct Bombilla {
    Vec sitio;
    float fuerza;
};

struct Punto {
    Vec sitio, normal;
    float color;
};

struct Escena {
    Cuarto cuarto;
    std::vector<Bombilla> bombillas;
    int ancho = 144, alto = 48;
    std::vector<Punto> puntos;
    std::size_t donde(int x, int y) const {
        return static_cast<std::size_t>(y * ancho + x);
    }
    bool esta(int x, int y) const {
        return x >= 0 && y >= 0 && x < ancho && y < alto;
    }
    const Bombilla& bombilla(int cual) const {
        return bombillas[static_cast<std::size_t>(cual)];
    }
};

// region: reserva
struct Reserva {
    int bombilla = -1;
    float suma = 0;    // los pesos de las que han pasado
    int vistas = 0;
    float vale = 0;    // por cuánto se multiplica la elegida

    void pasa(int cual, float peso, int cuantas, Azar& azar) {
        suma += peso;
        vistas += cuantas;
        if (azar() * suma < peso) bombilla = cual;
    }
};
// endregion

Escena escena() {
    Escena e{.cuarto = cuarto_con_lampara(1), .bombillas = {}, .puntos = {}};
    e.cuarto.paredes.pop_back();  // sin la lámpara
    for (Canica& c : e.cuarto.canicas) c.material = Material::mate;
    Azar azar(41);
    for (int i = 0; i < 2000; ++i) {
        const float x = -3.3F + 6.6F * azar(), z = -2.1F + 8.7F * azar();
        const float baja = azar() * azar();
        const float u = azar();
        // Casi todas dan poca luz y unas pocas, mucha.
        e.bombillas.push_back({{x, 3.7F - 1.5F * baja, z}, 0.002F / (0.01F + u * u)});
    }
    for (int y = 0; y < e.alto; ++y)
        for (int x = 0; x < e.ancho; ++x) {
            const Rayo rayo = rayo_del_cuarto(x + 0.5F, y + 0.5F, e.ancho, e.alto);
            Choque c;
            busca(e.cuarto, rayo, c);
            const Vec normal = punto(c.normal, rayo.direccion) < 0 ? c.normal : -c.normal;
            e.puntos.push_back({c.sitio, normal, brillo(c.de.color)});
        }
    return e;
}

// region: sin-sombra
// Lo que daría una bombilla si no hubiera nada en medio.
float sin_sombra(const Punto& p, const Bombilla& b) {
    const Vec va = b.sitio - p.sitio;
    const float lejos2 = punto(va, va);
    const float coseno = punto(p.normal, va) / std::sqrt(lejos2);
    if (coseno <= 0) return 0;
    const float devuelve = p.color * std::numbers::inv_pi_v<float>;
    return b.fuerza * devuelve * coseno / lejos2;
}
// endregion

bool se_ve(const Escena& e, const Punto& p, const Bombilla& b) {
    const Vec va = b.sitio - p.sitio;
    const float lejos = largo(va);
    Choque algo{.t = lejos * 0.9999F, .sitio = {}, .normal = {}, .de = {}};
    return !busca(e.cuarto, {p.sitio, va * (1 / lejos)}, algo);
}

// region: candidatas
// Pasan unas cuantas bombillas cogidas al azar y se queda una.
Reserva candidatas(const Escena& e, const Punto& p, int cuantas,
                   Azar& azar) {
    Reserva r;
    const auto n = static_cast<float>(e.bombillas.size());
    for (int i = 0; i < cuantas; ++i) {
        const int cual = static_cast<int>(azar() * n);
        const float luz = sin_sombra(p, e.bombilla(cual));
        r.pasa(cual, luz * n, 1, azar);  // la densidad era 1 / n
    }
    if (r.suma > 0) {
        const float luz = sin_sombra(p, e.bombilla(r.bombilla));
        r.vale = r.suma / (static_cast<float>(r.vistas) * luz);
    }
    return r;
}
// endregion

struct Prestada {
    Reserva reserva;
    const Punto* de;  // el punto que la llenó
};

// region: juntar
// Cada reserva entra como una sola candidata, con el peso de todas las
// que vio.
Reserva junta(const Escena& e, const Punto& p,
              const std::vector<Prestada>& todas, bool sin_sesgo,
              Azar& azar) {
    Reserva s;
    for (const auto& [r, de] : todas) {
        const float luz =
            r.bombilla < 0 ? 0 : sin_sombra(p, e.bombilla(r.bombilla));
        const float peso = luz * r.vale * static_cast<float>(r.vistas);
        s.pasa(r.bombilla, peso, r.vistas, azar);
    }
    if (s.suma <= 0) return {-1, 0, s.vistas, 0};

    const Bombilla& elegida = e.bombilla(s.bombilla);
    int entre = s.vistas;
    if (sin_sesgo) {
        // Solo cuentan los puntos que podrían haber sacado esta bombilla.
        entre = 0;
        for (const auto& [r, de] : todas)
            if (sin_sombra(*de, elegida) > 0 && se_ve(e, *de, elegida))
                entre += r.vistas;
        // Si aquí no llega, tampoco se la puede prestar a nadie después.
        if (!se_ve(e, p, elegida)) entre = 0;
    }
    const float luz = sin_sombra(p, elegida);
    if (entre > 0) s.vale = s.suma / (static_cast<float>(entre) * luz);
    return s;
}
// endregion

// region: vecinos
Reserva con_vecinos(const Escena& e, const std::vector<Reserva>& todas,
                    int x, int y, bool sin_sesgo, Azar& azar) {
    std::vector<Prestada> juntas;
    const auto coge = [&](int a, int b) {
        const std::size_t i = e.donde(a, b);
        juntas.push_back({todas[i], &e.puntos[i]});
    };
    coge(x, y);
    for (int i = 0; i < 5; ++i) {
        const int a = x + static_cast<int>(azar() * 17) - 8;
        const int b = y + static_cast<int>(azar() * 9) - 4;
        if (e.esta(a, b)) coge(a, b);
    }
    return junta(e, e.puntos[e.donde(x, y)], juntas, sin_sesgo, azar);
}
// endregion

int main() {
    const Escena e = escena();
    const std::size_t n = e.puntos.size();
    std::vector<double> buena(n);
    double total = 0;
    por_filas(e.alto, [&](int y) {
        for (int x = 0; x < e.ancho; ++x) {
            const auto i = static_cast<std::size_t>(y * e.ancho + x);
            for (const Bombilla& b : e.bombillas)
                if (se_ve(e, e.puntos[i], b)) buena[i] += sin_sombra(e.puntos[i], b);
        }
    });
    for (double b : buena) total += b;

    std::printf("2000 bombillas, %zu puntos\n\n", n);
    std::printf("                                    rayos    fallo           luz\n");
    struct Caso { const char* nombre; int candidatas; int vueltas; bool sin_sesgo; int fotos; };
    for (const Caso caso : {Caso{"una bombilla al azar", 1, 0, false, 1}, Caso{"una de 32", 32, 0, false, 1},
                            Caso{"una de 1000", 1000, 0, false, 1},
                            Caso{"32 y las de los vecinos", 32, 2, false, 1},
                            Caso{"lo mismo, sin sesgo", 32, 2, true, 1},
                            Caso{"y las de veinte fotogramas", 32, 1, false, 20},
                            Caso{"lo mismo, sin sesgo", 32, 1, true, 20}}) {
        // Con una sola casi toda la luz llega de unos pocos golpes de suerte.
        const int veces = caso.fotos > 1 ? 48 : caso.candidatas == 1 ? 6000 : 200;
        std::vector<double> cuadrados(n), luces;
        for (int v = 0; v < veces; ++v) {
            std::vector<Reserva> reservas(n), anteriores;
            std::vector<double> sale(n);
            int tirada = 0;
            const auto por_puntos = [&](auto hacer) {
                ++tirada;
                por_filas(e.alto, [&](int y) {
                    for (int x = 0; x < e.ancho; ++x) {
                        const auto i = static_cast<std::size_t>(y * e.ancho + x);
                        Azar azar((static_cast<std::uint64_t>(v) * 100 + static_cast<std::uint64_t>(tirada)) * 100'000 + i);
                        hacer(x, y, i, azar);
                    }
                });
            };
            for (int foto = 0; foto < caso.fotos; ++foto) {
                por_puntos([&](int, int, std::size_t i, Azar& azar) {
                    reservas[i] = candidatas(e, e.puntos[i], caso.candidatas, azar);
                    // Si está a la sombra no se la pasa a nadie.
                    if (caso.vueltas > 0 && reservas[i].bombilla >= 0 &&
                        !se_ve(e, e.puntos[i], e.bombilla(reservas[i].bombilla)))
                        reservas[i].vale = 0;
                    if (!anteriores.empty()) {
                        // Las de antes no cuentan más que veinte fotogramas.
                        Reserva antes = anteriores[i];
                        antes.vistas = std::min(antes.vistas, 20 * reservas[i].vistas);
                        reservas[i] = junta(e, e.puntos[i], {{reservas[i], &e.puntos[i]}, {antes, &e.puntos[i]}},
                                            caso.sin_sesgo, azar);
                    }
                });
                for (int vuelta = 1; vuelta <= caso.vueltas; ++vuelta) {
                    std::vector<Reserva> nuevas(n);
                    por_puntos([&](int x, int y, std::size_t i, Azar& azar) {
                        nuevas[i] = con_vecinos(e, reservas, x, y, caso.sin_sesgo, azar);
                    });
                    reservas = nuevas;
                }
                anteriores = reservas;
            }
            por_puntos([&](int, int, std::size_t i, Azar&) {
                const Reserva& r = reservas[i];
                double luz = 0;
                if (r.bombilla >= 0 && r.vale > 0) {
                    const Bombilla& b = e.bombilla(r.bombilla);
                    if (se_ve(e, e.puntos[i], b)) luz = sin_sombra(e.puntos[i], b) * r.vale;
                }
                sale[i] = luz;
                cuadrados[i] += (luz - buena[i]) * (luz - buena[i]) / veces;
            });
            double suya = 0;
            for (double l : sale) suya += l;
            luces.push_back(100 * suya / total);
        }
        // La luz de toda la imagen, y cuánto puede bailar esa media.
        double luz = 0, baila = 0;
        for (double l : luces) luz += l / veces;
        for (double l : luces) baila += (l - luz) * (l - luz) / (veces - 1);
        // El fallo de cada punto, comparado con la luz que le toca a él.
        double fallo = 0;
        for (std::size_t i = 0; i < n; ++i)
            fallo += 100 * std::sqrt(cuadrados[i]) / buena[i] / static_cast<double>(n);
        std::printf("%-34s   %d   %7.1f %%  %6.1f ± %.1f %%\n", caso.nombre, caso.vueltas > 0 ? 2 : 1, fallo, luz,
                    std::sqrt(baila / veces));
    }
}
