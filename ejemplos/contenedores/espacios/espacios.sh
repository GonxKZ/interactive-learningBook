for cual in /proc/self/ns/*; do
    readlink "$cual"
done | sort -u
echo "Los usuarios, de dentro a fuera:"
cat /proc/self/uid_map
