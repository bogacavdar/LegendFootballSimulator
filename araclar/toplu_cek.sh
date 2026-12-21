#!/bin/bash
# Wikidata'daki (CC0) butun futbolculari QLever uzerinden toplu indirir. Var olan dosyayi yeniden indirmez.
cd "$(dirname "$0")/../veri/toplu" || exit 1
W=http://www.wikidata.org
PX="PREFIX wd: <$W/entity/> PREFIX wdt: <$W/prop/direct/> PREFIX p: <$W/prop/> PREFIX ps: <$W/prop/statement/> PREFIX psn: <$W/prop/statement/value-normalized/> PREFIX pq: <$W/prop/qualifier/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> "
F='?p wdt:P106 wd:Q937857 .'
al(){ [ -s "$1.tsv" ] && return
 k=$(curl -s -m 110 -w '%{http_code}' -o "$1.yarim" -H 'Accept: text/tab-separated-values' -A 'FootballDataCheck/0.1 (generic client)' --data-urlencode "query=$PX$2" https://qlever.dev/api/wikidata)
 if [ "$k" = 200 ] && ! tail -c 600 "$1.yarim" | grep -q "error has occurred"; then mv "$1.yarim" "$1.tsv"; echo "$1 $(wc -l <"$1.tsv")"; else echo "HATA $1 $k $(head -c 300 "$1.yarim")"; fi; }
( al donem "SELECT ?p ?s ?t WHERE { $F ?p p:P54 ?s . ?s ps:P54 ?t }"
  al donem_mac "SELECT ?s ?x WHERE { $F ?p p:P54 ?s . ?s pq:P1350 ?x }" ) &
( al donem_bas "SELECT ?s ?x WHERE { $F ?p p:P54 ?s . ?s pq:P580 ?x }"
  al donem_gol "SELECT ?s ?x WHERE { $F ?p p:P54 ?s . ?s pq:P1351 ?x }" ) &
al donem_son "SELECT ?s ?x WHERE { $F ?p p:P54 ?s . ?s pq:P582 ?x }" &
wait
( al ad_tr "SELECT ?p ?x WHERE { $F ?p rdfs:label ?x FILTER(LANG(?x)=\"tr\") }"
  al ad_en "SELECT ?p ?x WHERE { $F ?p rdfs:label ?x FILTER(LANG(?x)=\"en\") }"
  al ad_mul "SELECT ?p ?x WHERE { $F ?p rdfs:label ?x FILTER(LANG(?x)=\"mul\") }"
  al dogum "SELECT ?p ?x WHERE { $F ?p wdt:P569 ?x }" ) &
( al un "SELECT ?p ?x WHERE { $F ?p wikibase:sitelinks ?x }"
  al mevki "SELECT ?p ?x WHERE { $F ?p wdt:P413 ?x }"
  al uyruk "SELECT ?p ?x WHERE { $F ?p wdt:P27 ?x }"
  al sporuyruk "SELECT ?p ?x WHERE { $F ?p wdt:P1532 ?x }"
  al olum "SELECT ?p ?x WHERE { $F ?p wdt:P570 ?x }" ) &
( al boy "SELECT ?p ?x WHERE { $F ?p p:P2048/psn:P2048/wikibase:quantityAmount ?x }"
  al ayak "SELECT ?p ?x WHERE { $F ?p wdt:P8006 ?x }"
  al cins "SELECT ?p ?x WHERE { $F ?p wdt:P21 ?x }"
  al odul "SELECT ?p ?o ?y WHERE { $F ?p p:P166 ?s . ?s ps:P166 ?o . OPTIONAL {?s pq:P585 ?y} }"
  al odulad "SELECT DISTINCT ?o ?x WHERE { $F ?p wdt:P166 ?o . ?o rdfs:label ?x FILTER(LANG(?x)=\"en\") }" ) &
wait
( al takimad "SELECT DISTINCT ?t ?x WHERE { { SELECT DISTINCT ?t WHERE { $F ?p wdt:P54 ?t } } ?t rdfs:label ?x FILTER(LANG(?x)=\"en\") }"
  al takimad2 "SELECT DISTINCT ?t ?x WHERE { { SELECT DISTINCT ?t WHERE { $F ?p p:P54/ps:P54 ?t } } ?t rdfs:label ?x FILTER(LANG(?x)=\"tr\" || LANG(?x)=\"mul\") }" ) &
( al takimbilgi "SELECT DISTINCT ?t ?un ?tur WHERE { { SELECT DISTINCT ?t WHERE { $F ?p p:P54/ps:P54 ?t } } ?t wikibase:sitelinks ?un . OPTIONAL {?t wdt:P31 ?tur} }"
  al takimulke "SELECT DISTINCT ?t ?x WHERE { { SELECT DISTINCT ?t WHERE { $F ?p p:P54/ps:P54 ?t } } ?t wdt:P17 ?x }" ) &
( L="VALUES ?l { wd:Q485568 wd:Q9448 wd:Q324867 wd:Q15804 wd:Q82595 wd:Q13394 }"
  al lig "SELECT DISTINCT ?t ?l WHERE { $L { ?s wdt:P3450 ?l . ?s wdt:P1923 ?t } UNION { ?t p:P118/ps:P118 ?l } }"
  al ulkead "SELECT DISTINCT ?u ?x WHERE { { SELECT DISTINCT ?u WHERE { $F ?p wdt:P27|wdt:P1532 ?u } } ?u rdfs:label ?x FILTER(LANG(?x)=\"tr\" || LANG(?x)=\"en\") }" ) &
wait; al makale "PREFIX schema: <http://schema.org/> SELECT ?p ?x WHERE { $F ?x schema:about ?p . ?x schema:isPartOf <https://en.wikipedia.org/> }"
echo TAMAM
