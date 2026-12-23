#include <sqlite3.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

constexpr int MOVIMIENTOS = 1'000'000;
constexpr int CUENTAS = 100'000'000;

static sqlite3 *base;

static void haz(const char *orden) {
    if (sqlite3_exec(base, orden, nullptr, nullptr, nullptr)) {
        fprintf(stderr, "%s\n", sqlite3_errmsg(base));
        exit(1);
    }
}

// Cuántas páginas ha contado SQLite desde la última pregunta.
static int cuantas(int cuales) {
    int ahora = 0, maximo = 0;
    sqlite3_db_status(base, cuales, &ahora, &maximo, true);
    return ahora;
}

static int cuenta_al_azar(void) {
    static uint64_t x = 1995;
    x ^= x << 13;
    x ^= x >> 7;
    x ^= x << 17;
    return (int)(x % CUENTAS);
}

static int cuentas[MOVIMIENTOS];  // la cuenta de cada hora

// Cuántas páginas se leen en diez mil búsquedas.
static int leidas_al_buscar(bool estan) {
    sqlite3_stmt *busca;
    sqlite3_prepare_v2(base,
                       "SELECT 1 FROM historia"
                       " WHERE cuenta = ? AND hora = ?",
                       -1, &busca, nullptr);
    cuantas(SQLITE_DBSTATUS_CACHE_MISS);
    for (int i = 0; i < 10'000; ++i) {
        const int hora = cuenta_al_azar() % MOVIMIENTOS;
        sqlite3_bind_int(busca, 1, cuentas[hora]);
        sqlite3_bind_int(busca, 2, estan ? hora : hora + MOVIMIENTOS);
        if ((sqlite3_step(busca) == SQLITE_ROW) != estan) exit(1);
        sqlite3_reset(busca);
    }
    sqlite3_finalize(busca);
    return cuantas(SQLITE_DBSTATUS_CACHE_MISS);
}

int main(int cuantos, char **orden) {
    remove("historia.db");
    if (sqlite3_open("historia.db", &base)) return 1;
    haz("PRAGMA journal_mode = OFF");
    haz("PRAGMA cache_size = 256");

    // region: tabla
    char crear[160];
    snprintf(crear, sizeof crear,
             "CREATE TABLE historia (cuenta INTEGER, hora INTEGER,"
             " PRIMARY KEY (%s)) WITHOUT ROWID",
             orden[1]);  // "hora, cuenta" o "cuenta, hora"
    haz(crear);
    // endregion

    haz("BEGIN");
    // region: poner
    sqlite3_stmt *pon;
    sqlite3_prepare_v2(base, "INSERT INTO historia VALUES (?, ?)", -1,
                       &pon, nullptr);
    for (int hora = 0; hora < MOVIMIENTOS; ++hora) {
        cuentas[hora] = cuenta_al_azar();
        sqlite3_bind_int(pon, 1, cuentas[hora]);
        sqlite3_bind_int(pon, 2, hora);
        sqlite3_step(pon);
        sqlite3_reset(pon);
    }
    // endregion
    sqlite3_finalize(pon);
    sqlite3_db_cacheflush(base);
    const int leidas = cuantas(SQLITE_DBSTATUS_CACHE_MISS);
    const int escritas = cuantas(SQLITE_DBSTATUS_CACHE_WRITE);
    haz("COMMIT");
    if (cuantos == 2)
        printf("clave (%s): %d páginas leídas, %d escritas\n", orden[1],
               leidas, escritas);
    else
        printf("páginas leídas: %d si están, %d si no están\n",
               leidas_al_buscar(true), leidas_al_buscar(false));
    sqlite3_close(base);
}
