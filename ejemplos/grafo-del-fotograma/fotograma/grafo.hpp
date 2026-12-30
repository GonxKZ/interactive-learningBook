// Un fotograma descrito como una lista de pases. Cada uno dice qué texturas
// lee y cuáles escribe, y con eso se decide cuáles sobran, dónde va cada
// textura y quién tiene que esperar a quién.
#pragma once
#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <functional>
#include <numeric>
#include <span>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

constexpr std::size_t TROZO = 65'536;  // la memoria se reparte de 64 en 64 KiB

struct Textura {
    int ancho, alto, bytes;  // los bytes son por píxel
    std::size_t ocupa() const {
        return std::size_t(ancho) * std::size_t(alto) * std::size_t(bytes);
    }
};

// Un trozo de los que se pinta una textura: el `cual` de `cuantos`.
struct Banda {
    int cual = 0, cuantas = 1;
    int desde(int alto) const { return alto * cual / cuantas; }
    int hasta(int alto) const { return alto * (cual + 1) / cuantas; }
};

// region: handle
struct Handle {
    int version = -1;  // un sitio del array `versiones`
};
// endregion

// region: arrays
struct Tramo {
    int desde = 0, hasta = 0;
};
struct Recurso {
    std::string nombre;
    Textura forma;
    bool de_fuera = false;         // su memoria no la pone el grafo
    int primero = -1, ultimo = -1;  // pases entre los que hace falta
    std::size_t sitio = 0;
    int escribio = -1, leyo = -1;  // los últimos, al poner las barreras
};
struct Version {
    int recurso;
    int autor;  // el pase que la escribe, o -1
    int lectores = 0;
};
struct Pase {
    std::string nombre;
    Tramo lee, escribe;  // de los arrays `lecturas` y `escrituras`
    int cuentan = 0;     // cuántas de las que escribe hacen falta
    bool sobra = false;
    bool aparte = false;  // va en la otra cola
    std::function<void(class Memoria&, Banda)> pinta;
};
// endregion

struct Barrera {
    int recurso, acaba, espera;
    bool por_sitio;  // hereda la memoria de otra textura
};

enum class Orden { por_llegada, por_tamano };

class Grafo {
public:
    std::vector<Pase> pases;
    std::vector<Recurso> recursos;
    std::vector<Version> versiones;
    std::vector<int> lecturas, escrituras;  // números de versión
    std::vector<Barrera> barreras;
    std::vector<std::vector<std::byte>> de_fuera;
    std::size_t bytes = 0;  // lo que ocupan juntas las del fotograma

    // Lo que puede hacer un pase mientras se declara.
    class Obra {
    public:
        // region: obra
        Handle crea(std::string nombre, Textura forma) {
            g.recursos.push_back({std::move(nombre), forma});
            return version_de(int(g.recursos.size()) - 1);
        }
        void lee(Handle h) {
            g.exige_ultima(h);
            if (g.versiones[h.version].autor != yo)
                g.lecturas.push_back(h.version);
        }
        // Pintar encima de algo es leerlo y dejar una versión nueva.
        Handle cambia(Handle h) {
            lee(h);
            return version_de(g.versiones[h.version].recurso);
        }
        // endregion
        // Este pase va en la cola de cálculo, a la vez que los siguientes.
        void aparte() { en_otra_cola = true; }

    private:
        friend class Grafo;
        Obra(Grafo& grafo, int pase) : g{grafo}, yo{pase} {}
        Handle version_de(int recurso) {
            g.versiones.push_back({recurso, yo});
            const int nueva = int(g.versiones.size()) - 1;
            g.escrituras.push_back(nueva);
            return {nueva};
        }
        Grafo& g;
        int yo;
        bool en_otra_cola = false;
    };

    // Primero dice lo que necesita. Lo que pinta se guarda para luego.
    template <class Prepara>
    void pase(std::string nombre, Prepara&& prepara) {
        Pase p;
        p.nombre = std::move(nombre);
        p.lee.desde = int(lecturas.size());
        p.escribe.desde = int(escrituras.size());
        Obra obra{*this, int(pases.size())};
        p.pinta = std::forward<Prepara>(prepara)(obra);
        p.lee.hasta = int(lecturas.size());
        p.escribe.hasta = int(escrituras.size());
        p.aparte = obra.en_otra_cola;
        pases.push_back(std::move(p));
    }

    // Una textura que ya existía y que sigue existiendo después.
    Handle trae(std::string nombre, Textura forma) {
        recursos.push_back({std::move(nombre), forma, true});
        de_fuera.emplace_back(forma.ocupa());
        recursos.back().sitio = de_fuera.size() - 1;
        versiones.push_back({int(recursos.size()) - 1, -1});
        return {int(versiones.size()) - 1};
    }

