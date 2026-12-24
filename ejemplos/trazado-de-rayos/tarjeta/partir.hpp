// Un triángulo puede ir a los dos lados del corte, con media caja en cada uno.
#pragma once
#include "construir.hpp"

// region: recorta
// La caja de lo que queda del triángulo entre dos planos de un eje.
inline Caja recorta(const Triangulo& t, int eje, float desde, float hasta) {
    const std::array<V, 3> p{t.a, t.b, t.c};
    Caja c;
    for (std::size_t i = 0; i < 3; ++i) {
        const V a = p[i], b = p[(i + 1) % 3];
        if (a[eje] >= desde && a[eje] <= hasta) c.crece(a);
        for (const float plano : {desde, hasta})  // donde la arista lo cruza
            if ((a[eje] < plano) != (b[eje] < plano))
                c.crece(a + (b - a) * ((plano - a[eje]) / (b[eje] - a[eje])));
    }
    return c;
}
// endregion

inline Caja comun(const Caja& a, const Caja& b) {
    return {{std::max(a.menor.x, b.menor.x), std::max(a.menor.y, b.menor.y), std::max(a.menor.z, b.menor.z)},
            {std::min(a.mayor.x, b.mayor.x), std::min(a.mayor.y, b.mayor.y), std::min(a.mayor.z, b.mayor.z)}};
}
inline bool hueca(const Caja& c) { return c.menor.x > c.mayor.x || c.menor.y > c.mayor.y || c.menor.z > c.mayor.z; }

class Partidor {
public:
    Partidor(const Escena& e) : e{e} {
        std::vector<Cosa> todas = cosas_de(e);
        Caja c;
        for (const Cosa& x : todas) c.crece(x.caja);
        raiz = c.area();
        parte(std::move(todas));
    }
    Arbol a;
    std::size_t cortados = 0;  // nodos en los que ha ganado partir el espacio

private:
    static constexpr int K = 32;
    const Escena& e;
    float raiz = 0;

    struct Plano {
        int eje = 0;
        float sitio = 0, coste = INFINITO;
    };

    // Cuánto costaría cortar el espacio, y no la lista, en K − 1 sitios.
    Plano busca_plano(const std::vector<Cosa>& suyas, const Caja& caja) const {
        Plano mejor;
        for (int eje = 0; eje < 3; ++eje) {
            const float desde = caja.menor[eje], paso = (caja.mayor[eje] - desde) / K;
            if (paso <= 0) continue;
            std::array<Caja, K> cajas{};
            std::array<int, K> entran{}, salen{};
            const auto cual = [&](float x) { return std::clamp(static_cast<int>((x - desde) / paso), 0, K - 1); };
            for (const Cosa& c : suyas) {
                const int i = cual(c.caja.menor[eje]), j = cual(c.caja.mayor[eje]);
                ++entran[i], ++salen[j];
                for (int k = i; k <= j; ++k) {  // un trozo en cada cubeta
                    const float a = desde + paso * static_cast<float>(k);
                    const Caja t = comun(c.caja, recorta(e[c.cual], eje, a, a + paso));
                    if (!hueca(t)) cajas[k].crece(t);
                }
            }
            std::array<float, K> derecha{};
            Caja c;
            int n = 0;
            for (int k = K; k-- > 1;) {
                if (!cajas[k].vacia()) c.crece(cajas[k]);
                n += salen[k], derecha[k] = c.area() * static_cast<float>(n);
            }
            c = {}, n = 0;
            for (int k = 1; k < K; ++k) {
                if (!cajas[k - 1].vacia()) c.crece(cajas[k - 1]);
                n += entran[k - 1];
                const float coste = c.area() * static_cast<float>(n) + derecha[k];
                if (n > 0 && derecha[k] > 0 && coste < mejor.coste) mejor = {eje, desde + paso * static_cast<float>(k), coste};
            }
        }
        return mejor;
    }

    void parte(std::vector<Cosa> suyas) {
        const std::size_t yo = a.nodos.size();
        Caja caja;
        for (const Cosa& c : suyas) caja.crece(c.caja);
        a.nodos.push_back({caja, 0, 0, 0});
        const Corte lista = suyas.size() > 1 ? por_area(suyas) : Corte{};
        std::vector<Cosa> izquierda, derecha;
        float coste = lista.coste;
        int eje = lista.eje;
        if (lista.izquierda > 0) {
            izquierda.assign(suyas.begin(), suyas.begin() + static_cast<long>(lista.izquierda));
            derecha.assign(suyas.begin() + static_cast<long>(lista.izquierda), suyas.end());
            Caja b, d;
            for (const Cosa& c : izquierda) b.crece(c.caja);
            for (const Cosa& c : derecha) d.crece(c.caja);
            const Caja pisan = comun(b, d);
            if (!hueca(pisan) && pisan.area() > 1e-5F * raiz) {
                const Plano p = busca_plano(suyas, caja);
                if (p.coste < lista.coste && reparte(suyas, p, izquierda, derecha))
                    coste = p.coste, eje = p.eje, ++cortados;
            }
        }
        const auto n = static_cast<float>(suyas.size());
        if (suyas.size() == 1 || lista.izquierda == 0 || (suyas.size() <= 16 && caja.area() + coste >= caja.area() * n)) {
            a.nodos[yo].otro = static_cast<std::uint32_t>(a.orden.size());
            a.nodos[yo].cuantas = static_cast<std::uint16_t>(suyas.size());
            for (const Cosa& c : suyas) a.orden.push_back(c.cual);
            return;
        }
        a.nodos[yo].eje = static_cast<std::uint8_t>(eje);
        suyas = {};
        parte(std::move(izquierda));
        a.nodos[yo].otro = static_cast<std::uint32_t>(a.nodos.size());
        parte(std::move(derecha));
    }

    bool reparte(const std::vector<Cosa>& suyas, const Plano& p, std::vector<Cosa>& izquierda, std::vector<Cosa>& derecha) const {
        std::vector<Cosa> i, d;
        const auto mete = [&](std::vector<Cosa>& lado, const Cosa& c, float desde, float hasta) {
            const Caja t = comun(c.caja, recorta(e[c.cual], p.eje, desde, hasta));
            if (!hueca(t)) lado.push_back({t, t.centro(), c.cual});
        };
        for (const Cosa& c : suyas) {
            if (c.caja.mayor[p.eje] <= p.sitio) i.push_back(c);
            else if (c.caja.menor[p.eje] >= p.sitio) d.push_back(c);
            else mete(i, c, -INFINITO, p.sitio), mete(d, c, p.sitio, INFINITO);
        }
        if (i.empty() || d.empty() || (i.size() == suyas.size() && d.size() == suyas.size())) return false;
        izquierda = std::move(i), derecha = std::move(d);
        return true;
    }
};
