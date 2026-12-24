// Las líneas 6 y 7 son de src/sqlite.h.in, de SQLite 3.51.0 (dominio público).
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>

typedef void (*sqlite3_destructor_type)(void*);
#define SQLITE_TRANSIENT   ((sqlite3_destructor_type)-1)

int main(void) {
    int dias = 7;
    printf("%d\n", ((dias)-1));
    printf("%#" PRIxPTR "\n", (uintptr_t)SQLITE_TRANSIENT);
}