    // region: mueve
    // `de` no llega a existir. Lo que se iba a pintar en ella va a `a`.
    void mueve(Handle de, Handle a) {
        const int vieja = versiones[de.version].recurso;
        for (Version& v : versiones)
            if (v.recurso == vieja)
                v.recurso = versiones[a.version].recurso;
    }
    // endregion

    std::span<const int> lee(int p) const {
        return entre(lecturas, pases[p].lee);
    }
    std::span<const int> escribe(int p) const {
        return entre(escrituras, pases[p].escribe);
    }

    // region: compila
    void compila(Orden orden = Orden::por_llegada) {
        quita_lo_que_sobra();
        apunta_vidas();
        alarga_vidas();  // las de los pases de la otra cola
        reparte(orden);
        pon_barreras();
    }
    // endregion

    // region: sobra
    void quita_lo_que_sobra() {
        for (Pase& p : pases) {
            p.cuentan = p.escribe.hasta - p.escribe.desde;
            p.sobra = false;
        }
        for (Version& v : versiones) v.lectores = 0;
        for (const int v : lecturas) ++versiones[v].lectores;

        std::vector<int> nadie_la_lee;
        for (int v = 0; v < int(versiones.size()); ++v)
            if (versiones[v].lectores == 0 &&
                !recursos[versiones[v].recurso].de_fuera)
                nadie_la_lee.push_back(v);

        while (!nadie_la_lee.empty()) {
            const int autor = versiones[nadie_la_lee.back()].autor;
            nadie_la_lee.pop_back();
            if (--pases[autor].cuentan > 0) continue;
            pases[autor].sobra = true;
            for (const int v : lee(autor))
                if (--versiones[v].lectores == 0 &&
                    versiones[v].autor >= 0)
                    nadie_la_lee.push_back(v);
        }
    }
    // endregion

    // region: vidas
    void apunta_vidas() {
        for (Recurso& r : recursos) r.primero = r.ultimo = -1;
        for (int p = 0; p < int(pases.size()); ++p) {
            if (pases[p].sobra) continue;
            const auto usa = [&](int v) {
                Recurso& r = recursos[versiones[v].recurso];
                if (r.primero < 0) r.primero = p;
                r.ultimo = p;
            };
            std::ranges::for_each(lee(p), usa);
            std::ranges::for_each(escribe(p), usa);
        }
    }
    // endregion

    // region: aparte
    // El primer pase de la cola principal que lee algo que se ha hecho en la
    // otra desde el pase `p`. Si no hay ninguno, el final.
    int donde_espera(int p) const {
        int q = p + 1;
        for (; q < int(pases.size()); ++q) {
            if (pases[q].sobra || pases[q].aparte) continue;
            for (const int v : lee(q))
                if (const int autor = versiones[v].autor;
                    autor >= p && pases[autor].aparte)
                    return q;
        }
        return q;
    }
    // Hasta que alguien espera, no se sabe si la otra cola ha acabado.
    void alarga_vidas() {
        for (int p = 0; p < int(pases.size()); ++p) {
            if (pases[p].sobra || !pases[p].aparte) continue;
            const int hasta = donde_espera(p) - 1;
            const auto alarga = [&](int v) {
                Recurso& r = recursos[versiones[v].recurso];
                r.ultimo = std::max(r.ultimo, hasta);
            };
            std::ranges::for_each(lee(p), alarga);
            std::ranges::for_each(escribe(p), alarga);
        }
    }
    // endregion

    static std::size_t mide(const Recurso& r) {  // en trozos enteros
        return (r.forma.ocupa() + TROZO - 1) / TROZO * TROZO;
    }

    bool coinciden(const Recurso& a, const Recurso& b) const {
        return a.primero <= b.ultimo && b.primero <= a.ultimo;
    }

    // Las que necesitan memoria: las del fotograma que no sobran.
    std::vector<int> propias() const {
        std::vector<int> cuales;
        for (int r = 0; r < int(recursos.size()); ++r)
            if (!recursos[r].de_fuera && recursos[r].primero >= 0)
                cuales.push_back(r);
        return cuales;
    }

