// Los mismos rayos, contra los árboles que hace y recorre la tarjeta.
#include "maquina.hpp"

#include "construir.hpp"

struct RayoG {
    float o[3], nada, d[3], tampoco;
};
std::vector<RayoG> para_la_tarjeta(const std::vector<Rayo>& rayos) {
    std::vector<RayoG> v;
    for (const Rayo& r : rayos) v.push_back({{r.origen.x, r.origen.y, r.origen.z}, 0, {r.hacia.x, r.hacia.y, r.hacia.z}, 0});
    while (v.size() % 64 != 0) v.push_back(v.back());
    return v;
}

// region: ejemplar
// El árbol de triángulos `cual`, puesto en otro sitio.
VkAccelerationStructureInstanceKHR ejemplar(const Arbolito& cual, V sitio,
                                            float gira) {
    const float c = std::cos(gira), s = std::sin(gira);
    VkAccelerationStructureInstanceKHR x{};
    x.transform = {{{c, 0, s, sitio.x},  // giro y sitio, 48 bytes
                    {0, 1, 0, sitio.y},
                    {-s, 0, c, sitio.z}}};
    x.mask = 0xFF;  // lo ven todos los rayos
    x.accelerationStructureReference = cual.sitio;
    return x;
}
// endregion

constexpr auto PRONTO = VK_BUILD_ACCELERATION_STRUCTURE_PREFER_FAST_BUILD_BIT_KHR;
constexpr auto BUENO = VK_BUILD_ACCELERATION_STRUCTURE_PREFER_FAST_TRACE_BIT_KHR;

// El claustro, su árbol de la CPU para comprobar, y los rayos.
struct Prueba {
    Escena e = claustro();
    Arbol a = Constructor{cosas_de(e), [](Cosas c) { return por_cubetas(c, 16); }, true}.a;
    Rayos r = rayos(a, e, 1280, 720);
};

struct Tanda {
    double millones = 0, preguntas = 0;  // por segundo, y por rayo
    std::vector<float> t;
};
Tanda lanza(const Maquina& m, const Arbolito& arriba, const std::vector<Rayo>& rayos, Modo modo = Modo::SIN_PREGUNTAR) {
    const std::vector<RayoG> g = para_la_tarjeta(rayos);
    const Trozo sale = m.reserva(g.size() * 8), suyos = m.sube(std::span{g});
    const auto n = static_cast<std::uint32_t>(g.size());
    Tanda x{.millones = n / m.lanza(arriba, suyos, sale, n, modo) / 1000};
    const std::vector<float> v = m.baja<float>(sale);
    for (std::size_t i = 0; i < rayos.size(); ++i) x.t.push_back(v[2 * i]), x.preguntas += v[2 * i + 1];
    x.preguntas /= static_cast<double>(rayos.size());
    m.suelta(sale), m.suelta(suyos);
    return x;
}
Arbolito uno_solo(const Maquina& m, const Arbolito& abajo) {
    const std::array uno{ejemplar(abajo, {0, 0, 0}, 0)};
    return m.de_ejemplares(m.sube(std::span{uno}), 1, BUENO);
}

void compara(const Maquina& m) {
    const Prueba p;
    const Trozo puntos = m.sube(std::span{p.e});
    std::println("{:<22}{:>10}{:>8}{:>26}{:>10}{:>12}", "", "hacerlo", "MiB", "Mrayos/s: de cámara", "de rebote", "distintos");
    for (const auto& [nombre, como] : {std::pair{"que se haga pronto", PRONTO}, std::pair{"que se recorra pronto", BUENO}}) {
        const Arbolito abajo = m.de_triangulos(puntos, static_cast<std::uint32_t>(p.e.size()), como);
        const Arbolito arriba = uno_solo(m, abajo);
        std::print("{:<22}{:>7.1f} ms{:>8.0f}", nombre, abajo.ms, static_cast<double>(abajo.trozo.bytes) / (1 << 20));
        long mal = 0;
        for (const auto* grupo : {&p.r.camara, &p.r.rebote}) {
            const Tanda x = lanza(m, arriba, *grupo);
            std::print("{:>{}.0f}", x.millones, grupo == &p.r.camara ? 26 : 10);
            for (std::size_t i = 0; i < grupo->size(); i += 97) {
                Cuenta c;
                const float bien = std::min(recorre(p.a, p.e, (*grupo)[i], c).t, 1e30F);
                mal += std::abs(bien - x.t[i]) <= 1e-3F * bien ? 0 : 1;
            }
        }
        std::println("{:>12}", mal);
    }
}

