// Un fotograma de 1920 × 1080 en doce pases: qué declara, qué sobra, cuánta
// memoria pide, quién espera a quién y qué sale si nadie espera.
#include <format>
#include <map>
#include <print>
#include <set>
#include <string_view>

#include "pases.hpp"
#include "tarjeta.hpp"

// Millones de bytes, con un decimal y coma.
std::string mb(std::size_t bytes) {
    std::string s = std::format("{:.1f}", double(bytes) / 1e6);
    std::ranges::replace(s, '.', ',');
    return s;
}
std::string con_espacios(std::size_t n) {
    std::string s = std::to_string(n);
    if (s.size() < 5) return s;
    for (std::size_t i = s.size(); i > 3;) s.insert(i -= 3, "\u202f");
    return s;
}

Grafo compilado(const Ajustes& a, Orden orden = Orden::por_tamano) {
    Grafo g;
    fotograma(g, a);
    g.compila(orden);
    return g;
}

// Los nombres de los recursos de unas versiones, separados por comas.
std::string nombres(const Grafo& g, std::span<const int> versiones) {
    std::string s;
    for (const int v : versiones) {
        if (!s.empty()) s += ", ";
        s += g.recursos[std::size_t(g.versiones[std::size_t(v)].recurso)].nombre;
    }
    return s.empty() ? "nada" : s;
}

void pases() {
    Grafo g;
    fotograma(g, {});
    for (int p = 0; p < int(g.pases.size()); ++p) {
        std::println("{:>2} {}", p + 1, g.pases[std::size_t(p)].nombre);
        std::println("     lee      {}", nombres(g, g.lee(p)));
        std::println("     escribe  {}", nombres(g, g.escribe(p)));
    }
}

void memoria() {
    const Grafo g = compilado({});
    std::println("{:<18}{:>6}{:>9}{:>9}", "", "MB", "pases", "empieza");
    for (const int r : g.propias()) {
        const Recurso& x = g.recursos[std::size_t(r)];
        std::println("{:<18}{:>6}{:>9}{:>9}", x.nombre, mb(x.forma.ocupa()),
                     std::format("{} a {}", x.primero + 1, x.ultimo + 1),
                     mb(x.sitio));
    }
    std::println("");
    std::println("cada una en su sitio          {:>6} MB", mb(g.separadas()));
    std::println("por orden de llegada          {:>6} MB",
                 mb(compilado({}, Orden::por_llegada).bytes));
    std::println("de mayor a menor              {:>6} MB", mb(g.bytes));
    std::println("a la vez, en el peor pase     {:>6} MB", mb(g.minimo()));
}

void revisar() {
    for (const bool revisa : {false, true}) {
        const Grafo g = compilado({.revisa = revisa});
        std::string van, sobran;
        int cuantos = 0;
        for (const Pase& p : g.pases) {
            std::string& donde = p.sobra ? sobran : van;
            if (!donde.empty()) donde += ", ";
            donde += p.nombre;
            cuantos += !p.sobra;
        }
        std::println("{}", revisa ? "se enseñan las normales" : "se juega");
        std::println("  {:>2} pases  {}", cuantos, van);
        std::println("  sobran    {}", sobran);
        std::println("  memoria   {} MB", mb(g.bytes));
    }
}

void barreras() {
    const Grafo g = compilado({});
    std::map<int, std::vector<Barrera>> delante;
    for (const Barrera& b : g.barreras) delante[b.espera].push_back(b);
    for (const auto& [p, suyas] : delante) {
        std::println("antes de {}", g.pases[std::size_t(p)].nombre);
        for (const Barrera& b : suyas)
            std::println("    {:<18}{} {}",
                         g.recursos[std::size_t(b.recurso)].nombre,
                         b.por_sitio ? "hereda el sitio de lo que usó"
                                     : "la ha escrito",
                         g.pases[std::size_t(b.acaba)].nombre);
    }
    std::println("{} barreras en {} sitios", g.barreras.size(),
                 delante.size());
}

