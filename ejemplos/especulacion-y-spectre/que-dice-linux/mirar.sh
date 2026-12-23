cd /sys/devices/system/cpu/vulnerabilities
for ataque in *; do
    echo "$ataque: $(cat "$ataque")"
done