    // region: reparte
    // Cada textura va al primer hueco que no use otra a la vez.
    void reparte(Orden orden) {
        std::vector<int> cola = propias();
        if (orden == Orden::por_tamano)
            std::ranges::stable_sort(cola, std::greater{}, [&](int r) {
                return recursos[r].forma.ocupa();
            });
        else
            std::ranges::stable_sort(
                cola, {}, [&](int r) { return recursos[r].primero; });

        bytes = 0;
        std::vector<int> puestas;  // ordenadas por su sitio
        for (const int r : cola) {
            Recurso& nueva = recursos[r];
            std::size_t sitio = 0;
            for (const int otra : puestas) {
                const Recurso& o = recursos[otra];
                if (!coinciden(nueva, o)) continue;
                if (sitio + mide(nueva) <= o.sitio) break;
                sitio = std::max(sitio, o.sitio + mide(o));
            }
            nueva.sitio = sitio;
            bytes = std::max(bytes, sitio + mide(nueva));
            puestas.insert(std::ranges::upper_bound(
                               puestas, sitio, {},
                               [&](int o) { return recursos[o].sitio; }),
                           r);
        }
    }
    // endregion

    // Sin compartir nada, y lo menos que haría falta con cualquier reparto.
    std::size_t separadas() const {
        std::size_t suma = 0;
        for (const int r : propias())
            suma += mide(recursos[r]);
        return suma;
    }
    std::size_t a_la_vez(int p) const {
        std::size_t suma = 0;
        for (const int r : propias())
            if (recursos[r].primero <= p && p <= recursos[r].ultimo)
                suma += mide(recursos[r]);
        return suma;
    }
    std::size_t minimo() const {
        std::size_t mayor = 0;
        for (int p = 0; p < int(pases.size()); ++p)
            mayor = std::max(mayor, a_la_vez(p));
        return mayor;
    }

    bool se_pisan(const Recurso& a, const Recurso& b) const {
        return a.sitio < b.sitio + mide(b) && b.sitio < a.sitio + mide(a);
    }

    void pon_barreras();
    void lee_de(int recurso, int pase);
    void escribe_en(int recurso, int pase, std::span<const int> todas);

private:
    static std::span<const int> entre(const std::vector<int>& de, Tramo t) {
        return std::span{de}.subspan(std::size_t(t.desde),
                                     std::size_t(t.hasta - t.desde));
    }
    void exige_ultima(Handle h) const {
        for (int v = h.version + 1; v < int(versiones.size()); ++v)
            if (versiones[v].recurso == versiones[h.version].recurso)
                throw std::logic_error{
                    "ese handle es de antes de pintar encima"};
    }
};

inline void Grafo::pon_barreras() {
    barreras.clear();
    for (Recurso& r : recursos) r.escribio = r.leyo = -1;
    const std::vector<int> todas = propias();
    for (int p = 0; p < int(pases.size()); ++p) {
        if (pases[p].sobra) continue;
        for (const int v : escribe(p)) escribe_en(versiones[v].recurso, p, todas);
        for (const int v : lee(p)) lee_de(versiones[v].recurso, p);
    }
}

// region: barreras
// Quien lee espera a quien escribió. El siguiente lector ya no.
inline void Grafo::lee_de(int r, int p) {
    Recurso& de = recursos[r];
    if (de.escribio == p) return;  // la está cambiando él
    if (de.leyo < de.escribio)
        barreras.push_back({r, de.escribio, p, false});
    de.leyo = p;
}
// Quien pinta encima espera a todos los de antes. Y quien estrena una
// textura espera a los que usaron su sitio con otra.
inline void Grafo::escribe_en(int r, int p, std::span<const int> todas) {
    Recurso& a = recursos[r];
    if (a.escribio >= 0)
        barreras.push_back({r, std::max(a.escribio, a.leyo), p, false});
    else if (!a.de_fuera)
        for (const int o : todas)
            if (recursos[o].ultimo < p && se_pisan(recursos[o], a))
                barreras.push_back({r, recursos[o].ultimo, p, true});
    a.escribio = p;
    a.leyo = -1;
}
// endregion

// Dónde está cada textura mientras se pinta.
class Memoria {
public:
    Memoria(Grafo& grafo, bool juntas) : g{grafo}, sitios(g.recursos.size()) {
        std::size_t hasta = 0;
        for (const int r : g.propias()) {
            sitios[r] = juntas ? g.recursos[r].sitio : hasta;
            hasta += Grafo::mide(g.recursos[r]);
        }
        arena.assign(juntas ? g.bytes : hasta, std::byte{0xCD});
    }
    std::byte* en(int recurso) {
        const Recurso& r = g.recursos[recurso];
        return r.de_fuera ? g.de_fuera[r.sitio].data()
                          : arena.data() + sitios[recurso];
    }
    const Textura& forma(Handle h) const {
        return g.recursos[g.versiones[h.version].recurso].forma;
    }
    std::byte* en(Handle h) { return en(g.versiones[h.version].recurso); }

private:
    Grafo& g;
    std::vector<std::size_t> sitios;
    std::vector<std::byte> arena;
};
