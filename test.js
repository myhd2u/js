/**
 * iKun资源 Spider - FongMi/OK影视
 * API: https://cj.ffzyapi.com/api.php/provide/vod/
 * 功能：分类 + 子分类 + 地区 + 年份筛选 + 搜索 + 详情 + 播放
 */
//let host = 'https://ikunzyapi.com/api.php/provide/vod/';
let host = 'https://ikunzyapi.com/api.php/provide/vod/from/ikm3u8/at/json';
// ──────────────────────────────────────────────
// 真实分类（来自 ac=list，顶层 ID 下无内容）
// ──────────────────────────────────────────────
const CLASS_TOP = [
    { type_id: "1",  type_name: "电影" },
    { type_id: "2",  type_name: "连续剧" },
    { type_id: "3",  type_name: "综艺" },
    { type_id: "4",  type_name: "动漫" },
    //{ type_id: "5",  type_name: "伦理片" },
    { type_id: "40", type_name: "体育" },
    //{ type_id: "43", type_name: "内地明星" },
    //{ type_id: "44", type_name: "港台明星" },
];

// 大类 → 子分类 ID 列表（选"全部"时合并请求）
const CATEGORY_MAP = {
    // 电影 (type_id: 1) 的子分类
    "1": ["6","7","8","9","10","11","12","13","14","15","16","17","18","19","20","21","22"],
    // 连续剧 (type_id: 2) 的子分类
    "2": ["23","24","25","26","27","28","29","30","45"],
    // 综艺 (type_id: 3) 的子分类
    "3": ["31","32","33","34"],
    // 动漫 (type_id: 4) 的子分类
    "4": ["35","36","37","56"],
    // 伦理片 (type_id: 5) 无子分类
    //"5": [],
    // 体育 (type_id: 40) 的子分类
    "40": ["41","46","47","48","49","50","51","52","53","54","55"],
    // 内地明星 (type_id: 43) 无子分类
    //"43": [],
    // 港台明星 (type_id: 44) 无子分类
    //"44": [],
};
// ──────────────────────────────────────────────
// 筛选项生成
// ──────────────────────────────────────────────
const generateFilters = () => {
    const currentYear = new Date().getFullYear();
    const years = [
        { n: "全部", v: "" },
        ...Array.from({ length: 26 }, (_, i) => {
            const y = currentYear - i;
            return { n: String(y), v: String(y) };
        })
    ];

    const areas = {
        movie: [
            { n: "全部", v: "" },
            { n: "大陆", v: "大陆" },
            { n: "香港", v: "香港" },
            { n: "台湾", v: "台湾" },
            { n: "美国", v: "美国" },
            { n: "韩国", v: "韩国" },
            { n: "日本", v: "日本" },
            { n: "英国", v: "英国" },
            { n: "法国", v: "法国" },
            { n: "德国", v: "德国" },
            { n: "泰国", v: "泰国" },
            { n: "印度", v: "印度" },
            { n: "其他", v: "其他" },
        ],
        drama: [
            { n: "全部", v: "" },
            { n: "大陆", v: "大陆" },
            { n: "香港", v: "香港" },
            { n: "台湾", v: "台湾" },
            { n: "韩国", v: "韩国" },
            { n: "日本", v: "日本" },
            { n: "美国", v: "美国" },
            { n: "英国", v: "英国" },
            { n: "泰国", v: "泰国" },
            { n: "其他", v: "其他" },
        ],
        variety: [
            { n: "全部", v: "" },
            { n: "大陆", v: "大陆" },
            { n: "香港", v: "香港" },
            { n: "台湾", v: "台湾" },
            { n: "韩国", v: "韩国" },
            { n: "日本", v: "日本" },
            { n: "欧美", v: "欧美" },
            { n: "其他", v: "其他" },
        ],
        anime: [
            { n: "全部", v: "" },
            { n: "大陆", v: "大陆" },
            { n: "日本", v: "日本" },
            { n: "美国", v: "美国" },
            { n: "香港", v: "香港" },
            { n: "台湾", v: "台湾" },
            { n: "其他", v: "其他" },
        ],
        short: [
            { n: "全部", v: "" },
            { n: "大陆", v: "大陆" },
            { n: "其他", v: "其他" },
        ],
    };

    return {
        "1": [
            //{ key: "area", name: "地区", value: areas.movie },
            { key: "subtype", name: "分类", value: [
                { n: "全部", v: "" },
                { n: "动作片", v: "6" },
                { n: "喜剧片", v: "7" },
                { n: "爱情片", v: "8" },
                { n: "科幻片", v: "9" },
                { n: "恐怖片", v: "10" },
                { n: "剧情片", v: "11" },
                { n: "战争片", v: "12" },
                { n: "惊悚片", v: "13" },
                { n: "家庭片", v: "14" },
                { n: "古装片", v: "15" },
                { n: "历史片", v: "16" },
                { n: "悬疑片", v: "17" },
                { n: "犯罪片", v: "18" },
                { n: "灾难片", v: "19" },
                { n: "记录片", v: "20" },
                { n: "短片", v: "21" },
                { n: "动画片", v: "22" },
            ]},
            { key: "year", name: "年份", value: years },
        ],
        "2": [
            //{ key: "area", name: "地区", value: areas.drama },
            { key: "subtype", name: "分类", value: [
                { n: "全部", v: "" },
                { n: "国产剧", v: "23" },
                { n: "香港剧", v: "24" },
                { n: "韩国剧", v: "25" },
                { n: "欧美剧", v: "26" },
                { n: "台湾剧", v: "27" },
                { n: "日本剧", v: "28" },
                { n: "海外剧", v: "29" },
                { n: "泰国剧", v: "30" },
                { n: "爽文短剧", v: "45" },
            ]},
            { key: "year", name: "年份", value: years },
        ],
        "3": [
            //{ key: "area", name: "地区", value: areas.variety },
            { key: "subtype", name: "分类", value: [
                { n: "全部", v: "" },
                { n: "大陆综艺", v: "31" },
                { n: "港台综艺", v: "32" },
                { n: "日韩综艺", v: "33" },
                { n: "欧美综艺", v: "34" },
            ]},
            { key: "year", name: "年份", value: years },
        ],
        "4": [
            //{ key: "area", name: "地区", value: areas.anime },
            { key: "subtype", name: "分类", value: [
                { n: "全部", v: "" },
                { n: "国产动漫", v: "35" },
                { n: "欧美动漫", v: "36" },
                { n: "日本动漫", v: "37" },
                { n: "里番动漫", v: "56" },
            ]},
            { key: "year", name: "年份", value: years },
        ],
        "5": [
            //{ key: "area", name: "地区", value: areas.short },
            { key: "subtype", name: "分类", value: [
                { n: "全部", v: "" },
            ]},
            { key: "year", name: "年份", value: years },
        ],
        "40": [
            //{ key: "area", name: "地区", value: areas.short },
            { key: "subtype", name: "分类", value: [
                { n: "全部", v: "" },
                { n: "足球", v: "41" },
                { n: "德甲", v: "46" },
                { n: "意甲", v: "47" },
                { n: "英超", v: "48" },
                { n: "西甲", v: "49" },
                { n: "法甲", v: "50" },
                { n: "NBA", v: "51" },
                { n: "CBA", v: "52" },
                { n: "LPL", v: "53" },
                { n: "WCBA", v: "54" },
                { n: "篮球", v: "55" },
            ]},
            { key: "year", name: "年份", value: years },
        ],
        "43": [
            { key: "area", name: "地区", value: areas.short },
            { key: "subtype", name: "分类", value: [
                { n: "全部", v: "" },
            ]},
            { key: "year", name: "年份", value: years },
        ],
        "44": [
            { key: "area", name: "地区", value: areas.short },
            { key: "subtype", name: "分类", value: [
                { n: "全部", v: "" },
            ]},
            { key: "year", name: "年份", value: years },
        ],
    };
};


