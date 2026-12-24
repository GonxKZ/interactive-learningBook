// Cuánto tarda cada kernel de un paso, con tres tamaños.
#include "reloj.cuh"

struct Fases {
    float celdas = 1e9f, ordenar = 1e9f, reunir = 1e9f, inicios = 1e9f, fuerzas = 1e9f;
    float total() const { return celdas + ordenar + reunir + inicios + fuerzas; }
};

static void medir(Caja &c, Fases &f) {
    static Marca m[6];
    m[0].poner();
    c.numerar();
    m[1].poner();
    c.ordenar();
    m[2].poner();
    reunir<<<c.bloques, c.HILOS>>>(c.n, c.quien_en_orden, c.p, c.ordenadas);
    m[3].poner();
    buscar_inicios<<<c.n / c.HILOS + 1, c.HILOS>>>(c.n, c.celdas, c.celda_en_orden, c.inicio);
    m[4].poner();
    sumar_y_mover<<<c.bloques, c.HILOS>>>(c.n, c.por_lado, c.lado, c.inicio, c.ordenadas, c.p);
    m[5].poner();
    f.celdas = std::min(f.celdas, entre(m[0], m[1]));
    f.ordenar = std::min(f.ordenar, entre(m[1], m[2]));
    f.reunir = std::min(f.reunir, entre(m[2], m[3]));
    f.inicios = std::min(f.inicios, entre(m[3], m[4]));
    f.fuerzas = std::min(f.fuerzas, entre(m[4], m[5]));
}

int main() {
    std::printf("milisegundos por paso\n\n");
    std::printf("partículas   celdas  ordenar   reunir  inicios  fuerzas    total\n");
    for (int n : {1 << 14, 1 << 17, 1 << 20}) {
        std::vector<Movil> todas = partida(n);
        Caja caja(todas);
        calentar(caja);
        Fases primero, despues;
        for (int vez = 0; vez < 10; ++vez) {
            caja.subir(todas);
            medir(caja, primero);
        }
        for (int k = 0; k < 100; ++k) medir(caja, despues);
        for (auto [f, que] : {std::pair{primero, "el primero"}, {despues, "los demás"}})
            std::printf("%10d %8.3f %8.3f %8.3f %8.3f %8.3f %8.3f  %s\n", n, f.celdas, f.ordenar,
                        f.reunir, f.inicios, f.fuerzas, f.total(), que);
    }
}
