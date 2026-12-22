// Un `std::vector<int>`. Lee un caso y escribe su memoria.
#include <cstdio>
#include <malloc.h>
#include <vector>

int main() {
  int n;
  if (std::scanf("%d", &n) != 1) return 1;
  for (int i = 0, orden; i < n; i++) if (std::scanf("%d", &orden) != 1) return 1;
  std::vector<int> lista;
  lista.reserve(n);
  for (int i = 0, numero; i < n; i++) {
    if (std::scanf("%d", &numero) != 1) return 1;
    lista.push_back(numero);
  }
  std::printf("pedidos %zu\n", malloc_usable_size(lista.data()) + 8);
  auto *b = reinterpret_cast<unsigned char *>(lista.data());
  for (int i = 0; i < n; i++, b += 4) std::printf("%d %02x %02x %02x %02x\n", i, b[0], b[1], b[2], b[3]);
  std::printf("iguales ");
  for (int i = 0; i + 1 < n; i++) std::printf("%d", lista[i] == lista[i + 1]);
  std::printf("\n");
}