std::vector<std::byte> de_uno_en_uno(Grafo& g, bool juntas) {
    Memoria m{g, juntas};
    for (const Pase& p : g.pases)
        if (!p.sobra) p.pinta(m, {});
    return g.de_fuera.front();
}

std::size_t distintos(const std::vector<std::byte>& a,
                      const std::vector<std::byte>& b) {
    std::size_t mal = 0;
    for (std::size_t i = 0; i < a.size(); i += 4)
        mal += !std::equal(&a[i], &a[i] + 4, &b[i]);
    return mal;
}

void igual() {
    Grafo g = compilado({});
    const auto aparte = de_uno_en_uno(g, false);
    const auto juntas = de_uno_en_uno(g, true);
    std::println("{} píxeles, {} distintos", con_espacios(aparte.size() / 4),
                 distintos(aparte, juntas));
}

void sin_barreras() {
    Grafo g = compilado({});
    const auto buena = de_uno_en_uno(g, true);
    const auto prueba = [&](std::string_view que, bool juntas, auto vale) {
        Memoria m{g, juntas};
        const int pasos = pintar_solapados(g, m, vale);
        std::println("{:<34}{:>6}{:>12}", que, pasos,
                     con_espacios(distintos(buena, g.de_fuera.front())));
    };
    const int luces = int(std::ranges::find(g.pases, "iluminar", &Pase::nombre) -
                          g.pases.begin());
    const auto todas = [](const Barrera&) { return true; };
    const auto ninguna = [](const Barrera&) { return false; };
    const auto falta_una = [&](const Barrera& b) { return b.espera != luces; };
    std::println("{:<34}{:>6}{:>12}", "", "pasos", "píxeles mal");
    prueba("con todas las barreras", true, todas);
    prueba("sin ninguna", true, ninguna);
    prueba("sin ninguna, cada una en su sitio", false, ninguna);
    prueba("falta la de antes de iluminar", true, falta_una);
    prueba("lo mismo, cada una en su sitio", false, falta_una);
}

void colas() {
    for (const bool dos : {false, true}) {
        Ajustes a{.dos_colas = true};
        Grafo g;
        fotograma(g, a);
        if (!dos)
            for (Pase& p : g.pases) p.aparte = false;
        g.compila(Orden::por_tamano);
        std::println("{}", dos ? "oclusión y difuminar, en la otra cola"
                               : "todo en una cola");
        const auto& r = *std::ranges::find(g.recursos, "oclusión",
                                           &Recurso::nombre);
        std::println("  la oclusión se guarda del pase {} al {}",
                     r.primero + 1, r.ultimo + 1);
        const auto& s = *std::ranges::find(g.recursos, "mapa de sombras",
                                           &Recurso::nombre);
        std::println("  mientras se pintan las sombras, {} MB",
                     mb(g.a_la_vez(s.primero)));
        std::println("  el fotograma entero, {} MB", mb(g.bytes));
    }
}

void humo() {
    std::println("{:<30}{:>9}{:>8}", "el pase del humo", "barreras", "pasos");
    for (const Humo como : {Humo::no, Humo::lee, Humo::cambia}) {
        Grafo g = compilado({.humo = como});
        Memoria m{g, true};
        const int pasos =
            pintar_solapados(g, m, [](const Barrera&) { return true; });
        std::println("{:<30}{:>9}{:>8}",
                     como == Humo::no    ? "no está"
                     : como == Humo::lee ? "lee la profundidad"
                                         : "dice que la cambia",
                     g.barreras.size(), pasos);
    }
}

int pasos_de(Grafo& g) {
    Memoria m{g, true};
    return pintar_solapados(g, m, [](const Barrera&) { return true; });
}
// En cuántos pases hay que pararse. Las barreras de cada uno van juntas.
std::size_t paradas(const Grafo& g) {
    std::set<int> pases;
    for (const Barrera& b : g.barreras) pases.insert(b.espera);
    return pases.size();
}

