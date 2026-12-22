awk '{ bytes += $2 }
     END { printf "%d módulos, %.0f MiB\n", NR, bytes / 2^20 }' /proc/modules
