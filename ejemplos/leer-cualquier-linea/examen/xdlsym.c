// La línea 6 es de src/sqlite.h.in, de SQLite 3.51.0 (dominio público).
#include <stdio.h>

typedef struct sqlite3_vfs sqlite3_vfs;
struct sqlite3_vfs {
  void (*(*xDlSym)(sqlite3_vfs*,void*, const char *zSymbol))(void);
};

typedef void Funcion(void);

static void abrir(void) { puts("abierto"); }
static Funcion *buscar(sqlite3_vfs *vfs, void *biblioteca, const char *nombre) {
    (void)vfs, (void)biblioteca;
    printf("busca %s\n", nombre);
    return abrir;
}

int main(void) {
    sqlite3_vfs vfs = {buscar};
    vfs.xDlSym(&vfs, 0, "sqlite3_extension_init")();
}
