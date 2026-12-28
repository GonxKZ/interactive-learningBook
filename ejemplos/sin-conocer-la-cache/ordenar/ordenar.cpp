// Ordenar mezclando, de dos en dos o con un embudo.
#include <algorithm>
#include <bit>
#include <cstdio>
#include <cstdlib>
#include <memory>
#include <random>
#include <string_view>
#include <vector>

bool escasos = false; // con los depósitos pequeños, para comparar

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
// de arriba, los depósitos del corte y cada trozo de abajo. En un corte
// de un embudo de k listas, cada depósito mide k elevado a 3/2.
long corte(int alto) { return 1L << (3 * alto + 1) / 2; }

void coloca(Embudo& e, int raiz, int alto, int*& memoria) {
    if (alto == 1) return;
    int arriba = alto / 2, abajo = alto - arriba;
    coloca(e, raiz, arriba, memoria);
    long cabe = escasos ? corte(abajo) : corte(alto);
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
           (1L << arriba) * (corte(alto) + memoria_de(abajo));
}

// region: ordena
// Los datos están en los dos arrays. Al acabar, `sale` está ordenado y
// `otro` se ha usado para lo que hiciera falta.
void embudo(int* otro, int* sale, long cuantos) {
    if (cuantos <= 32) {
        std::sort(sale, sale + cuantos);
        return;
    }
    // Unas ∛n listas, cada una ordenada de la misma manera.
    int alto = (std::bit_width(std::size_t(cuantos)) + 2) / 3;
    long listas = 1L << alto;
    Embudo e{std::vector<Mezcla>(2 * listas)};
    for (long i = 0; i < listas; i++) {
        long desde = cuantos * i / listas;
        long hasta = cuantos * (i + 1) / listas;
        embudo(sale + desde, otro + desde, hasta - desde);
        e.n[listas + i] = {otro + desde, otro + hasta, nullptr, 0, true};
    }
    auto depositos =
        std::make_unique_for_overwrite<int[]>(memoria_de(alto));
    int* memoria = depositos.get();
    coloca(e, 1, alto, memoria);
    e.n[1] = {nullptr, nullptr, sale, cuantos, false};
    e.llena(1);
}
// endregion

void mezcla(int* otro, int* sale, long cuantos) {
    if (cuantos <= 32) {
        std::sort(sale, sale + cuantos);
        return;
    }
    long mitad = cuantos / 2;
    mezcla(sale, otro, mitad);
    mezcla(sale + mitad, otro + mitad, cuantos - mitad);
    std::merge(otro, otro + mitad, otro + mitad, otro + cuantos, sale);
}

__attribute__((noinline)) void trabajo(std::string_view como,
                                       std::vector<int>& datos) {
    long cuantos = long(datos.size());
    if (como == "sort") {
        std::sort(datos.begin(), datos.end());
        return;
    }
    std::vector<int> otro = datos;
    if (como == "mezcla") mezcla(otro.data(), datos.data(), cuantos);
    else embudo(otro.data(), datos.data(), cuantos);
}

int main(int palabras, char** palabra) {
    if (palabras < 3) return 1;
    std::string_view como = palabra[1];
    escasos = como == "embudo-64";
    std::mt19937 azar{2026};
    std::vector<int> datos(1L << std::atoi(palabra[2]));
    for (int& dato : datos) dato = int(azar() >> 1);
    std::vector<int> bien = datos;
    trabajo(como, datos);
    std::ranges::sort(bien);
    std::puts(datos == bien ? "ordenado" : "mal");
}
