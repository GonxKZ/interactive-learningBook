#include <stdio.h>
#include <stdlib.h>
#include <sys/ptrace.h>
#include <sys/user.h>
#include <sys/wait.h>
#include <unistd.h>

// contar ./programa 1060: sigue el programa instrucción a instrucción y dice cuántas ejecuta
// antes de llegar a la que está en el sitio 0x1060 del archivo.
int main(int argc, char **argv) {
  if (argc != 3) {
    return 2;
  }
  pid_t hijo = fork();
  if (hijo == 0) {
    ptrace(PTRACE_TRACEME, 0, nullptr, nullptr);
    execve(argv[1], (char *[]){argv[1], nullptr}, (char *[]){nullptr});
    _exit(127);
  }
  waitpid(hijo, nullptr, 0);
  // Que no siga cuando este acabe.
  ptrace(PTRACE_SETOPTIONS, hijo, nullptr, PTRACE_O_EXITKILL);

  // Linux lo pone cada vez en una dirección, y es la primera que sale en su mapa.
  char ruta[32];
  snprintf(ruta, sizeof ruta, "/proc/%d/maps", hijo);
  FILE *mapa = fopen(ruta, "r");
  unsigned long principio;
  if (mapa == nullptr || fscanf(mapa, "%lx", &principio) != 1) {
    return 1;
  }
  unsigned long sitio = principio + strtoul(argv[2], nullptr, 16);

  long cuantas = 0;
  struct user_regs_struct registros;
  for (unsigned long antes = 0;; antes = registros.rip) {
    if (ptrace(PTRACE_GETREGS, hijo, nullptr, &registros) != 0) {
      puts("el programa ha acabado sin pasar por ahí");
      return 1;
    }
    // Una instrucción que se repite sola, como «rep movsb», se cuenta una vez.
    cuantas += registros.rip != antes;
    if (registros.rip == sitio) {
      break;
    }
    ptrace(PTRACE_SINGLESTEP, hijo, nullptr, nullptr);
    waitpid(hijo, nullptr, 0);
  }
  // La última que se ha contado es la que no se ha ejecutado todavía.
  printf("antes de main: %ld instrucciones\n", cuantas - 1);
}
