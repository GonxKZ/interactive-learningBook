#include <print>
#include <string_view>

#include "pintor.hpp"
#include "precios.hpp"

struct Escena {
    std::vector<Objeto> ciudad = levanta();
    Arbol arbol{ciudad, 4};
    Pintor pintor{640, 360};

    std::vector<int> en_el_frustum(const Camara& c, Cuenta& n) const {
        std::vector<int> quedan;
        dentro(arbol, ciudad, c.planos(), n, [&](int i) { quedan.push_back(i); });
        return quedan;
    }

    // Se dibuja todo, y después se pregunta por la caja de cada uno.
    std::vector<int> sin_tapar(const Camara& c, const std::vector<int>& cuales) {
        pintor.empieza(c);
        for (int i : cuales) pintor.dibuja(i, ciudad[i], pintor.nivel(ciudad[i], 0));
        std::vector<int> vistos;
        std::vector<std::pair<int, gl::nombre>> preguntas;
        for (int i : cuales) {
            const Caja caja = holgada(ciudad[i].caja());
            if (c.distancia(caja) < 1) vistos.push_back(i);
            else preguntas.emplace_back(i, pintor.pregunta(caja));
        }
        for (const auto& [i, q] : preguntas)
            if (pintor.respuesta(q) > 0) vistos.push_back(i);
        return vistos;
    }

    // region: nivel
    // La basta, si se aparta de la buena menos de un píxel.
    int nivel(const Camara& c, const Objeto& o) const {
        const float metros = pintor.nivel(o, 1).error *
                             std::max({o.talla.x, o.talla.y, o.talla.z});
        const float visto =
            2 * c.distancia(o.caja()) * std::tan(c.campo / 2);
        return metros / visto * static_cast<float>(c.alto) < 1 ? 1 : 0;
    }
    // endregion

    long triangulos(const std::vector<int>& cuales, const Camara* c) const {
        long t = 0;
        for (int i : cuales) t += pintor.nivel(ciudad[i], c ? nivel(*c, ciudad[i]) : 0).triangulos();
        return t;
    }
    std::size_t mallas(const std::vector<int>& cuales, const Camara& c) const {
        std::set<std::pair<int, int>> distintas;
        for (int i : cuales) distintas.emplace(ciudad[i].clase, nivel(c, ciudad[i]));
        return distintas.size();
    }
};

void quedan(Escena& e, const Camara& c, const char* nombre) {
    std::println("{:<24}{:>8}{:>12}{:>10}", nombre, "objetos", "triángulos", "llamadas");
    const auto fila = [](const char* capa, std::size_t objetos, long triangulos, std::size_t llamadas) {
        std::println("  {:<22}{:>8}{:>12}{:>10}", capa, objetos, triangulos, llamadas);
    };
    std::vector<int> todos(e.ciudad.size());
    std::iota(todos.begin(), todos.end(), 0);
    fila("la ciudad", todos.size(), e.triangulos(todos, nullptr), todos.size());
    Cuenta n;
    const std::vector<int> cerca = e.en_el_frustum(c, n);
    fila("dentro del frustum", cerca.size(), e.triangulos(cerca, nullptr), cerca.size());
    const std::vector<int> vistos = e.sin_tapar(c, cerca);
    fila("sin tapar", vistos.size(), e.triangulos(vistos, nullptr), vistos.size());
    fila("con el detalle justo", vistos.size(), e.triangulos(vistos, &c), vistos.size());
    fila("con instancias", vistos.size(), e.triangulos(vistos, &c), e.mallas(vistos, c));
    e.pintor.empieza(c);
    for (int i : cerca) e.pintor.dibuja(i, e.ciudad[i], e.pintor.nivel(e.ciudad[i], 0));
    std::println("  en la imagen salen {}", distintos(e.pintor.imagen()));
}

void cuesta(Escena& e, const Camara& c, const char* nombre) {
    const Precios p;
    std::println("{:<28}{:>9}{:>8}{:>8}{:>9}", nombre, "decidir", "CPU", "GPU", "tarda");
    const auto fila = [](const char* capa, double decidir, double cpu, double gpu) {
        std::println("  {:<26}{:>9}{:>8}{:>8}{:>6} ms", capa, con_coma(decidir / 1000, 3), con_coma((decidir + cpu) / 1000, 2),
                     con_coma(gpu / 1000, 2), con_coma(std::max(decidir + cpu, gpu) / 1000, 2));
    };
    std::vector<int> todos(e.ciudad.size());
    std::iota(todos.begin(), todos.end(), 0);
    const auto uno_a_uno = [&](const char* capa, const std::vector<int>& cuales, double decidir) {
        fila(capa, decidir, static_cast<double>(cuales.size()) * p.llamada, static_cast<double>(e.triangulos(cuales, nullptr)) * p.triangulo);
    };
    uno_a_uno("dibujar la ciudad", todos, 0);
    Cuenta n, ramas;
    for (const Objeto& o : e.ciudad) {
        unsigned pueden = 0b111111;
        contra(o.caja(), c.planos(), pueden, n);
    }
    const std::vector<int> cerca = e.en_el_frustum(c, ramas);
    uno_a_uno("frustum, objeto a objeto", cerca, n.planos * p.plano);
    uno_a_uno("frustum, por ramas", cerca, ramas.planos * p.plano);
    // region: juntos
    const auto copias = static_cast<double>(cerca.size());
    const double elegir = copias * p.plano;  // el nivel de cada una
    fila("y detalle e instancias", ramas.planos * p.plano + elegir,
         static_cast<double>(e.mallas(cerca, c)) * p.llamada +
             copias * p.copia,
         static_cast<double>(e.triangulos(cerca, &c)) * p.triangulo);
    // endregion
}

int main(int, char** argv) {
    Escena e;
    const bool precio = std::string_view{argv[1]} == "cuesta";
    (precio ? cuesta : quedan)(e, en_la_calle(), "desde la calle");
    (precio ? cuesta : quedan)(e, en_el_aire(), "desde el aire");
}
