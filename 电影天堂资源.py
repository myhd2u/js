"""
@header({
  searchable: 1,
  filterable: 1,
  quickSearch: 1,
  title: '电影天堂资源',
  lang: 'hipy'
})
"""

# -*- coding: utf-8 -*-
# 本资源来源于互联网公开渠道，仅可用于个人学习爬虫技术。
# 严禁将其用于任何商业用途，下载后请于 24 小时内删除，搜索结果均来自源站，本人不承担任何责任。

from base.spider import Spider
import sys, json, urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
sys.path.append('..')


class Spider(Spider):
    host = 'http://caiji.dyttzyapi.com/api.php/provide/vod/'
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
                      '(KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
        'Connection': 'Keep-Alive',
        'Accept-Encoding': 'gzip'
    }

    # 播放源显示名称：左边是接口原名，右边改成你想要的名字
    source_names = {
        'dyttm3u8': 'MYHD线路一',
        'dytt': 'MYHD线路二'
    }

    # 要屏蔽的分类 ID（34 = 伦理片）。想屏蔽更多就继续往里加，如 {'34', '36'}
    blocked_types = {'34'}

    def init(self, extend=""):
        # 可在配置的 ext 里传入自定义接口地址（maccms 标准 provide/vod 接口都能用）
        if extend and isinstance(extend, str) and extend.startswith('http'):
            self.host = extend.strip()
        self.classes = []   # 缓存分类

    # ---------------------------------------------------------------- 通用请求
    def get_json(self, params):
        try:
            res = self.fetch(self.host, params=params, headers=self.headers,
                             verify=False, timeout=15)
            text = res.text.strip().lstrip('\ufeff')
            return json.loads(text)
        except Exception:
            return {}

    def clean(self, items):
        # 去掉被屏蔽分类的影片（首页推荐、搜索、列表都会经过这里）
        return [i for i in (items or []) if str(i.get('type_id', '')) not in self.blocked_types]

    def to_video(self, i):
        return {
            'vod_id': str(i.get('vod_id', '')),
            'vod_name': i.get('vod_name', ''),
            'vod_pic': i.get('vod_pic', ''),
            'vod_remarks': i.get('vod_remarks', '') or i.get('vod_version', ''),
            'vod_year': str(i.get('vod_year', ''))
        }

    # ---------------------------------------------------------------- 首页
    def load_classes(self):
        if not getattr(self, 'classes', None):
            self.classes = self.get_json({'ac': 'list'}).get('class', []) or []
        return self.classes

    def children(self, pid):
        return [c for c in self.load_classes()
                if str(c.get('type_pid')) == str(pid) and str(c['type_id']) not in self.blocked_types]

    def homeContent(self, filter):
        classes = self.load_classes()
        top = [c for c in classes if str(c.get('type_pid', 0)) == '0'] or classes
        result = {'class': [{'type_id': str(c['type_id']), 'type_name': c['type_name']} for c in top]}
        if filter:
            years = [{'n': '全部', 'v': ''}] + [{'n': str(y), 'v': str(y)} for y in range(2026, 2014, -1)] \
                    + [{'n': '更早', 'v': '更早'}]
            order = [{'n': '时间', 'v': ''}, {'n': '人气', 'v': 'hits'}, {'n': '评分', 'v': 'score'}]
            filters = {}
            for t in top:
                f = []
                subs = self.children(t['type_id'])
                if subs:
                    f.append({'key': 'type', 'name': '类型',
                              'value': [{'n': '全部', 'v': ''}] +
                                       [{'n': c['type_name'], 'v': str(c['type_id'])} for c in subs]})
                f.append({'key': 'year', 'name': '年份', 'value': years})
                f.append({'key': 'order', 'name': '排序', 'value': order})
                filters[str(t['type_id'])] = f
            result['filters'] = filters
        return result

    def homeVideoContent(self):
        data = self.get_json({'ac': 'detail', 'pg': 1})
        return {'list': [self.to_video(i) for i in self.clean(data.get('list', []))]}

    # ---------------------------------------------------------------- 分类
    def page_of(self, t, pg):
        data = self.get_json({'ac': 'detail', 't': t, 'pg': pg})
        try:
            pagecount = int(data.get('pagecount', 1))
        except Exception:
            pagecount = 1
        return self.clean(data.get('list', [])), pagecount

    @staticmethod
    def num(v):
        try:
            return float(v)
        except Exception:
            return 0.0

    def year_ok(self, item, year):
        y = str(item.get('vod_year', '')).strip()
        if year == '更早':
            return y.isdigit() and int(y) < 2015
        return y == year

    def categoryContent(self, tid, pg, filter, extend):
        from concurrent.futures import ThreadPoolExecutor
        sub = extend.get('type', '')
        year = extend.get('year', '')
        order = extend.get('order', '')
        pg = int(pg)

        # 要请求的分类：选了子类就用子类；否则大类下所有子类；没有子类就是自身
        ts = [sub] if sub else [str(c['type_id']) for c in self.children(tid)] or [str(tid)]

        # 接口本身不支持按年份/排序，所以需要时一次抓取多页(k页)再在本地筛选、排序
        if year or order:
            k = 5 if len(ts) == 1 else 3
        else:
            k = 1
        tasks = [(t, (pg - 1) * k + j + 1) for t in ts for j in range(k)]
        with ThreadPoolExecutor(max_workers=min(len(tasks), 12)) as ex:
            results = list(ex.map(lambda x: self.page_of(*x), tasks))

        items, seen, maxpc = [], set(), 1
        for lst, pc in results:
            maxpc = max(maxpc, pc)
            for i in lst:
                vid = i.get('vod_id')
                if vid in seen:
                    continue
                seen.add(vid)
                items.append(i)

        if year:
            items = [i for i in items if self.year_ok(i, year)]
        if order == 'hits':
            items.sort(key=lambda i: self.num(i.get('vod_hits')), reverse=True)
        elif order == 'score':
            items.sort(key=lambda i: max(self.num(i.get('vod_score')), self.num(i.get('vod_douban_score'))),
                       reverse=True)
        elif len(ts) > 1:
            items.sort(key=lambda i: i.get('vod_time', ''), reverse=True)

        pagecount = -(-maxpc // k)   # 向上取整
        return {'list': [self.to_video(i) for i in items],
                'page': pg, 'pagecount': pagecount, 'limit': 20, 'total': 0}

    # ---------------------------------------------------------------- 搜索
    def searchContent(self, key, quick, pg='1'):
        data = self.get_json({'ac': 'detail', 'wd': key, 'pg': pg})
        return {
            'list': [self.to_video(i) for i in self.clean(data.get('list', []))],
            'page': int(pg)
        }

    # ---------------------------------------------------------------- 详情
    def detailContent(self, ids):
        import re
        data = self.get_json({'ac': 'detail', 'ids': ids[0]})
        lst = data.get('list', [])
        if not lst:
            return {'list': []}
        i = lst[0]

        # 播放源：保留 dytt（网页分享页）和 dyttm3u8（直链），直链排在前面作为默认
        froms = (i.get('vod_play_from', '') or '').split('$$$')
        urls = (i.get('vod_play_url', '') or '').split('$$$')
        sources = [(f, u) for f, u in zip(froms, urls) if u]
        sources.sort(key=lambda x: 0 if ('.m3u8' in x[1] or '.mp4' in x[1]) else 1)
        play_from = '$$$'.join(self.source_names.get(f, f) for f, _ in sources)
        play_url = '$$$'.join(u for _, u in sources)

        content = re.sub(r'<[^>]+>', '', i.get('vod_content', '') or '')
        content = re.sub(r'\s+', ' ', content).strip()

        video = {
            'vod_id': str(i.get('vod_id', ids[0])),
            'vod_name': i.get('vod_name', ''),
            'vod_pic': i.get('vod_pic', ''),
            'vod_remarks': i.get('vod_remarks', ''),
            'vod_year': str(i.get('vod_year', '')),
            'vod_area': i.get('vod_area', ''),
            'vod_actor': i.get('vod_actor', ''),
            'vod_director': i.get('vod_director', ''),
            'vod_content': content,
            'type_name': i.get('type_name', ''),
            'vod_play_from': play_from,
            'vod_play_url': play_url
        }
        return {'list': [video]}

    # ---------------------------------------------------------------- 播放
    def playerContent(self, flag, video_id, vip_flags):
        url = video_id.strip()
        # 直链（m3u8 / mp4 等）直接播放，其余（网页播放页）交给壳的解析
        is_direct = any(x in url.lower() for x in ('.m3u8', '.mp4', '.flv', '.mkv'))
        return {
            'jx': 0 if is_direct else 1,
            'parse': 0 if is_direct else 1,
            'url': url,
            'header': {'User-Agent': self.headers['User-Agent']}
        }

    # ---------------------------------------------------------------- 其他
    def getName(self):
        pass

    def isVideoFormat(self, url):
        pass

    def manualVideoCheck(self):
        pass

    def destroy(self):
        pass

    def localProxy(self, param):
        pass
