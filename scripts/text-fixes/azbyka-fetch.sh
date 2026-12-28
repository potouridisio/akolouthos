# Οι σελίδες του ελληνικού Μηναίου του azbyka.ru (για τους κανόνες του Όρθρου), στο .cache/azbyka/ΜΜ-ΗΗ.html.
# Χρήση: bash scripts/text-fixes/azbyka-fetch.sh
cd "$(dirname "$0")/../.."
mkdir -p .cache/azbyka
for pair in 11:nojabr:30 12:dekabr:31 01:janvar:31 02:fevral:29 03:mart:31 04:aprel:30 05:maj:31 06:iyun:30; do
  mm=${pair%%:*}; rest=${pair#*:}; slug=${rest%%:*}; n=${rest#*:}
  for d in $(seq 1 $n); do
    f=".cache/azbyka/$mm-$(printf %02d $d).html"
    [ -s "$f" ] || { curl -s -L -A "Mozilla/5.0" -o "$f" "https://azbyka.ru/otechnik/greek/mineja-$slug-na-grecheskom-jazyke/$d"; sleep 0.5; }
  done
done
ls .cache/azbyka | wc -l
