import { resources } from '@/lib/i18n';

type Json = { [key: string]: string | Json };

/** İç içe nesneyi `a.b.c` biçiminde sıralı yaprak anahtar listesine çevirir. */
function keyPaths(node: Json, prefix = ''): string[] {
  return Object.entries(node)
    .flatMap(([key, value]) =>
      typeof value === 'string' ? [prefix + key] : keyPaths(value, `${prefix}${key}.`),
    )
    .sort();
}

describe('i18n kaynakları', () => {
  it('tr ve en aynı namespace kümesine sahiptir', () => {
    expect(Object.keys(resources.en).sort()).toEqual(Object.keys(resources.tr).sort());
  });

  it.each(Object.keys(resources.tr) as (keyof typeof resources.tr)[])(
    '%s: tr ve en anahtarları birebir aynıdır',
    (namespace) => {
      expect(keyPaths(resources.en[namespace])).toEqual(keyPaths(resources.tr[namespace]));
    },
  );
});
