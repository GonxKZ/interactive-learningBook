cuentas() {
  grep -E '^(MemFree|MemAvailable|Cached):' /proc/meminfo
}

echo 'Antes:'
cuentas
cat datos? > /dev/null
echo 'Después de leer 1000 MiB de archivos:'
cuentas
