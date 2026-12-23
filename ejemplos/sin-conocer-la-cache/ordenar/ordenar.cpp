// Ordenar mezclando, de dos en dos o con un embudo.
#include <algorithm>
#include <bit>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string_view>
#include <vector>

// region: embudo
// Un árbol de mezclas de dos en dos. Cada una deja lo suyo en un
// depósito, y cuando se vacía vuelve a llenarlo de una vez.
struct Mezcla {
    int *sale, *fin; // lo que queda en el depósito
    int *deposito;
    long cabe;
    bool agotada;
};

struct Embudo {
    std::vector<Mezcla> n; // como en un montículo: hijas 2i y 2i + 1

    void llena(int i) {
        Mezcla &yo = n[i], &a = n[2 * i], &b = n[2 * i + 1];
        int* donde = yo.deposito;
        while (donde < yo.deposito + yo.cabe) {
            if (a.sale == a.fin && !a.agotada) llena(2 * i);
            if (b.sale == b.fin && !b.agotada) llena(2 * i + 1);
            bool hay_a = a.sale != a.fin, hay_b = b.sale != b.fin;
            if (!hay_a && !hay_b) break;
            bool la_a = hay_a && (!hay_b || *a.sale <= *b.sale);
            *donde++ = la_a ? *a.sale++ : *b.sale++;
        }
        yo.agotada = donde < yo.deposito + yo.cabe;
        yo.sale = yo.deposito;
        yo.fin = donde;
    }
};
// endregion

// region: depositos
// Reparte la memoria como en la disposición de van Emde Boas: el trozo
// de arriba, los depósitos del medio y cada trozo de abajo. Los del
// medio miden lo que saca de una vez el trozo que los llena.
void coloca(Embudo& e, int raiz, int alto, int*& memoria) {
    if (alto == 1) return;
    int arriba = alto / 2, abajo = alto - arriba;
    coloca(e, raiz, arriba, memoria);
    long cabe = 1L << (3 * abajo + 1) / 2; // k elevado a 3/2
    for (int hija = raiz << arriba; hija < (raiz + 1) << arriba; hija++) {
        e.n[hija] = {memoria, memoria, memoria, cabe, false};
        memoria += cabe;
        coloca(e, hija, abajo, memoria);
    }
}
// endregion

long memoria_de(int alto) {
    if (alto == 1) return 0;
    int arriba = alto / 2, abajo = alto - arriba;
    return memoria_de(arriba) +
           (1L << arriba) *
               ((1L << (3 * abajo + 1) / 2) + memoria_de(abajo));
}

// region: ordena
void embudo(int* datos, long cuantos) {
    if (cuantos <= 32) {
        std::sort(datos, datos + cuantos);
        return;
    }
    // Unas ∛n listas, cada una ordenada de la misma manera.
    int alto = (std::bit_width(std::size_t(cuantos)) + 2) / 3;
    long listas = 1L << alto;
    Embudo e{std::vector<Mezcla>(2 * listas)};
    std::vector<int> depositos(memoria_de(alto)), salida(cuantos);
    for (long i = 0; i < listas; i++) {
        int* desde = datos + cuantos * i / listas;
        int* hasta = datos + cuantos * (i + 1) / listas;
        embudo(desde, hasta - desde);
        e.n[listas + i] = {desde, hasta, nullptr, 0, true};
    }
    int* memoria = depositos.data();
    coloca(e, 1, alto, memoria);
    e.n[1] = {nullptr, nullptr, salida.data(), cuantos, false};
    e.llena(1);
    std::copy(salida.begin(), salida.end(), datos);
}
// endregion

void de_dos_en_dos(int* datos, long cuantos) {
    if (cuantos <= 32) {
        std::sort(datos, datos + cuantos);
        return;
    }
    long mitad = cuantos / 2;
    de_dos_en_dos(datos, mitad);
    de_dos_en_dos(datos + mitad, cuantos - mitad);
    std::vector<int> salida(cuantos);
    std::merge(datos, datos + mitad, datos + mitad, datos + cuantos,
               salida.begin());
    std::copy(salida.begin(), salida.end(), datos);
}

__attribute__((noinline)) void trabajo(std::string_view como, int* datos,
                                       long cuantos) {
    if (como == "embudo") embudo(datos, cuantos);
    else if (como == "mezcla") de_dos_en_dos(datos, cuantos);
    else std::sort(datos, datos + cuantos);
}

int main(int palabras, char** palabra) {
    if (palabras < 3) return 1;
    long cuantos = 1L << std::atoi(palabra[2]);
    std::mt19937 azar{2026};
    std::vector<int> datos(cuantos);
    for (int& dato : datos) dato = int(azar() >> 1);
    std::vector<int> bien = datos;
    trabajo(palabra[1], datos.data(), cuantos);
    std::ranges::sort(bien);
    std::puts(datos == bien ? "ordenado" : "mal");
}
