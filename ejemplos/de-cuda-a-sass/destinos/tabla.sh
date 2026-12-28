# Cada fila es un archivo PTX, y cada columna, la GPU para la que se le pide a ptxas que lo traduzca.
reales="80 86 89 90 90a 100 100a 103 107 110 120"
printf '%-13s' 'PTX para'
printf '%5s' $reales
echo
for virtual in 75 80 90 90a 100 100f 100a 120; do
  nvcc -std=c++20 -arch=compute_$virtual -ptx valla.cu -o valla.ptx
  printf '%-13s' compute_$virtual
  for real in $reales; do
    if ptxas -arch=sm_$real valla.ptx -o valla.cubin 2> /dev/null; then printf '   sí'; else printf '    .'; fi
  done
  echo
done
