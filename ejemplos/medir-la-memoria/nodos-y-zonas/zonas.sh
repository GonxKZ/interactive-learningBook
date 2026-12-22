# De cada zona, las páginas que tiene, las que reparte el sistema y las que están libres ahora.
awk '/^Node/ { zona = $4 }
     $1 == "pages" { libres[zona] = $3 }
     $1 == "present" { hay[zona] = $2 }
     $1 == "managed" { printf "%-8s %9d páginas, %9d para repartir, %8d libres\n", zona, hay[zona], $2, libres[zona] }' /proc/zoneinfo
