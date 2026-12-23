#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

// region: guardar
// Todo se hace dentro de la misma carpeta, y a esa carpeta se le pide el último fsync.
static bool guardar(const char *carpeta, const char *nombre, const char *texto) {
    int dir = open(carpeta, O_RDONLY | O_DIRECTORY);
    if (dir == -1) return false;

    int fd = openat(dir, "guardando.tmp", O_WRONLY | O_CREAT | O_TRUNC, 0644);
    ssize_t largo = strlen(texto);
    bool bien = fd != -1 && write(fd, texto, largo) == largo && fsync(fd) == 0;
    if (fd != -1 && close(fd) != 0) bien = false;

    bien = bien && renameat(dir, "guardando.tmp", dir, nombre) == 0 && fsync(dir) == 0;
    close(dir);
    return bien;
}
// endregion

int main(void) {
    mkdir("notas", 0755);
    if (!guardar("notas", "diario.txt", "texto nuevo\n")) {
        perror("puede que no se haya guardado");
        return 1;
    }
}
