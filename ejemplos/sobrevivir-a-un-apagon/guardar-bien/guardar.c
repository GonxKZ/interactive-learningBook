#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

// region: guardar
static bool guardar(const char *nombre, const char *texto) {
    int fd = open("guardando.tmp", O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (fd == -1) return false;
    ssize_t largo = strlen(texto);
    bool escrito = write(fd, texto, largo) == largo && fsync(fd) == 0;
    if (close(fd) != 0 || !escrito) return false;

    if (rename("guardando.tmp", nombre) != 0) return false;

    int carpeta = open(".", O_RDONLY | O_DIRECTORY);
    if (carpeta == -1) return false;
    bool apuntado = fsync(carpeta) == 0;
    close(carpeta);
    return apuntado;
}
// endregion

int main(void) {
    if (!guardar("diario.txt", "texto nuevo\n")) {
        perror("no se ha podido guardar");
        return 1;
    }
}
