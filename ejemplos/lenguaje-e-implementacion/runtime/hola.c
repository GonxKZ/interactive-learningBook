#include <dirent.h>
#include <stdio.h>

int main(void) {
  int hilos = 0;
  DIR *carpeta = opendir("/proc/self/task");
  for (struct dirent *uno; (uno = readdir(carpeta)) != NULL;) hilos += uno->d_name[0] != '.';
  closedir(carpeta);
  printf("hola, soy %d\n", hilos);
}
