import gzip, unittest
from artifact_audit import gzip_rows, parts, report, compare_reports

class Audit(unittest.TestCase):
    def test_shared_dictionary_and_boundaries(self):
        raw=b'a'*40000+b'abc'*70000
        blob=gzip.compress(raw,mtime=0)
        chunks=list(parts(raw,[('a',1),('empty',0),('b',39999),('tail',210000)]))
        rows=list(gzip_rows(blob,chunks))
        self.assertEqual(b''.join(r[2] for r in rows),blob)
        self.assertEqual(report(rows)['total'],len(blob))
        for bad in (blob[:-1],blob+b'!'):
            with self.assertRaises(ValueError):list(gzip_rows(bad,chunks))
        with self.assertRaises(ValueError):list(parts(raw,[('a',100)]))
        with self.assertRaises(ValueError):list(gzip_rows(blob,[('a',b'x')]))

    def test_diff(self):
        first=report([('a',b'1',b'x'),('b',b'2',b'y'),('old',b'',b'z')])
        r=report([('a',b'2',b'x'),('b',b'2',b'yy'),('new',b'',b'xx')],first)
        self.assertEqual(r['delta'],2)
        self.assertEqual(r['changes'],{'a':[0,'content'],'b':[1,'encoding/context'],
                                       'new':[2,'added'],'old':[-1,'removed']})
        with self.assertRaises(ValueError):report([('a',b'',b'')]*2)
    def test_installed_changes(self):
        keep={'sha256':'a'*64,'bytes':300}
        remove={'sha256':'b'*64,'bytes':19}
        new={'sha256':'c'*64,'bytes':23}
        old=dict(report([('base',b'1',b'x'),('scene',b'',b'ab')]),external=[keep,remove],combined=322,initialResponseBytes=110)
        now=dict(report([('base',b'1',b'xx'),('lights',b'ok',b'1')]),external=[keep,keep,new],combined=326,initialResponseBytes=115)
        diff=compare_reports(old,now)
        self.assertEqual((diff['installedDelta'],diff['page'],diff['firstResponseDelta'],diff['retainedExternal']),(4,0,5,300))
        self.assertEqual(diff['changes']['base']['reason'],'encoding/context')
        self.assertEqual(sum(v['stored']for v in diff['changes'].values()),0)
        self.assertEqual(diff['addedExternal'],{'c'*64:23})
        for bad in [dict(now,combined=324),dict(now,total=1),dict(now,referenceOnly=True),
                    dict(now,external=[dict(keep,bytes=323)]),dict(now,external=[dict(keep,bytes=-1)])]:
            with self.assertRaises(ValueError):compare_reports(old,bad)
if __name__=='__main__':unittest.main()
