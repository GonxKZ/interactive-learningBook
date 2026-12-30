// Diez mil fotogramas al azar. Aquí se comprueba el reparto por otro camino:
// se marca cada trozo de memoria con el nombre de quien lo pinta, se ejecutan
// los pases y cada lector mira si sigue ahí lo que venía a buscar.
#include <format>
#include <print>
#include <random>

#include "grafo.hpp"

using Azar = std::mt19937;
int hasta(Azar& azar, int n) { return int(azar() % unsigned(n)); }

Textura de_trozos(int n) { return {int(TROZO), n, 1}; }

Grafo al_azar(Azar& azar, int cuantos, bool dos_colas) {
    Grafo g;
    const Handle pantalla = g.trae("pantalla", de_trozos(1));
    std::vector<Handle> vivas;
    const int aparte = dos_colas ? 1 + hasta(azar, cuantos - 2) : -1;
    for (int p = 0; p < cuantos; ++p)
        g.pase(std::to_string(p), [&](Grafo::Obra& obra) {
            if (p == aparte) obra.aparte();
            for (int i = hasta(azar, 4); i > 0 && !vivas.empty(); --i) {
                Handle& h = vivas[std::size_t(hasta(azar, int(vivas.size())))];
                if (hasta(azar, 6) == 0)
                    h = obra.cambia(h);
                else
                    obra.lee(h);
            }
            for (int i = 1 + hasta(azar, 2); i > 0; --i)
                vivas.push_back(obra.crea("", de_trozos(1 + hasta(azar, 16))));
            if (p + 1 == cuantos) {
                obra.lee(vivas[std::size_t(hasta(azar, int(vivas.size())))]);
                obra.cambia(pantalla);
            }
            return [](Memoria&, Banda) {};
        });
    return g;
}

// Los que hacen falta, preguntando hacia atrás desde la pantalla.
void hace_falta(const Grafo& g, int p, std::vector<bool>& si) {
    if (si[std::size_t(p)]) return;
    si[std::size_t(p)] = true;
    for (const int v : g.lee(p))
        if (const int autor = g.versiones[std::size_t(v)].autor; autor >= 0)
            hace_falta(g, autor, si);
}

// Cuántas lecturas encuentran la marca de otro.
int pisadas(const Grafo& g) {
    std::vector<int> marcas(g.bytes / TROZO, -1);
    int mal = 0;
    for (int p = 0; p < int(g.pases.size()); ++p) {
        if (g.pases[std::size_t(p)].sobra) continue;
        const auto suyas = [&](int v) {
            const Recurso& r = g.recursos[std::size_t(
                g.versiones[std::size_t(v)].recurso)];
            return r.de_fuera ? std::span<int>{}
                              : std::span{marcas}.subspan(
                                    r.sitio / TROZO, std::size_t(r.forma.alto));
        };
        for (const int v : g.escribe(p))
            if (g.versiones[std::size_t(v)].recurso != 0 &&
                std::ranges::none_of(g.lee(p), [&](int l) {
                    return g.versiones[std::size_t(l)].recurso ==
                           g.versiones[std::size_t(v)].recurso;
                }))
                std::ranges::fill(suyas(v), g.versiones[std::size_t(v)].recurso);
        for (const int v : g.lee(p))
            mal += std::ranges::any_of(suyas(v), [&](int marca) {
                return marca != g.versiones[std::size_t(v)].recurso;
            });
    }
    return mal;
}

// Las parejas de pases que tocan los mismos bytes, si uno de los dos los
// pinta, y cuántas no tienen una barrera que haga esperar al segundo.
struct Parejas { int todas, sueltas; };
Parejas sin_barrera(const Grafo& g) {
    struct Uso { int recurso; bool pinta; };
    const auto usos = [&](int p) {
        std::vector<Uso> r;
        for (const int v : g.lee(p))
            r.push_back({g.versiones[std::size_t(v)].recurso, false});
        for (const int v : g.escribe(p))
            r.push_back({g.versiones[std::size_t(v)].recurso, true});
        return r;
    };
    const auto chocan = [&](Uso a, Uso b) {
        const Recurso &x = g.recursos[std::size_t(a.recurso)],
                      &y = g.recursos[std::size_t(b.recurso)];
        return (a.pinta || b.pinta) &&
               (a.recurso == b.recurso ||
                (!x.de_fuera && !y.de_fuera && g.se_pisan(x, y)));
    };
    Parejas r{};
    for (int q = 0; q < int(g.pases.size()); ++q)
        for (int p = 0; p < q; ++p) {
            if (g.pases[std::size_t(p)].sobra || g.pases[std::size_t(q)].sobra)
                continue;
            const auto unos = usos(p), otros = usos(q);
            if (std::ranges::none_of(unos, [&](Uso a) {
                    return std::ranges::any_of(
                        otros, [&](Uso b) { return chocan(a, b); });
                }))
                continue;
            ++r.todas;
            r.sueltas += std::ranges::none_of(g.barreras, [&](const Barrera& b) {
                return b.acaba >= p && b.espera <= q && b.espera > p;
            });
        }
    return r;
}

