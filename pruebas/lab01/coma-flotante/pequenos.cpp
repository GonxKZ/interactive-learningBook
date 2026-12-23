/*
 * Lo mismo que `procesador.c` para los formatos que este procesador no sabe sumar, con `APFloat`, la
 * aritmética que usa LLVM al compilar. Los mismos argumentos, la misma entrada y la misma salida.
 *
 *     pequenos <formato> <modo> <operación>     formato: 0 ocho bits (1+4+3), 1 bfloat16, 2 binary16
 *                                               operación 4: comparar, como `procesador.c`
 *     pequenos texto <formato> <modo>           una línea con un decimal → su patrón en hexadecimal
 */
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <string>
#include "llvm/ADT/APFloat.h"
#include "llvm/Support/Error.h"

using llvm::APFloat;
using llvm::APInt;

static const llvm::fltSemantics &semantica(int formato) {
  return formato == 0 ? APFloat::Float8E4M3() : formato == 1 ? APFloat::BFloat() : APFloat::IEEEhalf();
}

static llvm::RoundingMode redondeo(int modo) {
  static const llvm::RoundingMode modos[4] = {
      llvm::RoundingMode::NearestTiesToEven, llvm::RoundingMode::TowardZero,
      llvm::RoundingMode::TowardPositive, llvm::RoundingMode::TowardNegative};
  return modos[modo];
}

int main(int argc, char **argv) {
  if (argc != 4) return 2;
  if (std::string(argv[1]) == "texto") {
    const auto &sem = semantica(std::atoi(argv[2]));
    const auto modo = redondeo(std::atoi(argv[3]));
    for (std::string linea; std::getline(std::cin, linea);) {
      APFloat x(sem);
      auto estado = x.convertFromString(linea, modo);
      if (!estado) return 1;
      std::printf("%llx\n", static_cast<unsigned long long>(x.bitcastToAPInt().getZExtValue()));
    }
    return 0;
  }
  const auto &sem = semantica(std::atoi(argv[1]));
  const auto modo = redondeo(std::atoi(argv[2]));
  const int op = std::atoi(argv[3]);
  const unsigned bits = APFloat::getSizeInBits(sem);
  uint64_t par[2];
  while (std::fread(par, 16, 1, stdin) == 1) {
    APFloat x(sem, APInt(bits, par[0])), y(sem, APInt(bits, par[1]));
    if (op == 4) {
      const auto orden = x.compare(y);
      const uint64_t sale[2] = {orden == APFloat::cmpEqual         ? 0u
                                : orden == APFloat::cmpLessThan    ? 1u
                                : orden == APFloat::cmpGreaterThan ? 2u
                                                                   : 3u,
                                0};
      if (std::fwrite(sale, 16, 1, stdout) != 1) return 1;
      continue;
    }
    const auto estado = op == 0   ? x.add(y, modo)
                        : op == 1 ? x.subtract(y, modo)
                        : op == 2 ? x.multiply(y, modo)
                                  : x.divide(y, modo);
    const uint64_t sale[2] = {x.bitcastToAPInt().getZExtValue(), static_cast<uint64_t>(estado)};
    if (std::fwrite(sale, 16, 1, stdout) != 1) return 1;
  }
  return 0;
}
