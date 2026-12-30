#include <deque>
#include <print>
#include <string_view>

#include "pintor.hpp"
#include "precios.hpp"

struct Resultado {
    Reloj reloj;
    int preguntas = 0, dibujados = 0;
    std::vector<std::uint32_t> imagen;
};

struct Escena {
    std::vector<Objeto> ciudad = levanta();
    Arbol arbol{ciudad, 4};
    Pintor pintor{640, 360};
    Precios precios;
    // Lo que se recuerda de un fotograma a otro.
    std::vector<int> vistos = std::vector<int>(arbol.nodos.size(), -2);
    std::vector<char> ayer = std::vector<char>(ciudad.size(), 1);
    std::vector<int> padre = std::vector<int>(arbol.nodos.size(), -1);
    int fotograma = 0;

    Escena() {
        for (std::size_t i = 0; i < arbol.nodos.size(); ++i)
            if (const Nodo& n = arbol.nodos[i]; n.izquierda >= 0)
                padre[n.izquierda] = padre[n.derecha] = static_cast<int>(i);
    }

    double dibuja(Resultado& r, int i) {
        const Nivel& n = pintor.nivel(ciudad[i], 0);
        ++r.dibujados;
        pintor.dibuja(i, ciudad[i], n);
        return r.reloj.manda(precios.llamada, n.triangulos() * precios.triangulo);
    }
    // Devuelve lo que se ve de la caja y cuándo lo sabe la CPU.
    std::pair<unsigned, double> pregunta(Resultado& r, const Camara& c, const Caja& caja) {
        ++r.preguntas;
        const unsigned v = pintor.respuesta(pintor.pregunta(caja));
        return {v, r.reloj.manda(precios.pregunta, c.pixeles(caja) * precios.pixel) + precios.vuelta};
    }
    std::vector<int> por_distancia(const Camara& c) const {
        std::vector<int> d;
        Cuenta n;
        dentro(arbol, ciudad, c.planos(), n, [&](int i) { d.push_back(i); });
        std::ranges::stable_sort(d, {}, [&](int i) { return c.distancia(ciudad[i].caja()); });
        return d;
    }

    Resultado todo(const Camara& c) {
        Resultado r;
        for (int i : por_distancia(c)) dibuja(r, i);
        return r;
    }

    // region: ingenuo
    Resultado de_uno_en_uno(const Camara& c) {
        Resultado r;
        for (int i : por_distancia(c)) {
            const Caja caja = holgada(ciudad[i].caja());
            if (c.distancia(caja) > 1) {
                const auto [vistos, cuando] = pregunta(r, c, caja);
                r.reloj.espera_hasta(cuando);
                if (vistos == 0) continue;
            }
            dibuja(r, i);
        }
        return r;
    }
    // endregion

    // region: jerarquia
    void por_ramas(Resultado& r, const Camara& c, int nodo) {
        const Nodo& n = arbol.nodos[nodo];
        if (fuera(c, n.caja)) return;
        if (c.distancia(n.caja) > 1) {
            const auto [vistos, cuando] = pregunta(r, c, holgada(n.caja));
            r.reloj.espera_hasta(cuando);
            if (vistos == 0) return;
        }
        if (n.izquierda < 0) {
            for (int j = 0; j < n.cuantos; ++j)
                dibuja(r, arbol.orden[n.primero + j]);
            return;
        }
        const auto [cerca, lejos] = hijos(c, n);
        por_ramas(r, c, cerca);
        por_ramas(r, c, lejos);
    }
    // endregion

    // Sekulic: se dibuja lo que se vio ayer y se pregunta para mañana.
    Resultado con_lo_de_ayer(const Camara& c) {
        Resultado r;
        std::vector<char> hoy(ciudad.size(), 1);
        std::vector<std::pair<int, gl::nombre>> abiertas;
        for (int i : por_distancia(c)) {
            const Caja caja = holgada(ciudad[i].caja());
            if (ayer[i] != 0 || c.distancia(caja) <= 1) {
                ++r.preguntas, ++r.dibujados;
                const Nivel& n = pintor.nivel(ciudad[i], 0);
                abiertas.emplace_back(i, pintor.dibuja_y_pregunta(i, ciudad[i], n));
                r.reloj.manda(precios.pregunta, n.triangulos() * precios.triangulo);
            } else {
                ++r.preguntas;
                abiertas.emplace_back(i, pintor.pregunta(caja));
                r.reloj.manda(precios.pregunta, c.pixeles(caja) * precios.pixel);
            }
        }
        for (const auto& [i, q] : abiertas) hoy[i] = pintor.respuesta(q) > 0 ? 1 : 0;
        ayer = hoy;
        return r;
    }

    struct Pendiente {
        int nodo;
        unsigned vistos;
        double cuando;
    };

