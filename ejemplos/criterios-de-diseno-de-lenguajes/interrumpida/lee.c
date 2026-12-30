#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static void nada(int senal) { (void)senal; }

int main(int cuantos, char **textos) {
  (void)textos;
  struct sigaction trato = {.sa_handler = nada};
  if (cuantos > 1) trato.sa_flags = SA_RESTART;
  sigaction(SIGALRM, &trato, NULL);

  int tubo[2];
  if (pipe(tubo) != 0) return 1;
  if (fork() == 0) {  // otro proceso, que tarda dos segundos en escribir
    sleep(2);
    return write(tubo[1], "hola", 4) != 4;
  }

  // region: lee
  alarm(1);  // una señal, dentro de un segundo
  char texto[8] = "";
  ssize_t leidas = read(tubo[0], texto, 4);
  if (leidas < 0) {
    printf("read ha fallado: %s\n", strerror(errno));
  } else {
    printf("read ha leído «%s»\n", texto);
  }
  // endregion
  return 0;
}