// La misma imagen, con la oclusión mirando menos cosas y en otro sitio.
void flecha() {
    Grafo como_estaba = compilado({});
    const auto buena = de_uno_en_uno(como_estaba, true);
    std::println("{:<28}{:>8}{:>7}{:>13}   {}", "la oclusión", "paradas",
                 "pasos", "píxeles mal", "el color");
    const auto prueba = [&](std::string_view que, Oclusion como) {
        Grafo g = compilado({.oclusion = como});
        const int pasos = pasos_de(g);
        const auto& color =
            *std::ranges::find(g.recursos, "color", &Recurso::nombre);
        std::println("{:<28}{:>8}{:>7}{:>13}   {} a {}", que, paradas(g), pasos,
                     distintos(buena, g.de_fuera.front()), color.primero + 1,
                     color.ultimo + 1);
    };
    prueba("mira las normales", Oclusion::con_normales);
    prueba("solo mira la profundidad", Oclusion::sin_normales);
    prueba("y va antes de la geometría", Oclusion::antes);
}

// La última textura no llega a existir, porque ya es la pantalla.
void mover() {
    std::vector<std::byte> buena;
    std::println("{:<30}{:>6}{:>9}{:>7}{:>13}", "", "pases", "paradas", "pasos",
                 "píxeles mal");
    for (const bool directo : {false, true}) {
        Grafo g = compilado({.directo = directo});
        const int pasos = pasos_de(g);
        if (!directo) buena = g.de_fuera.front();
        std::println("{:<30}{:>6}{:>9}{:>7}{:>13}",
                     directo ? "alisar pinta en la pantalla"
                             : "presentar copia la imagen",
                     std::ranges::count(g.pases, false, &Pase::sobra),
                     paradas(g), pasos,
                     distintos(buena, g.de_fuera.front()));
    }
}

// Dos fotogramas iguales, uno detrás de otro.
void seguidos() {
    Grafo g = compilado({});
    const auto buena = de_uno_en_uno(g, true);
    const auto todas = [](const Barrera&) { return true; };
    const Horario uno = horario(g, todas);
    const auto prueba = [&](std::string_view que, bool espera, bool aparte) {
        Memoria suya{g, true}, otra{g, true};
        Horario antes = uno;
        if (espera) antes.ultimo = uno.acaban - 1;
        const Horario dos = horario(g, todas, antes);
        std::size_t mal = 0;
        for (int paso = 0; paso < dos.acaban; ++paso) {
            if (paso == uno.acaban) mal = distintos(buena, g.de_fuera.front());
            pinta_lo_que_toca(g, suya, uno, paso);
            pinta_lo_que_toca(g, aparte ? otra : suya, dos, paso);
        }
        std::println("{:<36}{:>6}{:>12}{:>12}", que, dos.acaban,
                     con_espacios(mal),
                     con_espacios(distintos(buena, g.de_fuera.front())));
    };
    std::println("{:<36}{:>6}{:>12}{:>12}", "", "pasos", "mal en el 1",
                 "mal en el 2");
    prueba("sin nada entre los dos", false, false);
    prueba("con una barrera entre los dos", true, false);
    prueba("cada uno con sus texturas", false, true);
}

int main(int cuantos, char** palabras) {
    const std::string_view que = cuantos > 1 ? palabras[1] : "";
    const std::map<std::string_view, void (*)()> pasos{
        {"pases", pases},       {"memoria", memoria},
        {"revisar", revisar},   {"barreras", barreras},
        {"igual", igual},       {"sin-barreras", sin_barreras},
        {"colas", colas},       {"humo", humo},
        {"flecha", flecha},     {"mover", mover},
        {"seguidos", seguidos},
    };
    if (!pasos.contains(que)) return 64;
    pasos.at(que)();
}
