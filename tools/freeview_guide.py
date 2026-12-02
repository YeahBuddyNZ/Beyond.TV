#!/usr/bin/env python3
"""What's on the Freeview channels now and next, for docs/live/freeview.json (ADR 0087).

Beyond TV's Live TV lists New Zealand's free-to-air channels at their Freeview numbers (ADR 0085). The pictures never
play here: OK opens the channel's own free stream (the Freeview Streaming TV app, TVNZ+ or ThreeNow), so all this file
carries is the guide: each channel's programmes from
now on, by title and start time, read from Freeview's own public TV guide (freeviewnz.tv/whats-on/tv-guide/), today
and tomorrow. Only titles and times: no descriptions, pictures or anything else from the guide.

The website build (pages.yml, hourly) runs it. When Freeview's guide can't be read, the file keeps what it had, and
the TVs stop showing a guide that is more than a day old.

Usage: python3 tools/freeview_guide.py docs/live
"""
import datetime, html, json, os, re, sys, urllib.request
from zoneinfo import ZoneInfo

UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'
GUIDE = 'https://freeviewnz.tv/whats-on/tv-guide/?date='
NZ = ZoneInfo('Pacific/Auckland')
# The channels Live TV lists: our id (FREEVIEW in web/livetv.js and LiveTvActivity.java) by Freeview's page name.
WANT = {'tvnz-1': 'tvnz-1', 'tvnz-2': 'tvnz-2', 'three': 'three', 'bravo': 'bravo', 'whakaata-maori': 'whakaata-maori',
        'duke': 'duke', 'sky-open': 'sky-open', 'rush': 'rush', 'te-reo': 'te-reo', 'eden': 'eden', 'hgtv': 'hgtv',
        'trackside-1': 'trackside-1', 'shine': 'shine', 'parliament': 'parliament-tv'}
SLUGS = {slug: ours for ours, slug in WANT.items()}
# Programmes kept per channel: enough for an evening.
KEEP = 12


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'en-NZ'})
    return urllib.request.urlopen(req, timeout=30).read().decode('utf8', 'ignore')


def clock(text):
    """'11:45 PM' as minutes after midnight, or None."""
    m = re.match(r'\s*(\d{1,2}):(\d{2})\s*([AP]M)', text, re.I)
    if not m:
        return None
    h, mins, half = int(m.group(1)) % 12, int(m.group(2)), m.group(3).upper()
    return (h + (12 if half == 'PM' else 0)) * 60 + mins


def parse(page, day):
    """{channel id: [[start as seconds since 1970, title], ...]} from one day's guide page."""
    nav = page[page.find('class="channel-nav"'):]
    nav = nav[:nav.find('</ul>')]
    ids = re.findall(r'href="/channels/([a-z0-9-]+)/"', nav)
    grid = page[page.find('class="guide-grid"'):]
    rows = grid.split('<ul class="schedule">')[1:]
    out = {}
    for slug, row in zip(ids, rows):
        if slug not in SLUGS:
            continue
        shows, last = [], None
        midnight = datetime.datetime(day.year, day.month, day.day, tzinfo=NZ)
        for title, times in re.findall(r'<h3 class="title">(.*?)</h3>.*?<p class="sub-title">(.*?)</p>', row, re.S):
            start = clock(times)
            if start is None:
                continue
            offset = start
            if last is None and start >= 18 * 60:
                offset -= 24 * 60  # the first show began last night
            elif last is not None and offset < last:
                offset += 24 * 60  # past midnight
            last = offset
            at = midnight + datetime.timedelta(minutes=offset)
            name = ' '.join(html.unescape(re.sub('<[^>]+>', ' ', title)).split())[:120]
            if name:
                shows.append([int(at.timestamp()), name])
        if shows:
            out[SLUGS[slug]] = shows
    return out


def main(folder):
    path = os.path.join(folder, 'freeview.json')
    today = datetime.datetime.now(NZ).date()
    guide = {}
    for day in (today, today + datetime.timedelta(days=1)):
        try:
            for slug, shows in parse(get(GUIDE + day.isoformat()), day).items():
                guide.setdefault(slug, []).extend(shows)
        except Exception as e:  # noqa: BLE001  a guide that can't be read keeps the last file
            print('freeview guide', day, e, file=sys.stderr)
    now = int(datetime.datetime.now(datetime.timezone.utc).timestamp())
    channels = {}
    for slug, shows in guide.items():
        shows.sort()
        # From the show on now (the last one started) onwards.
        first = 0
        for i, s in enumerate(shows):
            if s[0] <= now:
                first = i
        kept, seen = [], set()
        for s in shows[first:]:
            if s[0] not in seen:
                seen.add(s[0])
                kept.append(s)
        channels[slug] = kept[:KEEP]
    if len(channels) < len(WANT) // 2:
        print('freeview guide: only %d channels, keeping the last file' % len(channels), file=sys.stderr)
        return 1
    file = {'at': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
            'from': 'Freeview TV guide, freeviewnz.tv', 'channels': channels}
    with open(path, 'w') as f:
        json.dump(file, f, ensure_ascii=False, separators=(',', ':'))
    print('freeview guide: %d channels' % len(channels))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else 'docs/live'))