void pregunta(const Maquina& m) {
    const Prueba p;
    const Arbolito arriba = uno_solo(m, m.de_triangulos(m.sube(std::span{p.e}), static_cast<std::uint32_t>(p.e.size()), BUENO));
    std::println("{:<34}{:>12}{:>20}", "rayos de rebote", "Mrayos/s", "preguntas por rayo");
    for (const auto& [nombre, modo] : {std::pair{"el más cercano", Modo::SIN_PREGUNTAR}, std::pair{"y en cada triángulo, preguntar", Modo::PREGUNTANDO}, std::pair{"solo si da en algo", Modo::SOLO_SI_DA}}) {
        const Tanda x = lanza(m, arriba, p.r.rebote, modo);
        std::println("{:<34}{:>12.0f}{:>20.1f}", nombre, x.millones, x.preguntas);
    }
}

void niveles(const Maquina& m) {
    Escena rosca;
    for (const Triangulo& t : claustro())
        if (rosca.size() < 640000 && t.c.y > 0) rosca.push_back(t);
    const Arbol a = Constructor{cosas_de(rosca), [](Cosas c) { return por_cubetas(c, 16); }, true}.a;
    const Arbolito abajo = m.de_triangulos(m.sube(std::span{rosca}), static_cast<std::uint32_t>(rosca.size()), BUENO);
    std::mt19937 azar{29};
    std::uniform_real_distribution<float> uno{0, 1};
    struct Puesta {
        V sitio;
        float gira;
    };
    std::vector<Puesta> puestas;
    std::vector<VkAccelerationStructureInstanceKHR> ejemplares;
    for (int i = 0; i < 5000; ++i) {
        puestas.push_back({{300 * uno(azar) - 150, 60 * uno(azar), 300 * uno(azar) - 150}, 6.28F * uno(azar)});
        ejemplares.push_back(ejemplar(abajo, puestas.back().sitio, puestas.back().gira));
    }
    const Arbolito arriba = m.de_ejemplares(m.sube(std::span{ejemplares}), 5000, BUENO);
    std::vector<Rayo> rayos;
    for (int i = 0; i < 1 << 20; ++i) {
        const float x = static_cast<float>(i % 1024) / 512 - 1, y = static_cast<float>(i / 1024) / 512 - 1;
        rayos.push_back({{0, 30, 200}, unidad({x, 0.4F * y, -1})});
    }
    const Tanda x = lanza(m, arriba, rayos);
    long mal = 0, dan = 0;
    for (std::size_t i = 0; i < rayos.size(); i += 4999) {
        float cerca = 1e30F;
        for (const auto& [sitio, gira] : puestas) {  // sin árbol de arriba
            const auto vuelve = [c = std::cos(gira), s = std::sin(gira)](V p) {
                return V{c * p.x - s * p.z, p.y, s * p.x + c * p.z};
            };
            const Rayo suyo{vuelve(rayos[i].origen - sitio),
                            vuelve(rayos[i].hacia)};
            Cuenta c;
            cerca = std::min(cerca, recorre(a, rosca, suyo, c).t);
        }
        dan += cerca < 1e30F ? 1 : 0;
        mal += std::abs(cerca - x.t[i]) <= 1e-3F * cerca ? 0 : 1;
    }
    const auto mib = [](VkDeviceSize b) { return static_cast<double>(b) / (1 << 20); };
    std::println("abajo, {} triángulos: {:.1f} MiB, {:.2f} ms", rosca.size(), mib(abajo.trozo.bytes), abajo.ms);
    std::println("arriba, {} ejemplares: {:.2f} MiB, {:.2f} ms", puestas.size(), mib(arriba.trozo.bytes), arriba.ms);
    std::println("{:.0f} millones de rayos por segundo, {} comprobados, {} dan en algo, {} mal", x.millones, (rayos.size() + 4998) / 4999, dan, mal);
}

int main(int n, char** que) {
    const std::string_view paso = n > 1 ? que[1] : "";
    const Maquina m;
    if (paso == "compara") compara(m);
    if (paso == "pregunta") pregunta(m);
    if (paso == "niveles") niveles(m);
}
