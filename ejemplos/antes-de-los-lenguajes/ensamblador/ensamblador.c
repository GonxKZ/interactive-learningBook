#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static const char *const ordenes[] = {"HALT", "LOAD", "STORE", "ADD",
                                      "AND",  "JUMP", "JZ"};
// region: tabla
struct simbolo {
  char nombre[12];
  int celda;
};
static struct simbolo tabla[16];
static int simbolos;

static int celda_de(const char *nombre) {
  for (int i = 0; i < simbolos; i++)
    if (strcmp(tabla[i].nombre, nombre) == 0) return tabla[i].celda;
  fprintf(stderr, "nadie ha dicho dónde está «%s»\n", nombre);
  exit(1);
}
// endregion

static int codigo_de(const char *orden) {
  for (int i = 0; i < 7; i++)
    if (strcmp(ordenes[i], orden) == 0) return i;
  return -1;
}

// region: primera
static void primera_pasada(FILE *programa) {
  char linea[80];
  for (int celda = 0; fgets(linea, sizeof linea, programa); celda++)
    if (sscanf(linea, "%11[a-z]", tabla[simbolos].nombre) == 1)
      tabla[simbolos++].celda = celda;
}
// endregion

// region: segunda
static void segunda_pasada(FILE *programa) {
  char linea[80];
  for (int celda = 0; fgets(linea, sizeof linea, programa); celda++) {
    const char *dos_puntos = strchr(linea, ':');
    char orden[8] = "", nombre[12] = "";
    int leidos = sscanf(dos_puntos ? dos_puntos + 1 : linea, "%7s %11s",
                        orden, nombre);
    int codigo = codigo_de(orden);
    if (codigo < 0)
      printf("%2d %4d\n", celda, atoi(orden));
    else if (leidos == 1)
      printf("%2d %4d\n", celda, codigo * 16);
    else
      printf("%2d %4d *\n", celda, codigo * 16 + celda_de(nombre));
  }
}
// endregion

int main(int cuantos, char *argumentos[]) {
  FILE *programa = cuantos == 2 ? fopen(argumentos[1], "r") : nullptr;
  if (programa == nullptr) return 1;
  primera_pasada(programa);
  for (int i = 0; i < simbolos; i++)
    printf("%-9s %2d\n", tabla[i].nombre, tabla[i].celda);
  puts("--");
  rewind(programa);
  segunda_pasada(programa);
  fclose(programa);
}