// ──────────────────────────────────────────────
// 工具函数
// ──────────────────────────────────────────────
const fetchPage = async (t, pg, area, year) => {
    let url = `${host}?ac=videolist&t=${t}&pg=${pg || 1}`;
    if (area && area !== '') url += `&area=${encodeURIComponent(area)}`;
    if (year && year !== '') url += `&year=${year}`;
    try {
        const res = await req(url, { timeout: 15000 });
        return JSON.parse(res?.content || res || '{}');
    } catch (e) {
        return null;
    }
};

const fetchMerged = async (tidList, pg, area, year) => {
    let allList = [], total = 0, limit = 20;
    for (const t of tidList) {
        const data = await fetchPage(t, pg, area, year);
        if (!data?.list) continue;
        allList = allList.concat(data.list);
        total  += parseInt(data.total) || 0;
        if (parseInt(data.limit) > limit) limit = parseInt(data.limit);
    }
    return {
        list:      allList,
        page:      pg,
        pagecount: Math.max(1, Math.ceil(total / limit)),
        total,
    };
};

// ──────────────────────────────────────────────
// Spider 标准接口
// ──────────────────────────────────────────────
const init = async () => {};

const home = async () => {
    const data = await fetchMerged(CATEGORY_MAP["1"], 1, '', '');
    return JSON.stringify({
        class:   CLASS_TOP,
        filters: generateFilters(),
        list:    data?.list || [],
    });
};