    // Lo que se vio ayer se dibuja ya. De lo demás se pregunta por ramas.
    Resultado coherente(const Camara& c) {
        Resultado r;
        std::vector<int> por_mirar{0};
        std::deque<Pendiente> preguntas;
        std::vector<char> dibujado(arbol.nodos.size(), 0);
        ++fotograma;

        const auto abre = [&](int nodo) {
            const Nodo& n = arbol.nodos[nodo];
            if (n.izquierda >= 0) {
                const auto [cerca, lejos] = hijos(c, n);
                por_mirar.push_back(lejos);
                por_mirar.push_back(cerca);
            } else if (dibujado[nodo] == 0) {
                dibujado[nodo] = 1;
                for (int j = 0; j < n.cuantos; ++j) dibuja(r, arbol.orden[n.primero + j]);
            }
        };
        const auto apunta = [&](int nodo) {  // se ve él y los que lo contienen
            for (int i = nodo; i >= 0; i = padre[i]) vistos[i] = fotograma;
        };

        while (!por_mirar.empty() || !preguntas.empty()) {
            // region: respuestas
            // Las que han llegado. Solo se espera si no hay otra cosa.
            while (!preguntas.empty() &&
                   (preguntas.front().cuando <= r.reloj.ahora() ||
                    por_mirar.empty())) {
                const Pendiente p = preguntas.front();
                preguntas.pop_front();
                r.reloj.espera_hasta(p.cuando);
                if (p.vistos > 0) apunta(p.nodo), abre(p.nodo);
            }
            // endregion
            if (por_mirar.empty()) continue;
            const int nodo = por_mirar.back();
            por_mirar.pop_back();
            const Nodo& n = arbol.nodos[nodo];
            if (fuera(c, n.caja)) continue;
            if (c.distancia(n.caja) <= 1) {
                apunta(nodo), abre(nodo);
                continue;
            }
            // region: coherente
            const bool se_vio_ayer = vistos[nodo] == fotograma - 1;
            const bool es_hoja = n.izquierda < 0;
            if (!se_vio_ayer || es_hoja) {
                const auto [cuantos, cuando] =
                    pregunta(r, c, holgada(n.caja));
                preguntas.push_back({nodo, cuantos, cuando});
            }
            if (se_vio_ayer) abre(nodo);  // sin esperar
            // endregion
        }
        return r;
    }

    static bool fuera(const Camara& c, const Caja& caja) {
        unsigned seis = 0b111111;
        Cuenta n;
        return contra(caja, c.planos(), seis, n) == Donde::fuera;
    }
    std::pair<int, int> hijos(const Camara& c, const Nodo& n) const {
        const float a = c.distancia(arbol.nodos[n.izquierda].caja);
        const float b = c.distancia(arbol.nodos[n.derecha].caja);
        return a <= b ? std::pair{n.izquierda, n.derecha} : std::pair{n.derecha, n.izquierda};
    }
};

struct Medida {
    std::array<Resultado, 5> sumas{};
    std::array<double, 5> tarda{};
    std::array<int, 5> faltan{};
};

// La cámara anda y gira. Los dos últimos fotogramas son los que cuentan.
Medida mide(bool calle, double vuelta, const std::array<bool, 5>& cuales) {
    Camara c = calle ? en_la_calle() : en_el_aire();
    Escena e;
    e.precios.vuelta = vuelta;
    Medida suma;
    for (int f = 0; f < 6; ++f) {
        std::vector<std::uint32_t> buena;
        for (std::size_t m = 0; m < 5; ++m) {
            if (f < (m < 3 ? 4 : m == 3 ? 3 : 0) || !cuales[m]) continue;
            e.pintor.empieza(c);
            Resultado r;
            if (m == 0) r = e.todo(c);
            if (m == 1) r = e.de_uno_en_uno(c);
            if (m == 2) e.por_ramas(r, c, 0);
            if (m == 3) r = e.con_lo_de_ayer(c);
            if (m == 4) r = e.coherente(c);
            if (f < 4) continue;
            const std::vector<std::uint32_t> imagen = e.pintor.imagen();
            if (m == 0) buena = imagen;
            for (std::size_t i = 0; i < imagen.size(); ++i) suma.faltan[m] += imagen[i] != buena[i];
            suma.sumas[m].preguntas += r.preguntas;
            suma.sumas[m].dibujados += r.dibujados;
            suma.sumas[m].reloj.cpu_parada += r.reloj.cpu_parada;
            suma.tarda[m] += r.reloj.total();
        }
        c.rumbo += 0.03F;
        c.ojo.x += 0.1F;
    }
    return suma;
}

int main(int, char** argv) {
    const std::array<const char*, 5> nombres{"dibujarlo todo", "de uno en uno", "por ramas", "con lo de ayer",
                                             "ramas y lo de ayer"};
    const std::string_view que = argv[1];
    if (que == "vueltas") {
        const std::array<bool, 5> cuales{true, false, false, true, true};
        const std::array<double, 4> vueltas{10, 100, 1000, 5000};
        std::array<Medida, 4> medidas;
        for (std::size_t v = 0; v < 4; ++v) medidas[v] = mide(true, vueltas[v], cuales);
        std::println("{:<22}{:>9}{:>9}{:>9}{:>9}", "si la vuelta son", "0,01 ms", "0,1 ms", "1 ms", "5 ms");
        for (std::size_t m = 0; m < 5; ++m) {
            if (!cuales[m]) continue;
            std::print("{:<22}", nombres[m]);
            for (const Medida& una : medidas) std::print("{:>9}", con_coma(una.tarda[m] / 2000, 1));
            std::println("");
        }
        return 0;
    }
    const bool calle = que == "calle";
    const Medida r = mide(calle, Precios{}.vuelta, {true, calle, true, calle, true});
    std::println("{:<22}{:>9}{:>11}{:>12}{:>10}{:>7}", argv[1], "preguntas", "dibujados", "CPU parada", "tarda", "mal");
    for (std::size_t m = 0; m < 5; ++m)
        if (r.tarda[m] > 0)
            std::println("{:<22}{:>9}{:>11}{:>9} ms{:>7} ms{:>7}", nombres[m], r.sumas[m].preguntas / 2, r.sumas[m].dibujados / 2,
                         con_coma(r.sumas[m].reloj.cpu_parada / 2000, 1), con_coma(r.tarda[m] / 2000, 1), r.faltan[m] / 2);
    std::println("mal: los píxeles que no son como al dibujarlo todo");
}
