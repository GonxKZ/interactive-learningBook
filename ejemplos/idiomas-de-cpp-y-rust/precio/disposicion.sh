#!/bin/bash
# Dónde cae cada miembro, según la información de depuración.
set -euo pipefail
g++ -std=c++23 -g -Wall -Wextra -Wpedantic -Werror -c chispa.cpp
pahole -C EnOtroArchivo chispa.o | grep -vE '\(|^$'
echo 'struct ConPuntero {'
pahole -C ConPuntero chispa.o | sed -n '/^private/,$p' | grep -v '^$'