const homeVod = async () => {
    const data = await fetchMerged(CATEGORY_MAP["1"], 1, '', '');
    return JSON.stringify({ list: data?.list || [] });
};

const category = async (tid, pg, filter, extend) => {
    pg = parseInt(pg) || 1;

    // extend 的 key 对应 filters 里定义的 key
    const subtype = extend?.subtype || '';
    const area    = extend?.area    || '';
    const year    = extend?.year    || '';

    let data;
    if (subtype && subtype !== '') {
        // 选了具体子分类
        data = await fetchPage(subtype, pg, area, year);
    } else {
        // 选"全部"：合并该大类所有子分类
        const tidList = CATEGORY_MAP[String(tid)];
        if (tidList?.length > 0) {
            data = await fetchMerged(tidList, pg, area, year);
        } else {
            data = await fetchPage(tid, pg, area, year);
        }
    }

    if (!data) return JSON.stringify({ list: [], page: pg, pagecount: 1, total: 0 });
    return JSON.stringify({
        list:      data.list      || [],
        page:      data.page      || pg,
        pagecount: data.pagecount || 1,
        total:     data.total     || 0,
    });
};

const detail = async (id) => {
    const url = `${host}?ac=videolist&ids=${id}`;
    try {
        const res = await req(url, { timeout: 15000 });
        const data = JSON.parse(res?.content || res || '{}');
        if (!data?.list?.length) return JSON.stringify({ list: [] });
        return JSON.stringify({ list: data.list });
    } catch (e) {
        return JSON.stringify({ list: [] });
    }
};

const search = async (wd, quick, pg) => {
    pg = parseInt(pg) || 1;
    const url = `${host}?ac=videolist&wd=${encodeURIComponent(wd)}&pg=${pg}`;
    try {
        const res = await req(url, { timeout: 15000 });
        const data = JSON.parse(res?.content || res || '{}');
        return JSON.stringify({
            list:      data.list      || [],
            page:      data.page      || pg,
            pagecount: data.pagecount || 1,
            total:     data.total     || 0,
        });
    } catch (e) {
        return JSON.stringify({ list: [], page: pg, pagecount: 1, total: 0 });
    }
};

const play = async (flag, id, flags) => {
    return JSON.stringify({ parse: 0, url: id });
};

export default { init, home, homeVod, category, detail, search, play };
