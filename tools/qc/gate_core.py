"""Trusted host calls run(). Never accepts an existing report as authorization."""
import json
import os
import secrets
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from browser import browser
from metrics import compare, digest, evidence, measure, reference, require
from report import render


def target(root, folder):
    require(root.is_dir() and root.resolve() == root, 'unexpected project path')
    area = root / folder
    require(not area.is_symlink() and not area.is_junction() and area.resolve() == area, 'redirected directory')
    f = area / 'index.html'
    if area.exists():
        require(all(p == f for p in area.iterdir()), 'unexpected files in '+folder)
    require(not f.is_symlink() and (not f.exists() or f.is_file()), 'invalid target')
    return f


def atomic(path, data, before_replace=None):
    path.parent.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
    try:
        tmp.write_bytes(data)
        if before_replace:
            before_replace()
        os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)


def load_policy(site, pin):
    raw = (site / 'contract.json').read_bytes()
    require(digest(raw) == pin, 'contract hash mismatch')
    p = json.loads(raw)
    require(p['schema'] == 1 and p['maxChannelError'] == 0, 'unsupported contract')
    n = len(p['sources'])
    require(0 < p['layouts'] <= n and n % p['layouts'] == 0, 'bad layout count')
    require(len(set(p['sources'].values())) == n, 'duplicate references')
    return p


def audit(p, payload, record, pictures):
    refs, group = Path(p['references']), p['layouts']
    sources = list(p['sources'].items())
    seen, shapes = set(), {}
    current = set(str(path.relative_to(refs).as_posix()) for path in refs.glob('*/000.dds'))
    require(current == set(p['sources']), 'source set changed')
    with browser(payload, p['controls'], p['size']) as (capture, version):
        record['browser'] = version
        for layout in range(group):
            for i in range(layout, len(sources), group):
                key, sha = sources[i]
                record['active'] = i
                angle = 95 + secrets.randbelow(66)
                view = secrets.choice(p['controls']['views'])
                ref = reference((refs/key).read_bytes(), sha, p['size'])
                sample = capture(i, angle, view)
                frames, probe, failed = measure(sample, p)
                result, visual, peak = compare(ref, frames['full'], p)
                if probe['frameHash'] in seen:
                    failed.append('duplicateFrame')
                seen.add(probe['frameHash'])
                previous = shapes.setdefault(probe['geometryHash'], layout)
                if previous != layout:
                    failed.append('duplicateLayout')
                pictures[i] = evidence(ref, frames, peak, result['worst'])
                row = dict(id=i, source=key, sha256=sha, angle=angle, viewSelector=view,
                           probe=probe, physicalFailures=failed, failures=failed+visual, **result)
                record['rows'].append(row)
                print(f"{i:03} MAE {row['mae']:.3f} SSIM {row['ssim']:.4f} {row['failures']}", flush=True)
        del record['active']


def accepted(p, rows):
    expected = list(p['sources'].items())
    ordered = sorted(rows, key=lambda r: r['id'])
    return len(rows) == len(expected) > 0 and all(
        r['id'] == i and (r['source'], r['sha256']) == expected[i]
        and r['failures'] == [] and r['physicalFailures'] == [] and r['floorPass']
        and r['mismatched'] == 0 and r['maxError'] == 0
        for i, r in enumerate(ordered))


def run(site, pin, publish):
    report = site / 'latest'
    require(not report.is_symlink() and not report.is_junction(), 'redirected report')
    record = dict(utc=datetime.now(timezone.utc).isoformat(), contract=pin, status='RUNNING',
                  publishRequested=publish, rows=[])
    pictures = {}

    def save():
        record['rows'].sort(key=lambda row: row['id'])
        html = render(record, pictures)
        atomic(report/'report.html', html.encode('utf-8'))
        atomic(report/'report.json', json.dumps(record, allow_nan=False, indent=2).encode())

    save()
    try:
        p = load_policy(site, pin)
        root = Path(p['project'])
        candidate = target(root, 'candidate')
        data = candidate.read_bytes()
        require(data, 'empty candidate')
        record.update(candidate=digest(data), total=len(p['sources']), floor=p['floor'], size=p['size'])
        audit(p, data, record, pictures)

        def check_inputs():
            load_policy(site, pin)
            require(target(root, 'candidate').read_bytes() == data, 'candidate changed during audit')
        check_inputs()
        if not accepted(p, record['rows']):
            record['status'] = 'BLOCKED'
            save()
            print('BLOCKED', report/'report.html')
            return 1
        record['status'] = 'PASS'
        save()
        if publish:
            dest = target(root, 'release')
            atomic(dest, data, check_inputs)
            print('PUBLISHED', dest, record['candidate'])
        return 0
    except Exception as exc:
        record.update(status='ERROR', error=f'{type(exc).__name__}: {exc}'[:500])
        save()
        print('ERROR', ascii(record['error']))
        return 2
