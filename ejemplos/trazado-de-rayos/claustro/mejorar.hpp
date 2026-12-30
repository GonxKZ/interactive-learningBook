// Coger un árbol malo y reorganizarlo a trozos de siete ramas.
#pragma once
#include "morton.hpp"

// Un árbol suelto, con punteros, para poder cambiarlo.
struct Rama {
    Caja caja;
    int izquierda = -1, derecha = -1;  // -1 en las hojas
    std::uint32_t cual = 0;
    double coste = 0;
    int hojas = 1;
};

class Suelto {
public:
    std::vector<Rama> ramas;  // las internas, 0 … n − 2, y luego las hojas
    int raiz = 0;

    Suelto(const Escena& e, std::span<const Clave> k) {
        const int n = static_cast<int>(k.size());
        ramas.resize(static_cast<std::size_t>(2 * n - 1));
        for (int i = 0; i < n; ++i) {
            Rama& h = ramas[n - 1 + i];
            h.cual = k[i].cual, h.caja = caja_de(e[h.cual]), h.coste = h.caja.area();
        }
        for (int i = 0; i < n - 1; ++i) {  // en cualquier orden, o a la vez
            const auto [primero, ultimo, corte] = interno(k, i);
            // El hijo que se queda con una sola clave es una hoja.
            ramas[i].izquierda = primero == corte ? n - 1 + corte : corte;
            ramas[i].derecha = ultimo == corte + 1 ? n + corte : corte + 1;
        }
        rehaz();
    }

    void rehaz() {
        for (const int i : de_abajo_arriba()) suma(ramas[i]);
    }

    // Siete ramas y seis nodos que las juntan. Se prueban todas las maneras.
    void reorganiza(int i) {
        std::array<int, 7> hojas{ramas[i].izquierda, ramas[i].derecha};
        std::array<int, 6> dentro{i};
        int n = 2, m = 1;
        while (n < 7) {  // se abre siempre la de más área
            int grande = -1;
            for (int k = 0; k < n; ++k)
                if (ramas[hojas[k]].izquierda >= 0 && (grande < 0 || ramas[hojas[k]].caja.area() > ramas[hojas[grande]].caja.area())) grande = k;
            if (grande < 0) return;
            const int abre = hojas[grande];
            dentro[m++] = abre;
            hojas[grande] = ramas[abre].izquierda, hojas[n++] = ramas[abre].derecha;
        }
        // region: trozo
        std::array<double, 128> coste{};  // el mejor árbol de cada grupo
        std::array<unsigned, 128> parte{};
        for (unsigned s = 1; s < 128; ++s) {  // cada grupo de las siete
            Caja caja;
            for (unsigned k = 0; k < 7; ++k)
                if (s >> k & 1) caja.crece(ramas[hojas[k]].caja);
            if (std::popcount(s) == 1) {
                coste[s] = ramas[hojas[std::countr_zero(s)]].coste;
                continue;
            }
            double mejor = 1e300;
            for (unsigned p = (s - 1) & s; p > 0; p = (p - 1) & s) {
                const double c = coste[p] + coste[s ^ p];  // ya calculados
                if (c < mejor) mejor = c, parte[s] = p;
            }
            coste[s] = mejor + caja.area();
        }
        // endregion
        if (coste[127] >= ramas[i].coste * (1 - 1e-6)) return;
        int usados = 0;
        const auto monta = [&](auto& monta, unsigned s) -> int {
            if (std::popcount(s) == 1) return hojas[std::countr_zero(s)];
            const int yo = dentro[usados++];
            const int a = monta(monta, parte[s]), b = monta(monta, s ^ parte[s]);
            ramas[yo].izquierda = a, ramas[yo].derecha = b;
            suma(ramas[yo]);
            return yo;
        };
        monta(monta, 127);
    }

    // En cada pasada se deja en paz lo pequeño, que ya está arreglado.
    void pasada(int desde) {
        for (const int i : de_abajo_arriba()) {
            suma(ramas[i]);
            if (ramas[i].hojas >= desde) reorganiza(i);
        }
    }

    // En el array de antes, juntando en una hoja lo que no compense partir.
    Arbol tiende() const {
        Arbol a;
        const auto junta = [&](auto& junta, int i) -> void {
            const Rama& r = ramas[i];
            if (r.izquierda < 0) {
                a.orden.push_back(r.cual);
                return;
            }
            junta(junta, r.izquierda), junta(junta, r.derecha);
        };
        const auto baja = [&](auto& baja, int i) -> void {
            const Rama& r = ramas[i];
            const std::size_t yo = a.nodos.size();
            a.nodos.push_back({r.caja, 0, 0, 0});
            if (r.izquierda < 0 || (r.hojas <= 16 && r.coste >= static_cast<double>(r.caja.area()) * r.hojas)) {
                a.nodos[yo].otro = static_cast<std::uint32_t>(a.orden.size());
                a.nodos[yo].cuantas = static_cast<std::uint16_t>(r.hojas);
                junta(junta, i);
                return;
            }
            int uno = r.izquierda, otro = r.derecha;
            const V d = ramas[otro].caja.centro() - ramas[uno].caja.centro();
            const V m{std::abs(d.x), std::abs(d.y), std::abs(d.z)};
            const int eje = m.x >= m.y && m.x >= m.z ? 0 : m.y >= m.z ? 1 : 2;
            if (d[eje] < 0) std::swap(uno, otro);
            a.nodos[yo].eje = static_cast<std::uint8_t>(eje);
            baja(baja, uno);
            a.nodos[yo].otro = static_cast<std::uint32_t>(a.nodos.size());
            baja(baja, otro);
        };
        baja(baja, raiz);
        return a;
    }

private:
    void suma(Rama& r) {
        const Rama &a = ramas[r.izquierda], &b = ramas[r.derecha];
        r.caja = a.caja, r.caja.crece(b.caja);
        r.hojas = a.hojas + b.hojas;
        const double partida = a.coste + b.coste + r.caja.area();
        r.coste = r.hojas <= 16 ? std::min(partida, static_cast<double>(r.caja.area()) * r.hojas) : partida;
    }
    std::vector<int> de_abajo_arriba() const {
        std::vector<int> orden{raiz};
        for (std::size_t k = 0; k < orden.size(); ++k) {
            const Rama& r = ramas[orden[k]];
            for (const int h : {r.izquierda, r.derecha})
                if (ramas[h].izquierda >= 0) orden.push_back(h);
        }
        std::ranges::reverse(orden);
        return orden;
    }
};
