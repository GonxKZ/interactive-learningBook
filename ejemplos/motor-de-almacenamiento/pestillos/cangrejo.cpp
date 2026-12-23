// Un B+-Tree en el que entran varios hilos a la vez.
#include <algorithm>
#include <memory>
#include <mutex>
#include <print>
#include <random>
#include <ranges>
#include <shared_mutex>
#include <thread>
#include <vector>

constexpr std::size_t caben = 32;

struct Nodo {
    std::shared_mutex pestillo;
    std::vector<int> claves;
    std::vector<std::unique_ptr<Nodo>> hijos;   // ninguno, si es una hoja

    Nodo &hijo(int clave) const
    {
        return *hijos[std::ranges::upper_bound(claves, clave) - claves.begin()];
    }
    bool tiene_sitio() const { return claves.size() < caben; }
};

class Arbol {
    std::shared_mutex pestillo;             // el de cuál es la raíz
    std::unique_ptr<Nodo> raiz = std::make_unique<Nodo>();

public:
    // region: esta
    bool esta(int clave)
    {
        std::shared_lock cogido(pestillo);
        Nodo *nodo = raiz.get();
        for (;;) {
            std::shared_lock suyo(nodo->pestillo);
            cogido = std::move(suyo);           // y aquí suelta el del padre
            if (nodo->hijos.empty())
                return std::ranges::binary_search(nodo->claves, clave);
            nodo = &nodo->hijo(clave);
        }
    }
    // endregion

    // region: mete
    void mete(int clave)
    {
        std::vector<std::unique_lock<std::shared_mutex>> cogidos;
        std::vector<Nodo *> camino;
        cogidos.emplace_back(pestillo);
        for (Nodo *nodo = raiz.get();; nodo = &nodo->hijo(clave)) {
            std::unique_lock suyo(nodo->pestillo);
            if (nodo->tiene_sitio()) {          // si se parte algo de abajo,
                cogidos.clear();                // no llega más arriba
                camino.clear();
            }
            cogidos.push_back(std::move(suyo));
            camino.push_back(nodo);
            if (nodo->hijos.empty())
                break;
        }
        auto &claves = camino.back()->claves;
        claves.insert(std::ranges::upper_bound(claves, clave), clave);
        parte(camino);
    }
    // endregion

private:
    void parte(std::vector<Nodo *> &camino)
    {
        while (camino.back()->claves.size() > caben) {
            Nodo &lleno = *camino.back();
            camino.pop_back();
            const bool hoja = lleno.hijos.empty();
            const auto medio = lleno.claves.begin() + caben / 2;
            const int separa = *medio;
            auto derecha = std::make_unique<Nodo>();
            derecha->claves.assign(hoja ? medio : medio + 1, lleno.claves.end());
            lleno.claves.erase(medio, lleno.claves.end());
            if (!hoja) {
                auto desde = lleno.hijos.begin() + caben / 2 + 1;
                std::ranges::move(desde, lleno.hijos.end(),
                                  std::back_inserter(derecha->hijos));
                lleno.hijos.erase(desde, lleno.hijos.end());
            }
            if (camino.empty()) {               // era la raíz
                auto nueva = std::make_unique<Nodo>();
                nueva->claves = {separa};
                nueva->hijos.push_back(std::move(raiz));
                nueva->hijos.push_back(std::move(derecha));
                raiz = std::move(nueva);
                return;
            }
            Nodo &padre = *camino.back();
            const auto donde = std::ranges::upper_bound(padre.claves, separa)
                             - padre.claves.begin();
            padre.claves.insert(padre.claves.begin() + donde, separa);
            padre.hijos.insert(padre.hijos.begin() + donde + 1,
                               std::move(derecha));
        }
    }
};

int main()
{
    constexpr int cada_uno = 5000, hilos = 4;
    Arbol arbol;
    std::vector<int> perdidas(hilos);
    {
        std::vector<std::jthread> todos;
        for (int hilo : std::views::iota(0, hilos))
            todos.emplace_back([&, hilo] {
                std::vector claves(std::from_range,
                                   std::views::iota(0, cada_uno));
                std::ranges::shuffle(claves, std::mt19937(hilo));
                for (int clave : claves) {
                    arbol.mete(hilos * clave + hilo);
                    perdidas[hilo] += !arbol.esta(hilos * clave + hilo);
                }
            });
    }
    int faltan = 0;
    for (int clave : std::views::iota(0, hilos * cada_uno))
        faltan += !arbol.esta(clave);
    std::println("{} claves entre {} hilos. No se han encontrado {} al "
                 "momento y {} al acabar.", hilos * cada_uno, hilos,
                 std::ranges::fold_left(perdidas, 0, std::plus{}), faltan);
}
