#include <stdio.h>

#include "mapa.h"
#include "conjuntos.h"

// region: cota
// Lo menos que puede medir un árbol que una las ciudades de `faltan`.
static int arbol(uint32_t faltan) {
    int cerca[MAXIMO], total = 0;
    for (int i = 0; i < n; i++)
        cerca[i] = INFINITO;
    int j = __builtin_ctz(faltan);
    while (faltan &= ~(1u << j)) {
        int otra = -1;
        for (int i = 0; i < n; i++)
            if (faltan >> i & 1) {
                if (d[j][i] < cerca[i])
                    cerca[i] = d[j][i];
                if (otra < 0 || cerca[i] < cerca[otra])
                    otra = i;
            }
        total += cerca[otra];
        j = otra;
    }
    return total;
}

static int cota(int aqui, uint32_t visto) {
    uint32_t faltan = ((1u << n) - 1) & ~visto;
    int ir = INFINITO, volver = INFINITO;
    for (int i = 0; i < n; i++)
        if (faltan >> i & 1) {
            ir = d[aqui][i] < ir ? d[aqui][i] : ir;
            volver = d[i][0] < volver ? d[i][0] : volver;
        }
    return ir + arbol(faltan) + volver;
}
// endregion

static int record;

// region: poda
static void podando(int aqui, uint32_t visto, int van) {
    if (visto == (1u << n) - 1) {
        if (van + d[aqui][0] < record)
            record = van + d[aqui][0];
        return;
    }
    if (van + cota(aqui, visto) >= record)
        return; // ni con suerte mejora lo que ya tenemos
    uint32_t probadas = visto;
    while (probadas != (1u << n) - 1) { // primero las de cerca
        int j = -1;
        for (int i = 0; i < n; i++)
            if (!(probadas >> i & 1) && (j < 0 || d[aqui][i] < d[aqui][j]))
                j = i;
        probadas |= 1u << j;
        pasos++;
        podando(j, visto | 1u << j, van + d[aqui][j]);
    }
}
// endregion

static int mide(const int *viaje) {
    int total = 0;
    for (int i = 0; i < n; i++)
        total += d[viaje[i]][viaje[(i + 1) % n]];
    return total;
}

// region: arbol-doble
// El árbol más corto, y las ciudades en el orden en que se llega a ellas
// al recorrerlo.
static void baja(int u, const int *padre, int *viaje, int *van) {
    viaje[(*van)++] = u;
    for (int v = 1; v < n; v++)
        if (padre[v] == u)
            baja(v, padre, viaje, van);
}

static void por_el_arbol(int *viaje) {
    int padre[MAXIMO] = {0}, dentro[MAXIMO] = {1}, van = 0;
    for (int vez = 1; vez < n; vez++) {
        int j = -1;
        for (int i = 1; i < n; i++)
            if (!dentro[i] && (j < 0 || d[i][padre[i]] < d[j][padre[j]]))
                j = i;
        dentro[j] = 1;
        for (int i = 1; i < n; i++)
            if (!dentro[i] && d[i][j] < d[i][padre[i]])
                padre[i] = j;
    }
    baja(0, padre, viaje, &van);
}
// endregion

// region: descruzar
// Da la vuelta a un trozo del viaje mientras alguno lo acorte.
static void descruzando(int *viaje) {
    for (int mejora = 1; mejora;) {
        mejora = 0;
        for (int i = 1; i < n; i++)
            for (int j = i + 1; j < n; j++) {
                int a = viaje[i - 1], b = viaje[i];
                int c = viaje[j], e = viaje[(j + 1) % n];
                if (d[a][c] + d[b][e] >= d[a][b] + d[c][e])
                    continue;
                for (int p = i, q = j; p < q; p++, q--) {
                    int t = viaje[p];
                    viaje[p] = viaje[q];
                    viaje[q] = t;
                }
                mejora = 1;
            }
    }
}
// endregion

#define MAPAS 200

int main(void) {
    printf("ciudades   por conjuntos   podando: media     la peor\n");
    for (int cuantas = 8; cuantas <= 16; cuantas += 4) {
        long long suma = 0, peor = 0, tabla = 0;
        for (int cual = 1; cual <= MAPAS; cual++) {
            mapa(cuantas, cual);
            pasos = 0;
            int bueno = por_conjuntos();
            tabla = pasos;
            pasos = 0;
            record = INFINITO;
            podando(0, 1, 0);
            if (record != bueno)
                return 1;
            suma += pasos;
            peor = pasos > peor ? pasos : peor;
        }
        printf("%8d %15lld %16lld %11lld\n", cuantas, tabla, suma / MAPAS,
               peor);
    }
    const char *nombres[] = {"al azar", "por el árbol", "descruzando"};
    double suma[3] = {0}, peor[3] = {0};
    int exactos[3] = {0};
    for (int cual = 1; cual <= MAPAS; cual++) {
        mapa(16, cual);
        int bueno = por_conjuntos(), viaje[MAXIMO];
        for (int i = 0; i < n; i++)
            viaje[i] = i; // las ciudades ya salieron en un orden cualquiera
        for (int como = 0; como < 3; como++) {
            if (como == 1)
                por_el_arbol(viaje);
            if (como == 2) {
                for (int i = 0; i < n; i++)
                    viaje[i] = i;
                descruzando(viaje);
            }
            double veces = (double)mide(viaje) / bueno;
            suma[como] += veces;
            peor[como] = veces > peor[como] ? veces : peor[como];
            exactos[como] += mide(viaje) == bueno;
        }
    }
    printf("\nentre %d mapas de 16, contra el mejor viaje\n", MAPAS);
    printf("%-15s %8s %10s %14s\n", "", "de media", "el peor",
           "aciertos");
    for (int como = 0; como < 3; como++)
        printf("%-15s %7.2f× %8.2f× %8d de %d\n", nombres[como],
               suma[como] / MAPAS, peor[como], exactos[como], MAPAS);
}