// Un pase no puede ir a la otra cola si, mientras, la principal pinta en algo
// que usa él. Eso lo tiene que mirar quien lo aparta.
bool se_puede_apartar(const Grafo& g, int aparte) {
    const auto usa = [&](int recurso) {
        const auto es = [&](int v) {
            return g.versiones[std::size_t(v)].recurso == recurso;
        };
        return std::ranges::any_of(g.lee(aparte), es) ||
               std::ranges::any_of(g.escribe(aparte), es);
    };
    for (int p = aparte + 1; p < g.donde_espera(aparte); ++p)
        if (!g.pases[std::size_t(p)].sobra)
            for (const int v : g.escribe(p))
                if (usa(g.versiones[std::size_t(v)].recurso)) return false;
    return true;
}

// Lo que usa el pase de la otra cola no puede estar donde nada de lo que usan
// los de la principal mientras tanto.
bool se_pisan_las_colas(const Grafo& g, int aparte) {
    const auto suyos = [&](int p) {
        std::vector<int> r;
        for (const auto unas : {g.lee(p), g.escribe(p)})
            for (const int v : unas) r.push_back(g.versiones[std::size_t(v)].recurso);
        return r;
    };
    for (int p = aparte + 1; p < g.donde_espera(aparte); ++p) {
        if (g.pases[std::size_t(p)].sobra) continue;
        for (const int a : suyos(aparte))
            for (const int b : suyos(p)) {
                const Recurso &x = g.recursos[std::size_t(a)],
                              &y = g.recursos[std::size_t(b)];
                if (a != b && !x.de_fuera && !y.de_fuera && g.se_pisan(x, y))
                    return true;
            }
    }
    return false;
}

int main() {
    Azar azar{2017};
    constexpr int CUANTOS = 10'000;
    int mal_quitados = 0, mal_leidas = 0;
    int por_llegada = 0, por_tamano = 0, alguno = 0;
    int cortadas = 0, sube = 0, con_dos = 0, a_la_vez_mal = 0;
    std::size_t sobran = 0, pases = 0;
    Parejas parejas{};
    for (int i = 0; i < CUANTOS; ++i) {
        Grafo g = al_azar(azar, 3 + hasta(azar, 14), false);
        g.compila(Orden::por_llegada);
        std::vector<bool> si(g.pases.size());
        hace_falta(g, int(g.pases.size()) - 1, si);
        for (std::size_t p = 0; p < si.size(); ++p) {
            mal_quitados += si[p] == g.pases[p].sobra;
            sobran += g.pases[p].sobra;
        }
        pases += si.size();
        mal_leidas += pisadas(g);
        const bool llega = g.bytes == g.minimo();
        por_llegada += llega;
        g.reparte(Orden::por_tamano);
        mal_leidas += pisadas(g);
        por_tamano += g.bytes == g.minimo();
        alguno += llega || g.bytes == g.minimo();
        g.pon_barreras();
        const auto [todas, sueltas] = sin_barrera(g);
        parejas.todas += todas;
        parejas.sueltas += sueltas;

        // Con las vidas apuntadas un pase más cortas tiene que notarse.
        for (Recurso& r : g.recursos)
            if (!r.de_fuera && r.ultimo > r.primero) --r.ultimo;
        g.reparte(Orden::por_tamano);
        cortadas += pisadas(g) > 0;

        Grafo dos = al_azar(azar, 3 + hasta(azar, 14), true);
        dos.compila();
        const int p = int(std::ranges::find_if(dos.pases, [](const Pase& q) {
                              return q.aparte && !q.sobra;
                          }) - dos.pases.begin());
        if (p == int(dos.pases.size()) || !se_puede_apartar(dos, p)) continue;
        ++con_dos;
        a_la_vez_mal += se_pisan_las_colas(dos, p);
        const std::size_t juntas = dos.minimo();
        dos.apunta_vidas();
        sube += juntas > dos.minimo();
    }
    std::println("{} grafos, {} pases, sobran {}", CUANTOS, pases, sobran);
    std::println("pases mal quitados o mal dejados    {:>6}", mal_quitados);
    std::println("lecturas que encuentran otra cosa   {:>6}", mal_leidas);
    std::println("con las vidas un pase más cortas    {:>6} grafos fallan",
                 cortadas);
    std::println("parejas que tocan los mismos bytes  {:>6}", parejas.todas);
    std::println("de esas, sin barrera entre medias   {:>6}", parejas.sueltas);
    std::println("");
    std::println("llegan a lo mínimo, por llegada     {:>6}", por_llegada);
    std::println("llegan a lo mínimo, por tamaño      {:>6}", por_tamano);
    std::println("llegan con uno de los dos           {:>6}", alguno);
    std::println("");
    std::println("con un pase en la otra cola         {:>6}", con_dos);
    std::println("de esos, se pisan las dos colas     {:>6}", a_la_vez_mal);
    std::println("de esos, piden más memoria          {:>6}", sube);
}
