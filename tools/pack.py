# out/*.bin -> site/data/*.json (gzip as base64: .bin files are not served on public links)
import base64,json
for n in('city','far'):json.dump({'gzip':base64.b64encode(open(f'out/{n}.bin','rb').read()).decode()},open(f'site/data/{n}.json','w'))
